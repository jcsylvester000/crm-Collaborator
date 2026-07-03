import { newId, nowIso, store } from "./store";
import type {
  AppointmentType,
  Attachment,
  AttachmentData,
  AttachmentStats,
  AuditAction,
  AuditLogEntry,
  Automation,
  CalendarEvent,
  CalendarEventWithLink,
  Company,
  DashboardConfig,
  DashboardWidget,
  Favorite,
  FavoriteWithRecord,
  Invitation,
  Note,
  Opportunity,
  OpportunityStage,
  OpportunityWithRelations,
  Person,
  PersonWithRelations,
  RecordTarget,
  Role,
  SavedView,
  Session,
  Task,
  TargetType,
  TaskStatus,
  TimelineActivity,
  ViewConfig,
  WorkspaceMember,
  WorkspaceSettings,
} from "./types";

function attachmentMeta(a: {
  id: string;
  fileName: string;
  mimeType: string;
  size: number;
  targetType: TargetType;
  targetId: string;
  uploaderName?: string;
  createdAt: string;
}): Attachment {
  return {
    id: a.id,
    fileName: a.fileName,
    mimeType: a.mimeType,
    size: a.size,
    targetType: a.targetType,
    targetId: a.targetId,
    uploaderName: a.uploaderName,
    createdAt: a.createdAt,
  };
}

const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days
const INVITE_TTL_MS = 1000 * 60 * 60 * 24 * 7;

// In-memory implementation of the repository API. Used by default (no
// DATABASE_URL). The Prisma/Neon implementation in repositories.prisma.ts
// mirrors these exact signatures; repositories.ts picks one at runtime.

function clone<T>(value: T): T {
  return structuredClone(value);
}

// ---- Members -------------------------------------------------------------

export async function getMembers(): Promise<WorkspaceMember[]> {
  return clone(
    [...store.members].sort((a, b) => a.name.localeCompare(b.name)),
  );
}

export async function getMember(id?: string): Promise<WorkspaceMember | undefined> {
  if (!id) return undefined;
  return clone(store.members.find((m) => m.id === id));
}

export async function getMemberByEmail(
  email: string,
): Promise<WorkspaceMember | undefined> {
  const target = email.trim().toLowerCase();
  return clone(store.members.find((m) => m.email.toLowerCase() === target));
}

export async function getCredentialByEmail(
  email: string,
): Promise<{ member: WorkspaceMember; passwordHash: string } | undefined> {
  const target = email.trim().toLowerCase();
  const member = store.members.find((m) => m.email.toLowerCase() === target);
  if (!member) return undefined;
  const cred = store.credentials.find((c) => c.memberId === member.id);
  if (!cred) return undefined;
  return { member: clone(member), passwordHash: cred.passwordHash };
}

export async function getPasswordHash(
  memberId: string,
): Promise<string | undefined> {
  return store.credentials.find((c) => c.memberId === memberId)?.passwordHash;
}

export async function createMember(input: {
  name: string;
  email: string;
  role: Role;
  passwordHash: string;
  avatarUrl?: string;
}): Promise<WorkspaceMember> {
  const member: WorkspaceMember = {
    id: newId("m"),
    name: input.name,
    email: input.email.trim().toLowerCase(),
    role: input.role,
    avatarUrl: input.avatarUrl ?? "",
    active: true,
  };
  store.members.push(member);
  store.credentials.push({
    memberId: member.id,
    passwordHash: input.passwordHash,
  });
  return clone(member);
}

export async function updateMember(
  id: string,
  patch: Partial<Pick<WorkspaceMember, "name" | "avatarUrl" | "role">>,
): Promise<WorkspaceMember | undefined> {
  const member = store.members.find((m) => m.id === id);
  if (!member) return undefined;
  Object.assign(member, patch);
  return clone(member);
}

export async function updateMemberPassword(
  id: string,
  passwordHash: string,
): Promise<void> {
  const cred = store.credentials.find((c) => c.memberId === id);
  if (cred) cred.passwordHash = passwordHash;
  else store.credentials.push({ memberId: id, passwordHash });
}

export async function countAdmins(): Promise<number> {
  // Only active admins count toward the "last admin" protections.
  return store.members.filter((m) => m.role === "admin" && m.active).length;
}

export async function setMemberActive(
  id: string,
  active: boolean,
): Promise<WorkspaceMember | undefined> {
  const member = store.members.find((m) => m.id === id);
  if (!member) return undefined;
  member.active = active;
  if (!active) store.sessions = store.sessions.filter((s) => s.memberId !== id);
  return clone(member);
}

export async function touchLastActive(id: string): Promise<void> {
  const member = store.members.find((m) => m.id === id);
  if (member) member.lastActiveAt = nowIso();
}

export async function deleteMember(id: string): Promise<boolean> {
  const index = store.members.findIndex((m) => m.id === id);
  if (index === -1) return false;
  store.members.splice(index, 1);
  store.credentials = store.credentials.filter((c) => c.memberId !== id);
  store.sessions = store.sessions.filter((s) => s.memberId !== id);
  store.views = store.views.filter((v) => v.ownerId !== id);
  store.favorites = store.favorites.filter((f) => f.ownerId !== id);
  store.dashboards = store.dashboards.filter((d) => d.ownerId !== id);
  store.calendarEvents = store.calendarEvents.filter((e) => e.ownerId !== id);
  // Null out ownership/assignment references (mirrors Postgres SetNull).
  for (const o of store.opportunities)
    if (o.ownerId === id) o.ownerId = undefined;
  for (const t of store.tasks) if (t.assigneeId === id) t.assigneeId = undefined;
  for (const n of store.notes) if (n.authorId === id) n.authorId = undefined;
  return true;
}

// ---- Sessions ------------------------------------------------------------

export async function createSession(memberId: string): Promise<string> {
  const token = `${newId("s")}${newId("s")}`;
  store.sessions.push({
    token,
    memberId,
    expiresAt: new Date(Date.now() + SESSION_TTL_MS).toISOString(),
    createdAt: nowIso(),
  });
  return token;
}

export async function getSessionMember(
  token: string,
): Promise<WorkspaceMember | undefined> {
  const session = store.sessions.find((s) => s.token === token);
  if (!session) return undefined;
  if (new Date(session.expiresAt).getTime() < Date.now()) {
    store.sessions = store.sessions.filter((s) => s.token !== token);
    return undefined;
  }
  const member = store.members.find((m) => m.id === session.memberId);
  // Deactivated members are treated as signed out on every request.
  if (!member || !member.active) return undefined;
  return clone(member);
}

export async function deleteSession(token: string): Promise<void> {
  store.sessions = store.sessions.filter((s) => s.token !== token);
}

// ---- Invitations ---------------------------------------------------------

export async function createInvitation(input: {
  email: string;
  role: Role;
  invitedByName?: string;
}): Promise<Invitation> {
  const email = input.email.trim().toLowerCase();
  // Replace any existing invitation for the same email.
  store.invitations = store.invitations.filter((i) => i.email !== email);
  const invitation: Invitation = {
    id: newId("inv"),
    email,
    role: input.role,
    token: `${newId("invtok")}${newId("invtok")}`,
    invitedByName: input.invitedByName,
    createdAt: nowIso(),
    expiresAt: new Date(Date.now() + INVITE_TTL_MS).toISOString(),
  };
  store.invitations.push(invitation);
  return clone(invitation);
}

export async function listInvitations(): Promise<Invitation[]> {
  return clone(
    [...store.invitations].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    ),
  );
}

export async function getInvitationByToken(
  token: string,
): Promise<Invitation | undefined> {
  const invitation = store.invitations.find((i) => i.token === token);
  if (!invitation) return undefined;
  if (new Date(invitation.expiresAt).getTime() < Date.now()) return undefined;
  return clone(invitation);
}

export async function deleteInvitation(id: string): Promise<void> {
  store.invitations = store.invitations.filter((i) => i.id !== id);
}

// ---- Saved views ---------------------------------------------------------

export async function listViews(
  objectType: TargetType,
  ownerId: string,
): Promise<SavedView[]> {
  return clone(
    store.views
      .filter((v) => v.objectType === objectType && v.ownerId === ownerId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
  );
}

export async function getView(id: string): Promise<SavedView | undefined> {
  return clone(store.views.find((v) => v.id === id));
}

export async function createView(input: {
  objectType: TargetType;
  ownerId: string;
  name: string;
  config: ViewConfig;
}): Promise<SavedView> {
  const view: SavedView = {
    id: newId("view"),
    objectType: input.objectType,
    ownerId: input.ownerId,
    name: input.name,
    config: input.config,
    createdAt: nowIso(),
  };
  store.views.push(view);
  return clone(view);
}

export async function updateView(
  id: string,
  patch: { name?: string; config?: ViewConfig },
): Promise<SavedView | undefined> {
  const view = store.views.find((v) => v.id === id);
  if (!view) return undefined;
  if (patch.name !== undefined) view.name = patch.name;
  if (patch.config !== undefined) view.config = patch.config;
  return clone(view);
}

export async function deleteView(id: string): Promise<void> {
  store.views = store.views.filter((v) => v.id !== id);
}

// ---- Favorites -----------------------------------------------------------

export async function listFavorites(ownerId: string): Promise<Favorite[]> {
  return clone(store.favorites.filter((f) => f.ownerId === ownerId));
}

export async function listFavoritesWithRecords(
  ownerId: string,
): Promise<FavoriteWithRecord[]> {
  const result: FavoriteWithRecord[] = [];
  for (const fav of store.favorites.filter((f) => f.ownerId === ownerId)) {
    const resolved = resolveFavoriteLabel(fav.targetType, fav.targetId);
    if (resolved) result.push({ ...clone(fav), ...resolved });
  }
  return result.sort((a, b) => a.label.localeCompare(b.label));
}

function resolveFavoriteLabel(
  targetType: TargetType,
  targetId: string,
): { label: string; href: string } | undefined {
  if (targetType === "person") {
    const p = store.people.find((x) => x.id === targetId);
    return p
      ? { label: `${p.firstName} ${p.lastName}`, href: `/people/${p.id}` }
      : undefined;
  }
  if (targetType === "company") {
    const c = store.companies.find((x) => x.id === targetId);
    return c ? { label: c.name, href: `/companies/${c.id}` } : undefined;
  }
  const o = store.opportunities.find((x) => x.id === targetId);
  return o ? { label: o.name, href: `/opportunities/${o.id}` } : undefined;
}

export async function addFavorite(
  ownerId: string,
  targetType: TargetType,
  targetId: string,
): Promise<Favorite> {
  const existing = store.favorites.find(
    (f) =>
      f.ownerId === ownerId &&
      f.targetType === targetType &&
      f.targetId === targetId,
  );
  if (existing) return clone(existing);
  const favorite: Favorite = {
    id: newId("fav"),
    ownerId,
    targetType,
    targetId,
    createdAt: nowIso(),
  };
  store.favorites.push(favorite);
  return clone(favorite);
}

export async function removeFavorite(
  ownerId: string,
  targetType: TargetType,
  targetId: string,
): Promise<void> {
  store.favorites = store.favorites.filter(
    (f) =>
      !(
        f.ownerId === ownerId &&
        f.targetType === targetType &&
        f.targetId === targetId
      ),
  );
}

// ---- Attachments ---------------------------------------------------------

export async function listAttachments(
  targetType: TargetType,
  targetId: string,
): Promise<Attachment[]> {
  return store.attachments
    .filter((a) => a.targetType === targetType && a.targetId === targetId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(attachmentMeta);
}

export async function createAttachment(input: {
  fileName: string;
  mimeType: string;
  size: number;
  dataBase64: string;
  targetType: TargetType;
  targetId: string;
  uploaderName?: string;
}): Promise<Attachment> {
  const record = {
    id: newId("att"),
    fileName: input.fileName,
    mimeType: input.mimeType,
    size: input.size,
    dataBase64: input.dataBase64,
    targetType: input.targetType,
    targetId: input.targetId,
    uploaderName: input.uploaderName,
    createdAt: nowIso(),
  };
  store.attachments.push(record);
  return attachmentMeta(record);
}

export async function getAttachmentData(
  id: string,
): Promise<AttachmentData | undefined> {
  const a = store.attachments.find((x) => x.id === id);
  if (!a) return undefined;
  return { fileName: a.fileName, mimeType: a.mimeType, dataBase64: a.dataBase64 };
}

export async function deleteAttachment(id: string): Promise<void> {
  store.attachments = store.attachments.filter((a) => a.id !== id);
}

// ---- Workspace settings --------------------------------------------------

export async function getWorkspaceSettings(): Promise<WorkspaceSettings> {
  return { ...store.settings };
}

export async function updateWorkspaceSettings(patch: {
  name?: string;
  attachmentCapMb?: number;
}): Promise<WorkspaceSettings> {
  if (patch.name !== undefined && patch.name.trim()) {
    store.settings.name = patch.name.trim();
  }
  if (
    patch.attachmentCapMb !== undefined &&
    Number.isFinite(patch.attachmentCapMb)
  ) {
    store.settings.attachmentCapMb = patch.attachmentCapMb;
  }
  return { ...store.settings };
}

// ---- Audit log (workspace-wide admin/security events) --------------------

export async function logAudit(input: {
  action: AuditAction;
  summary: string;
  actorId?: string;
  actorName?: string;
}): Promise<void> {
  store.auditLogs.unshift({
    id: newId("aud"),
    action: input.action,
    summary: input.summary,
    actorId: input.actorId,
    actorName: input.actorName,
    createdAt: nowIso(),
  });
}

export async function listAuditLogs(limit = 200): Promise<AuditLogEntry[]> {
  return clone(
    [...store.auditLogs]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit),
  );
}

// ---- Admin: aggregate stats & bulk operations ----------------------------

export async function getAttachmentStats(): Promise<AttachmentStats> {
  return {
    count: store.attachments.length,
    totalBytes: store.attachments.reduce((sum, a) => sum + a.size, 0),
  };
}

export async function deleteAllAttachments(): Promise<number> {
  const count = store.attachments.length;
  store.attachments = [];
  return count;
}

// Delete every record of one object type, cascading detaches exactly like the
// single-record delete paths (mirrors the Prisma transaction).
export async function deleteAllRecords(type: TargetType): Promise<number> {
  if (type === "person") {
    const ids = store.people.map((p) => p.id);
    for (const id of ids) await deletePerson(id);
    return ids.length;
  }
  if (type === "company") {
    const ids = store.companies.map((c) => c.id);
    for (const id of ids) await deleteCompany(id);
    return ids.length;
  }
  const ids = store.opportunities.map((o) => o.id);
  for (const id of ids) await deleteOpportunity(id);
  return ids.length;
}

// ---- Calendar events (per-user) ------------------------------------------

function withEventLink(e: CalendarEvent): CalendarEventWithLink {
  if (!e.targetType || !e.targetId) return clone(e);
  const resolved = resolveFavoriteLabel(e.targetType, e.targetId);
  return {
    ...clone(e),
    recordLabel: resolved?.label,
    recordHref: resolved?.href,
  };
}

export async function listCalendarEvents(
  ownerId: string,
): Promise<CalendarEvent[]> {
  return clone(
    store.calendarEvents
      .filter((e) => e.ownerId === ownerId)
      .sort((a, b) => a.startAt.localeCompare(b.startAt)),
  );
}

export async function listCalendarEventsWithLinks(
  ownerId: string,
): Promise<CalendarEventWithLink[]> {
  return store.calendarEvents
    .filter((e) => e.ownerId === ownerId)
    .sort((a, b) => a.startAt.localeCompare(b.startAt))
    .map(withEventLink);
}

export async function getEventsForTarget(
  ownerId: string,
  targetType: TargetType,
  targetId: string,
): Promise<CalendarEvent[]> {
  return clone(
    store.calendarEvents
      .filter(
        (e) =>
          e.ownerId === ownerId &&
          e.targetType === targetType &&
          e.targetId === targetId,
      )
      .sort((a, b) => a.startAt.localeCompare(b.startAt)),
  );
}

export async function getCalendarEvent(
  id: string,
): Promise<CalendarEvent | undefined> {
  return clone(store.calendarEvents.find((e) => e.id === id));
}

export async function createCalendarEvent(input: {
  ownerId: string;
  title: string;
  type: AppointmentType;
  startAt: string;
  endAt: string;
  allDay: boolean;
  location?: string;
  notes?: string;
  targetType?: TargetType;
  targetId?: string;
}): Promise<CalendarEvent> {
  const event: CalendarEvent = {
    id: newId("evt"),
    ownerId: input.ownerId,
    title: input.title,
    type: input.type,
    startAt: input.startAt,
    endAt: input.endAt,
    allDay: input.allDay,
    location: input.location,
    notes: input.notes,
    targetType: input.targetType,
    targetId: input.targetId,
    createdAt: nowIso(),
  };
  store.calendarEvents.push(event);
  return clone(event);
}

export async function updateCalendarEvent(
  id: string,
  patch: Partial<Omit<CalendarEvent, "id" | "ownerId" | "createdAt">>,
): Promise<CalendarEvent | undefined> {
  const event = store.calendarEvents.find((e) => e.id === id);
  if (!event) return undefined;
  Object.assign(event, patch);
  return clone(event);
}

export async function deleteCalendarEvent(id: string): Promise<void> {
  store.calendarEvents = store.calendarEvents.filter((e) => e.id !== id);
}

// ---- Dashboard config (per-user) -----------------------------------------

export async function getDashboardConfig(
  ownerId: string,
): Promise<DashboardConfig | undefined> {
  return clone(store.dashboards.find((d) => d.ownerId === ownerId));
}

export async function saveDashboardConfig(
  ownerId: string,
  widgets: DashboardWidget[],
): Promise<DashboardConfig> {
  const existing = store.dashboards.find((d) => d.ownerId === ownerId);
  if (existing) {
    existing.widgets = widgets;
    return clone(existing);
  }
  const config: DashboardConfig = { ownerId, widgets };
  store.dashboards.push(config);
  return clone(config);
}

export async function deleteDashboardConfig(ownerId: string): Promise<void> {
  store.dashboards = store.dashboards.filter((d) => d.ownerId !== ownerId);
}

// ---- Automations (workspace-level) ---------------------------------------

export async function listAutomations(): Promise<Automation[]> {
  return clone(
    [...store.automations].sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
  );
}

export async function createAutomation(input: {
  name: string;
  trigger: Automation["trigger"];
  action: Automation["action"];
  enabled?: boolean;
  triggerStage?: OpportunityStage;
  taskTitle?: string;
  taskDueInDays?: number;
  noteTitle?: string;
  noteBody?: string;
  activitySummary?: string;
}): Promise<Automation> {
  const automation: Automation = {
    id: newId("auto"),
    name: input.name,
    enabled: input.enabled ?? true,
    trigger: input.trigger,
    triggerStage: input.triggerStage,
    action: input.action,
    taskTitle: input.taskTitle,
    taskDueInDays: input.taskDueInDays,
    noteTitle: input.noteTitle,
    noteBody: input.noteBody,
    activitySummary: input.activitySummary,
    createdAt: nowIso(),
  };
  store.automations.push(automation);
  return clone(automation);
}

export async function updateAutomation(
  id: string,
  patch: Partial<Omit<Automation, "id" | "createdAt">>,
): Promise<Automation | undefined> {
  const automation = store.automations.find((a) => a.id === id);
  if (!automation) return undefined;
  Object.assign(automation, patch);
  return clone(automation);
}

export async function deleteAutomation(id: string): Promise<void> {
  store.automations = store.automations.filter((a) => a.id !== id);
}

// ---- Recent activity (across all records) --------------------------------

export async function getRecentActivities(
  limit = 8,
): Promise<TimelineActivity[]> {
  return clone(
    [...store.activities]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit),
  );
}

// ---- Companies -----------------------------------------------------------

export async function getCompanies(): Promise<Company[]> {
  return clone(
    [...store.companies].sort((a, b) => a.name.localeCompare(b.name)),
  );
}

export async function getCompany(id: string): Promise<Company | undefined> {
  return clone(store.companies.find((c) => c.id === id));
}

export async function updateCompany(
  id: string,
  patch: Partial<Company>,
): Promise<Company | undefined> {
  const company = store.companies.find((c) => c.id === id);
  if (!company) return undefined;
  Object.assign(company, patch, { updatedAt: nowIso() });
  return clone(company);
}

export async function createCompany(
  input: Pick<Company, "name"> & Partial<Company>,
): Promise<Company> {
  const company: Company = {
    id: newId("c"),
    name: input.name,
    domainName: input.domainName,
    address: input.address,
    employees: input.employees,
    annualRevenue: input.annualRevenue,
    linkedinUrl: input.linkedinUrl,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
  store.companies.push(company);
  return clone(company);
}

export async function deleteCompany(id: string): Promise<boolean> {
  const index = store.companies.findIndex((c) => c.id === id);
  if (index === -1) return false;
  store.companies.splice(index, 1);
  // Detach references so we never leave dangling foreign keys (mirrors the
  // Postgres `onDelete: SetNull` on Person.company / Opportunity.company).
  for (const p of store.people) if (p.companyId === id) p.companyId = undefined;
  for (const o of store.opportunities)
    if (o.companyId === id) o.companyId = undefined;
  detachTarget("company", id);
  return true;
}

// ---- People --------------------------------------------------------------

function joinPerson(person: Person): PersonWithRelations {
  return {
    ...person,
    company: store.companies.find((c) => c.id === person.companyId),
  };
}

export async function getPeople(): Promise<PersonWithRelations[]> {
  return clone(
    [...store.people]
      .sort((a, b) => a.lastName.localeCompare(b.lastName))
      .map(joinPerson),
  );
}

export async function getPerson(
  id: string,
): Promise<PersonWithRelations | undefined> {
  const person = store.people.find((p) => p.id === id);
  return person ? clone(joinPerson(person)) : undefined;
}

export async function getPeopleByCompany(
  companyId: string,
): Promise<Person[]> {
  return clone(store.people.filter((p) => p.companyId === companyId));
}

export async function updatePerson(
  id: string,
  patch: Partial<Person>,
): Promise<Person | undefined> {
  const person = store.people.find((p) => p.id === id);
  if (!person) return undefined;
  Object.assign(person, patch, { updatedAt: nowIso() });
  return clone(person);
}

export async function createPerson(
  input: Pick<Person, "firstName" | "lastName"> & Partial<Person>,
): Promise<Person> {
  const person: Person = {
    id: newId("p"),
    firstName: input.firstName,
    lastName: input.lastName,
    email: input.email,
    phone: input.phone,
    jobTitle: input.jobTitle,
    city: input.city,
    linkedinUrl: input.linkedinUrl,
    companyId: input.companyId,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
  store.people.push(person);
  return clone(person);
}

export async function deletePerson(id: string): Promise<boolean> {
  const index = store.people.findIndex((p) => p.id === id);
  if (index === -1) return false;
  store.people.splice(index, 1);
  for (const o of store.opportunities)
    if (o.pointOfContactId === id) o.pointOfContactId = undefined;
  detachTarget("person", id);
  return true;
}

// ---- Opportunities -------------------------------------------------------

function joinOpportunity(opp: Opportunity): OpportunityWithRelations {
  return {
    ...opp,
    company: store.companies.find((c) => c.id === opp.companyId),
    pointOfContact: store.people.find((p) => p.id === opp.pointOfContactId),
    owner: store.members.find((m) => m.id === opp.ownerId),
  };
}

export async function getOpportunities(): Promise<OpportunityWithRelations[]> {
  return clone(
    [...store.opportunities]
      .sort((a, b) => (b.amount ?? 0) - (a.amount ?? 0))
      .map(joinOpportunity),
  );
}

export async function getOpportunity(
  id: string,
): Promise<OpportunityWithRelations | undefined> {
  const opp = store.opportunities.find((o) => o.id === id);
  return opp ? clone(joinOpportunity(opp)) : undefined;
}

export async function getOpportunitiesByCompany(
  companyId: string,
): Promise<OpportunityWithRelations[]> {
  return clone(
    store.opportunities
      .filter((o) => o.companyId === companyId)
      .map(joinOpportunity),
  );
}

export async function updateOpportunity(
  id: string,
  patch: Partial<Opportunity>,
): Promise<Opportunity | undefined> {
  const opp = store.opportunities.find((o) => o.id === id);
  if (!opp) return undefined;
  Object.assign(opp, patch, { updatedAt: nowIso() });
  return clone(opp);
}

export async function setOpportunityStage(
  id: string,
  stage: OpportunityStage,
): Promise<Opportunity | undefined> {
  return updateOpportunity(id, { stage });
}

export async function createOpportunity(
  input: Pick<Opportunity, "name"> & Partial<Opportunity>,
): Promise<Opportunity> {
  const opp: Opportunity = {
    id: newId("o"),
    name: input.name,
    amount: input.amount,
    stage: input.stage ?? "new",
    closeDate: input.closeDate,
    companyId: input.companyId,
    pointOfContactId: input.pointOfContactId,
    ownerId: input.ownerId,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
  store.opportunities.push(opp);
  return clone(opp);
}

export async function deleteOpportunity(id: string): Promise<boolean> {
  const index = store.opportunities.findIndex((o) => o.id === id);
  if (index === -1) return false;
  store.opportunities.splice(index, 1);
  detachTarget("opportunity", id);
  return true;
}

// ---- Notes & Tasks (polymorphic targets) --------------------------------

function targetMatches(target: RecordTarget, type: TargetType, id: string) {
  return target.targetType === type && target.targetId === id;
}

// Remove a deleted record's polymorphic references: strip it from note/task
// targets (dropping notes/tasks that no longer point at anything) and delete
// its timeline activities. Keeps the in-memory store internally consistent.
function detachTarget(type: TargetType, id: string): void {
  const strip = <T extends { targets: RecordTarget[] }>(items: T[]): T[] => {
    for (const item of items) {
      item.targets = item.targets.filter((t) => !targetMatches(t, type, id));
    }
    return items.filter((item) => item.targets.length > 0);
  };
  store.notes = strip(store.notes);
  store.tasks = strip(store.tasks);
  store.activities = store.activities.filter(
    (a) => !(a.targetType === type && a.targetId === id),
  );
  store.favorites = store.favorites.filter(
    (f) => !(f.targetType === type && f.targetId === id),
  );
  store.attachments = store.attachments.filter(
    (a) => !(a.targetType === type && a.targetId === id),
  );
}

export async function getNotes(): Promise<Note[]> {
  return clone(
    [...store.notes].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  );
}

export async function getNotesForTarget(
  type: TargetType,
  id: string,
): Promise<Note[]> {
  return clone(
    store.notes.filter((n) => n.targets.some((t) => targetMatches(t, type, id))),
  );
}

export async function createNote(input: {
  title: string;
  body?: string;
  authorId?: string;
  targets: RecordTarget[];
}): Promise<Note> {
  const note: Note = {
    id: newId("n"),
    title: input.title,
    body: input.body,
    authorId: input.authorId,
    targets: input.targets,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
  store.notes.unshift(note);
  return clone(note);
}

export async function getTasks(): Promise<Task[]> {
  return clone(
    [...store.tasks].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  );
}

export async function getTasksForTarget(
  type: TargetType,
  id: string,
): Promise<Task[]> {
  return clone(
    store.tasks.filter((t) => t.targets.some((x) => targetMatches(x, type, id))),
  );
}

export async function createTask(input: {
  title: string;
  body?: string;
  status?: TaskStatus;
  dueDate?: string;
  assigneeId?: string;
  targets: RecordTarget[];
}): Promise<Task> {
  const task: Task = {
    id: newId("t"),
    title: input.title,
    body: input.body,
    status: input.status ?? "todo",
    dueDate: input.dueDate,
    assigneeId: input.assigneeId,
    targets: input.targets,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
  store.tasks.unshift(task);
  return clone(task);
}

export async function setTaskStatus(
  id: string,
  status: TaskStatus,
): Promise<Task | undefined> {
  const task = store.tasks.find((t) => t.id === id);
  if (!task) return undefined;
  task.status = status;
  task.updatedAt = nowIso();
  return clone(task);
}

// ---- Timeline ------------------------------------------------------------

export async function getTimelineForTarget(
  type: TargetType,
  id: string,
): Promise<TimelineActivity[]> {
  return clone(
    store.activities
      .filter((a) => a.targetType === type && a.targetId === id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  );
}

export async function logActivity(input: {
  type: TimelineActivity["type"];
  summary: string;
  targetType: TargetType;
  targetId: string;
  actorName?: string;
}): Promise<void> {
  store.activities.unshift({
    id: newId("a"),
    type: input.type,
    summary: input.summary,
    targetType: input.targetType,
    targetId: input.targetId,
    actorName: input.actorName,
    createdAt: nowIso(),
  });
}

// ---- Search (for the command menu) --------------------------------------

export type SearchResult = {
  id: string;
  type: TargetType;
  title: string;
  subtitle?: string;
};

export async function searchRecords(
  query: string,
  limit = 12,
): Promise<SearchResult[]> {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const results: SearchResult[] = [];

  for (const p of store.people) {
    const name = `${p.firstName} ${p.lastName}`;
    if (
      name.toLowerCase().includes(q) ||
      (p.email ?? "").toLowerCase().includes(q)
    ) {
      results.push({
        id: p.id,
        type: "person",
        title: name,
        subtitle: p.jobTitle,
      });
    }
  }
  for (const c of store.companies) {
    if (c.name.toLowerCase().includes(q)) {
      results.push({
        id: c.id,
        type: "company",
        title: c.name,
        subtitle: c.domainName,
      });
    }
  }
  for (const o of store.opportunities) {
    if (o.name.toLowerCase().includes(q)) {
      results.push({ id: o.id, type: "opportunity", title: o.name });
    }
  }
  return results.slice(0, limit);
}
