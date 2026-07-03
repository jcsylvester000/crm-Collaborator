"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  endSession,
  getCurrentUser,
  requireAdmin,
  requireWriter,
  startSession,
} from "./auth";
import { hashPassword, verifyPassword } from "./password";
import { runAutomations } from "./automations";
import * as repo from "./data/repositories";
import {
  APPOINTMENT_TYPES,
  ATTACHMENT_CAP_MB_MAX,
  AUTOMATION_ACTIONS,
  AUTOMATION_TRIGGERS,
  DASHBOARD_WIDGETS,
  OPPORTUNITY_STAGES,
  ROLES,
  TASK_STATUSES,
  type AppointmentType,
  type AutomationActionType,
  type AutomationTrigger,
  type CompanyImportRow,
  type DashboardWidget,
  type OpportunityStage,
  type PersonImportRow,
  type RecordTarget,
  type Role,
  type SavedView,
  type TargetType,
  type TaskStatus,
  type ViewConfig,
  type WidgetWidth,
} from "./data/types";

type FormState = { error?: string; success?: string };

// ---- Auth ----------------------------------------------------------------

export async function signInAction(
  _prev: FormState | undefined,
  formData: FormData,
): Promise<FormState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const cred = await repo.getCredentialByEmail(email);
  if (!cred || !verifyPassword(password, cred.passwordHash)) {
    return { error: "Invalid email or password." };
  }
  if (!cred.member.active) {
    return { error: "This account has been deactivated. Contact an admin." };
  }
  await startSession(cred.member.id);
  await repo.logAudit({
    action: "login",
    summary: `${cred.member.name} signed in`,
    actorId: cred.member.id,
    actorName: cred.member.name,
  });
  redirect("/home");
}

export async function signUpAction(
  _prev: FormState | undefined,
  formData: FormData,
): Promise<FormState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!name || !email || !password) {
    return { error: "Name, email, and password are all required." };
  }
  if (password.length < 8) {
    return { error: "Password must be at least 8 characters." };
  }
  if (await repo.getMemberByEmail(email)) {
    return { error: "An account with that email already exists." };
  }
  // First-ever account bootstraps the workspace admin. Later self-service
  // sign-ups join as read-only viewers so a stranger who finds the URL can't
  // modify data — an admin promotes them (or pre-assigns a role via invite).
  const role: Role = (await repo.countAdmins()) === 0 ? "admin" : "viewer";
  const member = await repo.createMember({
    name,
    email,
    role,
    passwordHash: hashPassword(password),
  });
  await startSession(member.id);
  redirect("/home");
}

export async function acceptInvitationAction(
  token: string,
  _prev: FormState | undefined,
  formData: FormData,
): Promise<FormState> {
  const invite = await repo.getInvitationByToken(token);
  if (!invite) {
    return { error: "This invitation is invalid or has expired." };
  }
  const name = String(formData.get("name") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!name || !password) {
    return { error: "Name and password are required." };
  }
  if (password.length < 8) {
    return { error: "Password must be at least 8 characters." };
  }
  if (await repo.getMemberByEmail(invite.email)) {
    await repo.deleteInvitation(invite.id);
    return { error: "An account with this email already exists — please sign in." };
  }
  const member = await repo.createMember({
    name,
    email: invite.email,
    role: invite.role,
    passwordHash: hashPassword(password),
  });
  await repo.deleteInvitation(invite.id);
  await startSession(member.id);
  redirect("/home");
}

export async function signOutAction(): Promise<void> {
  await endSession();
  redirect("/login");
}

// ---- Profile & team management -------------------------------------------

export async function updateProfileAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  const name = String(formData.get("name") ?? "").trim();
  const avatarUrl = String(formData.get("avatarUrl") ?? "").trim();
  await repo.updateMember(user.id, {
    name: name || user.name,
    avatarUrl,
  });
  revalidatePath("/settings");
}

export async function changePasswordAction(
  _prev: FormState | undefined,
  formData: FormData,
): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Not signed in." };
  const current = String(formData.get("currentPassword") ?? "");
  const next = String(formData.get("newPassword") ?? "");
  if (next.length < 8) {
    return { error: "New password must be at least 8 characters." };
  }
  const hash = await repo.getPasswordHash(user.id);
  if (!hash || !verifyPassword(current, hash)) {
    return { error: "Current password is incorrect." };
  }
  await repo.updateMemberPassword(user.id, hashPassword(next));
  return { success: "Password updated." };
}

export async function inviteMemberAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  if (!admin) return;
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const roleRaw = String(formData.get("role") ?? "member");
  const role: Role = (ROLES as readonly string[]).includes(roleRaw)
    ? (roleRaw as Role)
    : "member";
  if (!email) return;
  if (await repo.getMemberByEmail(email)) return; // already a member
  await repo.createInvitation({ email, role, invitedByName: admin.name });
  await repo.logAudit({
    action: "member_invited",
    summary: `Invited ${email} as ${role}`,
    actorId: admin.id,
    actorName: admin.name,
  });
  revalidatePath("/settings");
  revalidatePath("/admin");
}

export async function updateMemberRoleAction(
  memberId: string,
  role: Role,
): Promise<void> {
  const admin = await requireAdmin();
  if (!admin) return;
  // Don't allow demoting the last remaining admin.
  const target = await repo.getMember(memberId);
  if (!target || target.role === role) return;
  if (target.role === "admin" && role !== "admin") {
    if ((await repo.countAdmins()) <= 1) return;
  }
  await repo.updateMember(memberId, { role });
  await repo.logAudit({
    action: "member_role_changed",
    summary: `Changed ${target.name}'s role from ${target.role} to ${role}`,
    actorId: admin.id,
    actorName: admin.name,
  });
  revalidatePath("/settings");
  revalidatePath("/admin");
}

export async function removeMemberAction(memberId: string): Promise<void> {
  const admin = await requireAdmin();
  if (!admin) return;
  if (memberId === admin.id) return; // can't remove yourself
  const target = await repo.getMember(memberId);
  if (!target) return;
  if (target.role === "admin" && (await repo.countAdmins()) <= 1) return;
  await repo.deleteMember(memberId);
  await repo.logAudit({
    action: "member_removed",
    summary: `Removed ${target.name} (${target.email})`,
    actorId: admin.id,
    actorName: admin.name,
  });
  revalidatePath("/settings");
  revalidatePath("/admin");
}

export async function revokeInvitationAction(id: string): Promise<void> {
  const admin = await requireAdmin();
  if (!admin) return;
  await repo.deleteInvitation(id);
  await repo.logAudit({
    action: "invitation_revoked",
    summary: "Revoked a pending invitation",
    actorId: admin.id,
    actorName: admin.name,
  });
  revalidatePath("/settings");
  revalidatePath("/admin");
}

// ---- Saved views (per-user) ----------------------------------------------

// Normalize a view config to a plain JSON-safe object with no `undefined`
// values — Postgres `Json` columns (Prisma) reject undefined, and this keeps
// the in-memory and Neon backends storing identical shapes.
function cleanConfig(config: ViewConfig): ViewConfig {
  const out: ViewConfig = {
    filters: Array.isArray(config.filters)
      ? config.filters.filter((f) => f && f.field)
      : [],
    hiddenColumns: Array.isArray(config.hiddenColumns)
      ? config.hiddenColumns
      : [],
  };
  if (config.sort?.field) out.sort = config.sort;
  if (config.groupBy) out.groupBy = config.groupBy;
  return out;
}

export async function saveViewAction(
  objectType: TargetType,
  name: string,
  config: ViewConfig,
): Promise<SavedView | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  const trimmed = name.trim();
  if (!trimmed) return null;
  const created = await repo.createView({
    objectType,
    ownerId: user.id,
    name: trimmed,
    config: cleanConfig(config),
  });
  revalidatePath(`/${pathFor(objectType)}`);
  return created;
}

export async function updateViewAction(
  id: string,
  patch: { name?: string; config?: ViewConfig },
): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  const view = await repo.getView(id);
  if (!view || view.ownerId !== user.id) return;
  await repo.updateView(id, {
    name: patch.name,
    config: patch.config ? cleanConfig(patch.config) : undefined,
  });
  revalidatePath(`/${pathFor(view.objectType)}`);
}

export async function deleteViewAction(id: string): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  const view = await repo.getView(id);
  if (!view || view.ownerId !== user.id) return;
  await repo.deleteView(id);
  revalidatePath(`/${pathFor(view.objectType)}`);
}

// ---- Favorites (per-user) ------------------------------------------------

export async function toggleFavoriteAction(
  targetType: TargetType,
  targetId: string,
): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  const favorites = await repo.listFavorites(user.id);
  const exists = favorites.some(
    (f) => f.targetType === targetType && f.targetId === targetId,
  );
  if (exists) {
    await repo.removeFavorite(user.id, targetType, targetId);
  } else {
    await repo.addFavorite(user.id, targetType, targetId);
  }
  revalidatePath("/favorites");
}

// ---- Attachments ---------------------------------------------------------

export async function deleteAttachmentAction(
  id: string,
  targetType: TargetType,
  targetId: string,
): Promise<void> {
  if (!(await requireWriter())) return;
  await repo.deleteAttachment(id);
  revalidatePath(`/${pathFor(targetType)}/${targetId}`);
}

// ---- Workspace settings (admin) ------------------------------------------

export async function updateWorkspaceSettingsAction(
  formData: FormData,
): Promise<void> {
  const admin = await requireAdmin();
  if (!admin) return;
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return;
  await repo.updateWorkspaceSettings({ name });
  await repo.logAudit({
    action: "settings_updated",
    summary: `Renamed workspace to "${name}"`,
    actorId: admin.id,
    actorName: admin.name,
  });
  revalidatePath("/settings");
  // Workspace name shows in the sidebar/topbar brand across the app.
  revalidatePath("/", "layout");
}

// ---- Calendar events (per-user) ------------------------------------------

type CalendarEventInput = {
  title: string;
  type: string;
  startAt: string;
  endAt: string;
  allDay: boolean;
  location?: string;
  notes?: string;
  targetType?: TargetType;
  targetId?: string;
};

function toAppointmentType(value: string): AppointmentType {
  return (APPOINTMENT_TYPES as readonly string[]).includes(value)
    ? (value as AppointmentType)
    : "meeting";
}

export async function createEventAction(
  input: CalendarEventInput,
): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  const title = input.title.trim();
  if (!title || !input.startAt) return;
  await repo.createCalendarEvent({
    ownerId: user.id,
    title,
    type: toAppointmentType(input.type),
    startAt: input.startAt,
    endAt: input.endAt || input.startAt,
    allDay: !!input.allDay,
    location: input.location?.trim() || undefined,
    notes: input.notes?.trim() || undefined,
    targetType: input.targetType,
    targetId: input.targetId,
  });
  revalidatePath("/calendar");
  if (input.targetType && input.targetId) {
    revalidatePath(`/${pathFor(input.targetType)}/${input.targetId}`);
  }
}

export async function updateEventAction(
  id: string,
  input: CalendarEventInput,
): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  const event = await repo.getCalendarEvent(id);
  if (!event || event.ownerId !== user.id) return;
  const title = input.title.trim();
  if (!title || !input.startAt) return;
  await repo.updateCalendarEvent(id, {
    title,
    type: toAppointmentType(input.type),
    startAt: input.startAt,
    endAt: input.endAt || input.startAt,
    allDay: !!input.allDay,
    location: input.location?.trim() || undefined,
    notes: input.notes?.trim() || undefined,
    targetType: input.targetType,
    targetId: input.targetId,
  });
  revalidatePath("/calendar");
  if (event.targetType && event.targetId) {
    revalidatePath(`/${pathFor(event.targetType)}/${event.targetId}`);
  }
}

export async function deleteEventAction(id: string): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  const event = await repo.getCalendarEvent(id);
  if (!event || event.ownerId !== user.id) return;
  await repo.deleteCalendarEvent(id);
  revalidatePath("/calendar");
  if (event.targetType && event.targetId) {
    revalidatePath(`/${pathFor(event.targetType)}/${event.targetId}`);
  }
}

// ---- Configurable dashboard (per-user) -----------------------------------

const WIDGET_WIDTHS = new Set<WidgetWidth>(["third", "half", "full"]);

// Keep only known widget types, one per type, with a valid width — never trust
// the client payload verbatim.
function sanitizeWidgets(widgets: DashboardWidget[]): DashboardWidget[] {
  const valid = new Set<string>(DASHBOARD_WIDGETS as readonly string[]);
  const seen = new Set<string>();
  const out: DashboardWidget[] = [];
  for (const w of Array.isArray(widgets) ? widgets : []) {
    if (!w || !valid.has(w.type) || seen.has(w.type)) continue;
    seen.add(w.type);
    out.push({
      type: w.type,
      width: WIDGET_WIDTHS.has(w.width) ? w.width : "half",
    });
  }
  return out;
}

export async function saveDashboardAction(
  widgets: DashboardWidget[],
): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  await repo.saveDashboardConfig(user.id, sanitizeWidgets(widgets));
  revalidatePath("/home");
}

export async function resetDashboardAction(): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  await repo.deleteDashboardConfig(user.id);
  revalidatePath("/home");
}

// ---- Record creation -----------------------------------------------------

function str(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

export async function createPersonAction(formData: FormData): Promise<void> {
  if (!(await requireWriter())) return;
  const firstName = str(formData, "firstName");
  const lastName = str(formData, "lastName");
  if (!firstName && !lastName) return;
  const person = await repo.createPerson({
    firstName: firstName || "Unnamed",
    lastName,
    email: str(formData, "email") || undefined,
    phone: str(formData, "phone") || undefined,
    jobTitle: str(formData, "jobTitle") || undefined,
    city: str(formData, "city") || undefined,
    companyId: str(formData, "companyId") || undefined,
  });
  await repo.logActivity({
    type: "record_created",
    summary: "Created person",
    targetType: "person",
    targetId: person.id,
    actorName: (await getCurrentUser())?.name,
  });
  await runAutomations("person_created", {
    targetType: "person",
    targetId: person.id,
  });
  revalidatePath("/people");
  redirect(`/people/${person.id}`);
}

export async function createCompanyAction(formData: FormData): Promise<void> {
  if (!(await requireWriter())) return;
  const name = str(formData, "name");
  if (!name) return;
  const company = await repo.createCompany({
    name,
    domainName: str(formData, "domainName") || undefined,
    address: str(formData, "address") || undefined,
    employees: toFiniteInt(str(formData, "employees")),
    annualRevenue: toFiniteInt(str(formData, "annualRevenue")),
  });
  await repo.logActivity({
    type: "record_created",
    summary: "Created company",
    targetType: "company",
    targetId: company.id,
    actorName: (await getCurrentUser())?.name,
  });
  await runAutomations("company_created", {
    targetType: "company",
    targetId: company.id,
  });
  revalidatePath("/companies");
  redirect(`/companies/${company.id}`);
}

export async function createOpportunityAction(
  formData: FormData,
): Promise<void> {
  if (!(await requireWriter())) return;
  const name = str(formData, "name");
  if (!name) return;
  const stageValue = str(formData, "stage");
  const closeDate = str(formData, "closeDate");
  const opp = await repo.createOpportunity({
    name,
    amount: toFiniteInt(str(formData, "amount")),
    stage: (stageValue || "new") as OpportunityStage,
    closeDate: closeDate
      ? new Date(`${closeDate}T00:00:00.000Z`).toISOString()
      : undefined,
    companyId: str(formData, "companyId") || undefined,
    pointOfContactId: str(formData, "pointOfContactId") || undefined,
    ownerId: (await getCurrentUser())?.id,
  });
  await repo.logActivity({
    type: "record_created",
    summary: "Created opportunity",
    targetType: "opportunity",
    targetId: opp.id,
    actorName: (await getCurrentUser())?.name,
  });
  await runAutomations("opportunity_created", {
    targetType: "opportunity",
    targetId: opp.id,
  });
  // A brand-new opportunity's initial stage also counts as a stage change.
  await runAutomations("opportunity_stage_changed", {
    targetType: "opportunity",
    targetId: opp.id,
    stage: opp.stage,
  });
  revalidatePath("/opportunities");
  redirect(`/opportunities/${opp.id}`);
}

// ---- Record deletion -----------------------------------------------------

export async function deletePersonAction(id: string): Promise<void> {
  if (!(await requireWriter())) return;
  await repo.deletePerson(id);
  revalidatePath("/people");
  redirect("/people");
}

export async function deleteCompanyAction(id: string): Promise<void> {
  if (!(await requireWriter())) return;
  await repo.deleteCompany(id);
  revalidatePath("/companies");
  redirect("/companies");
}

export async function deleteOpportunityAction(id: string): Promise<void> {
  if (!(await requireWriter())) return;
  await repo.deleteOpportunity(id);
  revalidatePath("/opportunities");
  redirect("/opportunities");
}

// ---- CSV import ----------------------------------------------------------

export async function importPeopleAction(
  rows: PersonImportRow[],
): Promise<{ imported: number; skipped: number }> {
  if (!(await requireWriter())) return { imported: 0, skipped: rows.length };
  const companies = await repo.getCompanies();
  const byName = new Map(companies.map((c) => [c.name.toLowerCase(), c.id]));
  let imported = 0;
  let skipped = 0;

  for (const row of rows) {
    const firstName = (row.firstName ?? "").trim();
    const lastName = (row.lastName ?? "").trim();
    if (!firstName && !lastName) {
      skipped++;
      continue;
    }
    // Link to an existing company by name, creating one if it's new — so a
    // People CSV can reference companies that don't exist yet.
    let companyId: string | undefined;
    const companyName = (row.company ?? "").trim();
    if (companyName) {
      const existing = byName.get(companyName.toLowerCase());
      if (existing) {
        companyId = existing;
      } else {
        const created = await repo.createCompany({ name: companyName });
        byName.set(companyName.toLowerCase(), created.id);
        companyId = created.id;
      }
    }
    const person = await repo.createPerson({
      firstName: firstName || "Unnamed",
      lastName,
      email: (row.email ?? "").trim() || undefined,
      phone: (row.phone ?? "").trim() || undefined,
      jobTitle: (row.jobTitle ?? "").trim() || undefined,
      city: (row.city ?? "").trim() || undefined,
      companyId,
    });
    await repo.logActivity({
      type: "record_created",
      summary: "Imported person",
      targetType: "person",
      targetId: person.id,
    });
    imported++;
  }

  revalidatePath("/people");
  revalidatePath("/companies");
  return { imported, skipped };
}

export async function importCompaniesAction(
  rows: CompanyImportRow[],
): Promise<{ imported: number; skipped: number }> {
  if (!(await requireWriter())) return { imported: 0, skipped: rows.length };
  let imported = 0;
  let skipped = 0;

  for (const row of rows) {
    const name = (row.name ?? "").trim();
    if (!name) {
      skipped++;
      continue;
    }
    const company = await repo.createCompany({
      name,
      domainName: (row.domainName ?? "").trim() || undefined,
      address: (row.address ?? "").trim() || undefined,
      employees: toFiniteInt(row.employees ?? ""),
      annualRevenue: toFiniteInt(row.annualRevenue ?? ""),
    });
    await repo.logActivity({
      type: "record_created",
      summary: "Imported company",
      targetType: "company",
      targetId: company.id,
    });
    imported++;
  }

  revalidatePath("/companies");
  return { imported, skipped };
}

// ---- Record field updates (inline edit) ---------------------------------

export async function updatePersonField(
  id: string,
  field: string,
  value: string,
): Promise<void> {
  if (!(await requireWriter())) return;
  await repo.updatePerson(id, { [field]: value || undefined });
  await repo.logActivity({
    type: "field_update",
    summary: `Updated ${field}`,
    targetType: "person",
    targetId: id,
    actorName: (await getCurrentUser())?.name,
  });
  revalidatePath(`/people/${id}`);
  revalidatePath("/people");
}

export async function updateCompanyField(
  id: string,
  field: string,
  value: string,
): Promise<void> {
  if (!(await requireWriter())) return;
  const numericFields = ["employees", "annualRevenue"];
  const parsed = numericFields.includes(field)
    ? toFiniteInt(value)
    : value || undefined;
  await repo.updateCompany(id, { [field]: parsed });
  await repo.logActivity({
    type: "field_update",
    summary: `Updated ${field}`,
    targetType: "company",
    targetId: id,
    actorName: (await getCurrentUser())?.name,
  });
  revalidatePath(`/companies/${id}`);
  revalidatePath("/companies");
}

export async function updateOpportunityField(
  id: string,
  field: string,
  value: string,
): Promise<void> {
  if (!(await requireWriter())) return;
  let parsed: string | number | undefined;
  if (field === "amount") {
    parsed = toFiniteInt(value);
  } else if (field === "closeDate") {
    // Normalize the date-input value ("YYYY-MM-DD") to a full ISO string so
    // stored dates stay consistent with the seed data and Prisma's DateTime.
    parsed = value ? new Date(`${value}T00:00:00.000Z`).toISOString() : undefined;
  } else {
    parsed = value || undefined;
  }
  await repo.updateOpportunity(id, { [field]: parsed });
  await repo.logActivity({
    type: "field_update",
    summary: `Updated ${field}`,
    targetType: "opportunity",
    targetId: id,
    actorName: (await getCurrentUser())?.name,
  });
  // Inline-editing the stage field also fires the stage-change trigger.
  if (field === "stage" && typeof parsed === "string") {
    await runAutomations("opportunity_stage_changed", {
      targetType: "opportunity",
      targetId: id,
      stage: parsed as OpportunityStage,
    });
  }
  revalidatePath(`/opportunities/${id}`);
  revalidatePath("/opportunities");
}

export async function moveOpportunityStage(
  id: string,
  stage: OpportunityStage,
): Promise<void> {
  if (!(await requireWriter())) return;
  await repo.setOpportunityStage(id, stage);
  await repo.logActivity({
    type: "field_update",
    summary: `Moved to ${stage}`,
    targetType: "opportunity",
    targetId: id,
    actorName: (await getCurrentUser())?.name,
  });
  await runAutomations("opportunity_stage_changed", {
    targetType: "opportunity",
    targetId: id,
    stage,
  });
  revalidatePath("/opportunities");
  revalidatePath(`/opportunities/${id}`);
}

// ---- Notes & Tasks -------------------------------------------------------

export async function addNoteAction(
  targetType: TargetType,
  targetId: string,
  formData: FormData,
): Promise<void> {
  if (!(await requireWriter())) return;
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return;
  const body = String(formData.get("body") ?? "").trim();
  const user = await getCurrentUser();
  const targets: RecordTarget[] = [{ targetType, targetId }];
  await repo.createNote({ title, body, authorId: user?.id, targets });
  await repo.logActivity({
    type: "note",
    summary: `Added note: ${title}`,
    targetType,
    targetId,
    actorName: user?.name,
  });
  revalidatePath(`/${pathFor(targetType)}/${targetId}`);
}

export async function addTaskAction(
  targetType: TargetType,
  targetId: string,
  formData: FormData,
): Promise<void> {
  if (!(await requireWriter())) return;
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return;
  const dueDate = String(formData.get("dueDate") ?? "").trim();
  const user = await getCurrentUser();
  const targets: RecordTarget[] = [{ targetType, targetId }];
  await repo.createTask({
    title,
    // Date inputs are "YYYY-MM-DD"; pin to UTC midnight for consistent storage.
    dueDate: dueDate
      ? new Date(`${dueDate}T00:00:00.000Z`).toISOString()
      : undefined,
    assigneeId: user?.id,
    targets,
  });
  await repo.logActivity({
    type: "task",
    summary: `Added task: ${title}`,
    targetType,
    targetId,
    actorName: user?.name,
  });
  revalidatePath(`/${pathFor(targetType)}/${targetId}`);
}

export async function toggleTaskStatusAction(
  id: string,
  status: TaskStatus,
): Promise<void> {
  if (!(await requireWriter())) return;
  const task = await repo.setTaskStatus(id, status);
  // Completing a task fires the task_completed trigger against its linked
  // record (the first target, if any).
  if (status === "done" && task && task.targets.length > 0) {
    const target = task.targets[0];
    await runAutomations("task_completed", {
      targetType: target.targetType,
      targetId: target.targetId,
    });
    revalidatePath(`/${pathFor(target.targetType)}/${target.targetId}`);
  }
  revalidatePath("/tasks");
}

function pathFor(type: TargetType): string {
  if (type === "person") return "people";
  if (type === "company") return "companies";
  return "opportunities";
}

// Parse a "type:id" record reference from a form select into a validated
// RecordTarget, or null if malformed/unknown. Used by the global Notes/Tasks
// create dialogs, where the note/task must be attached to a record.
function parseTarget(raw: string): RecordTarget | null {
  const sep = raw.indexOf(":");
  if (sep === -1) return null;
  const type = raw.slice(0, sep);
  const id = raw.slice(sep + 1).trim();
  if (!id) return null;
  if (type !== "person" && type !== "company" && type !== "opportunity")
    return null;
  return { targetType: type, targetId: id };
}

// Create a note from the global /notes page. Must be attached to a record so
// it stays consistent with the polymorphic note-target model.
export async function createNoteFromFormAction(
  formData: FormData,
): Promise<void> {
  if (!(await requireWriter())) return;
  const title = str(formData, "title");
  if (!title) return;
  const target = parseTarget(str(formData, "target"));
  if (!target) return;
  const body = str(formData, "body");
  const user = await getCurrentUser();
  await repo.createNote({
    title,
    body: body || undefined,
    authorId: user?.id,
    targets: [target],
  });
  await repo.logActivity({
    type: "note",
    summary: `Added note: ${title}`,
    targetType: target.targetType,
    targetId: target.targetId,
    actorName: user?.name,
  });
  revalidatePath("/notes");
  revalidatePath(`/${pathFor(target.targetType)}/${target.targetId}`);
}

// Create a task from the global /tasks page, attached to a record.
export async function createTaskFromFormAction(
  formData: FormData,
): Promise<void> {
  if (!(await requireWriter())) return;
  const title = str(formData, "title");
  if (!title) return;
  const target = parseTarget(str(formData, "target"));
  if (!target) return;
  const dueDate = str(formData, "dueDate");
  const statusRaw = str(formData, "status");
  const status: TaskStatus = (TASK_STATUSES as readonly string[]).includes(
    statusRaw,
  )
    ? (statusRaw as TaskStatus)
    : "todo";
  const user = await getCurrentUser();
  // The select defaults to the current user, but an explicit "Unassigned"
  // choice (empty value) must stay unassigned rather than fall back to self.
  const assigneeId = str(formData, "assigneeId") || undefined;
  await repo.createTask({
    title,
    status,
    dueDate: dueDate
      ? new Date(`${dueDate}T00:00:00.000Z`).toISOString()
      : undefined,
    assigneeId,
    targets: [target],
  });
  await repo.logActivity({
    type: "task",
    summary: `Added task: ${title}`,
    targetType: target.targetType,
    targetId: target.targetId,
    actorName: user?.name,
  });
  // A task created already-complete fires the completion trigger too.
  if (status === "done") {
    await runAutomations("task_completed", {
      targetType: target.targetType,
      targetId: target.targetId,
    });
  }
  revalidatePath("/tasks");
  revalidatePath(`/${pathFor(target.targetType)}/${target.targetId}`);
}

// Parse a form string to a finite integer, or undefined for blank/invalid
// input. Prevents NaN from being stored and poisoning aggregate sums.
function toFiniteInt(value: string): number | undefined {
  if (!value.trim()) return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? Math.round(n) : undefined;
}

// ---- Search (command menu) ----------------------------------------------

export async function searchAction(query: string) {
  return repo.searchRecords(query);
}

// ---- Admin: member lifecycle, data & danger zone -------------------------

// Activate or deactivate a member. Deactivated members keep their data but
// can't sign in and are logged out of any live session. Guards: an admin can't
// deactivate themselves, and the last active admin can't be deactivated.
export async function setMemberActiveAction(
  memberId: string,
  active: boolean,
): Promise<void> {
  const admin = await requireAdmin();
  if (!admin) return;
  const target = await repo.getMember(memberId);
  if (!target || target.active === active) return;
  if (!active) {
    if (memberId === admin.id) return; // can't deactivate yourself
    if (target.role === "admin" && (await repo.countAdmins()) <= 1) return;
  }
  await repo.setMemberActive(memberId, active);
  await repo.logAudit({
    action: active ? "member_reactivated" : "member_deactivated",
    summary: `${active ? "Reactivated" : "Deactivated"} ${target.name} (${target.email})`,
    actorId: admin.id,
    actorName: admin.name,
  });
  revalidatePath("/admin");
  revalidatePath("/settings");
}

// Apply one role to several members at once. Skips no-ops and refuses to
// demote the last remaining admin.
export async function bulkUpdateRolesAction(
  memberIds: string[],
  role: Role,
): Promise<void> {
  const admin = await requireAdmin();
  if (!admin) return;
  if (!(ROLES as readonly string[]).includes(role)) return;
  const ids = Array.isArray(memberIds) ? memberIds : [];
  let changed = 0;
  for (const id of ids) {
    const target = await repo.getMember(id);
    if (!target || target.role === role) continue;
    if (target.role === "admin" && role !== "admin") {
      if ((await repo.countAdmins()) <= 1) continue;
    }
    await repo.updateMember(id, { role });
    changed++;
  }
  if (changed > 0) {
    await repo.logAudit({
      action: "member_role_changed",
      summary: `Set ${changed} member${changed === 1 ? "" : "s"} to ${role}`,
      actorId: admin.id,
      actorName: admin.name,
    });
  }
  revalidatePath("/admin");
  revalidatePath("/settings");
}

// "Resend" an invitation. No email is sent; this refreshes the token and
// expiry so a stale link can be replaced. createInvitation replaces the
// existing row for the same email.
export async function resendInvitationAction(
  email: string,
  role: Role,
): Promise<void> {
  const admin = await requireAdmin();
  if (!admin) return;
  const clean = email.trim().toLowerCase();
  if (!clean) return;
  const safeRole: Role = (ROLES as readonly string[]).includes(role)
    ? role
    : "member";
  await repo.createInvitation({
    email: clean,
    role: safeRole,
    invitedByName: admin.name,
  });
  await repo.logAudit({
    action: "invitation_resent",
    summary: `Refreshed invitation for ${clean}`,
    actorId: admin.id,
    actorName: admin.name,
  });
  revalidatePath("/admin");
  revalidatePath("/settings");
}

// Set the workspace attachment size cap (MB), clamped to [1, ceiling].
export async function updateAttachmentCapAction(
  formData: FormData,
): Promise<void> {
  const admin = await requireAdmin();
  if (!admin) return;
  const raw = Number(formData.get("attachmentCapMb"));
  if (!Number.isFinite(raw)) return;
  const capped = Math.min(ATTACHMENT_CAP_MB_MAX, Math.max(1, Math.round(raw)));
  await repo.updateWorkspaceSettings({ attachmentCapMb: capped });
  await repo.logAudit({
    action: "settings_updated",
    summary: `Set attachment cap to ${capped} MB`,
    actorId: admin.id,
    actorName: admin.name,
  });
  revalidatePath("/admin");
}

// Assemble a JSON export of the workspace's core records (no password hashes,
// no attachment binaries). Returned as a string the client downloads.
export async function exportWorkspaceAction(): Promise<string | null> {
  const admin = await requireAdmin();
  if (!admin) return null;
  const [members, companies, people, opportunities, notes, tasks, settings] =
    await Promise.all([
      repo.getMembers(),
      repo.getCompanies(),
      repo.getPeople(),
      repo.getOpportunities(),
      repo.getNotes(),
      repo.getTasks(),
      repo.getWorkspaceSettings(),
    ]);
  const payload = {
    exportedAt: new Date().toISOString(),
    workspace: settings.name,
    counts: {
      members: members.length,
      companies: companies.length,
      people: people.length,
      opportunities: opportunities.length,
      notes: notes.length,
      tasks: tasks.length,
    },
    members,
    companies,
    people,
    opportunities,
    notes,
    tasks,
  };
  return JSON.stringify(payload, null, 2);
}

// Danger zone: delete every record of one object type (people/companies/
// opportunities), cascading detaches. Admin-only.
export async function deleteAllRecordsAction(
  type: TargetType,
): Promise<void> {
  const admin = await requireAdmin();
  if (!admin) return;
  const count = await repo.deleteAllRecords(type);
  await repo.logAudit({
    action: "records_bulk_deleted",
    summary: `Deleted all ${type} records (${count})`,
    actorId: admin.id,
    actorName: admin.name,
  });
  revalidatePath("/admin");
  revalidatePath(`/${pathFor(type)}`);
  revalidatePath("/home");
}

// Danger zone: remove every attachment across all records. Admin-only.
export async function clearAttachmentsAction(): Promise<void> {
  const admin = await requireAdmin();
  if (!admin) return;
  const count = await repo.deleteAllAttachments();
  await repo.logAudit({
    action: "attachments_cleared",
    summary: `Cleared all attachments (${count})`,
    actorId: admin.id,
    actorName: admin.name,
  });
  revalidatePath("/admin");
}

// ---- Automations (admin-managed) -----------------------------------------

type AutomationInput = {
  name: string;
  trigger: AutomationTrigger;
  action: AutomationActionType;
  triggerStage?: OpportunityStage;
  taskTitle?: string;
  taskDueInDays?: number;
  noteTitle?: string;
  noteBody?: string;
  activitySummary?: string;
};

// Coerce/validate a raw input into safe automation fields. Unknown triggers or
// actions are rejected (returns null); irrelevant params are dropped.
function sanitizeAutomation(
  input: AutomationInput,
): (AutomationInput & { name: string }) | null {
  const name = String(input.name ?? "").trim();
  if (!name) return null;
  if (!(AUTOMATION_TRIGGERS as readonly string[]).includes(input.trigger))
    return null;
  if (!(AUTOMATION_ACTIONS as readonly string[]).includes(input.action))
    return null;

  const out: AutomationInput & { name: string } = {
    name,
    trigger: input.trigger,
    action: input.action,
  };
  if (
    input.trigger === "opportunity_stage_changed" &&
    input.triggerStage &&
    (OPPORTUNITY_STAGES as readonly string[]).includes(input.triggerStage)
  ) {
    out.triggerStage = input.triggerStage;
  }
  if (input.action === "create_task") {
    if (input.taskTitle?.trim()) out.taskTitle = input.taskTitle.trim();
    const days = Number(input.taskDueInDays);
    if (Number.isFinite(days) && days >= 0)
      out.taskDueInDays = Math.min(365, Math.round(days));
  } else if (input.action === "add_note") {
    if (input.noteTitle?.trim()) out.noteTitle = input.noteTitle.trim();
    if (input.noteBody?.trim()) out.noteBody = input.noteBody.trim();
  } else if (input.action === "log_activity") {
    if (input.activitySummary?.trim())
      out.activitySummary = input.activitySummary.trim();
  }
  return out;
}

export async function createAutomationAction(
  input: AutomationInput,
): Promise<void> {
  const admin = await requireAdmin();
  if (!admin) return;
  const clean = sanitizeAutomation(input);
  if (!clean) return;
  await repo.createAutomation(clean);
  await repo.logAudit({
    action: "automation_created",
    summary: `Created automation "${clean.name}"`,
    actorId: admin.id,
    actorName: admin.name,
  });
  revalidatePath("/admin/automations");
}

export async function updateAutomationAction(
  id: string,
  input: AutomationInput,
): Promise<void> {
  const admin = await requireAdmin();
  if (!admin) return;
  const clean = sanitizeAutomation(input);
  if (!clean) return;
  // Replace all editable fields, clearing params that don't apply to the
  // chosen action so stale values can't linger.
  await repo.updateAutomation(id, {
    name: clean.name,
    trigger: clean.trigger,
    action: clean.action,
    triggerStage: clean.triggerStage,
    taskTitle: clean.taskTitle,
    taskDueInDays: clean.taskDueInDays,
    noteTitle: clean.noteTitle,
    noteBody: clean.noteBody,
    activitySummary: clean.activitySummary,
  });
  await repo.logAudit({
    action: "automation_updated",
    summary: `Updated automation "${clean.name}"`,
    actorId: admin.id,
    actorName: admin.name,
  });
  revalidatePath("/admin/automations");
}

export async function toggleAutomationAction(
  id: string,
  enabled: boolean,
): Promise<void> {
  const admin = await requireAdmin();
  if (!admin) return;
  await repo.updateAutomation(id, { enabled });
  await repo.logAudit({
    action: "automation_updated",
    summary: `${enabled ? "Enabled" : "Disabled"} an automation`,
    actorId: admin.id,
    actorName: admin.name,
  });
  revalidatePath("/admin/automations");
}

export async function deleteAutomationAction(id: string): Promise<void> {
  const admin = await requireAdmin();
  if (!admin) return;
  await repo.deleteAutomation(id);
  await repo.logAudit({
    action: "automation_deleted",
    summary: "Deleted an automation",
    actorId: admin.id,
    actorName: admin.name,
  });
  revalidatePath("/admin/automations");
}
