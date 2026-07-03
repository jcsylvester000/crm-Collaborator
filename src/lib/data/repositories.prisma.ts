import { Prisma } from "@prisma/client";
import { prisma } from "../db";
import type {
  ActivityType,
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
  Task,
  TargetType,
  TaskStatus,
  TimelineActivity,
  ViewConfig,
  WorkspaceMember,
  WorkspaceSettings,
} from "./types";

const WORKSPACE_SETTINGS_ID = "workspace";

const APPOINTMENT_TO_DB = {
  meeting: "MEETING",
  call: "CALL",
  demo: "DEMO",
  follow_up: "FOLLOW_UP",
  deadline: "DEADLINE",
  personal: "PERSONAL",
  other: "OTHER",
} as const;
const APPOINTMENT_FROM_DB: Record<string, AppointmentType> = {
  MEETING: "meeting",
  CALL: "call",
  DEMO: "demo",
  FOLLOW_UP: "follow_up",
  DEADLINE: "deadline",
  PERSONAL: "personal",
  OTHER: "other",
};

const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days
const INVITE_TTL_MS = 1000 * 60 * 60 * 24 * 7;

const ROLE_TO_DB = {
  admin: "ADMIN",
  member: "MEMBER",
  viewer: "VIEWER",
} as const;
const ROLE_FROM_DB: Record<string, Role> = {
  ADMIN: "admin",
  MEMBER: "member",
  VIEWER: "viewer",
};

// Prisma/Neon implementation of the repository API. Loaded only when
// DATABASE_URL is set (see repositories.ts). Function signatures are
// identical to repositories.memory.ts so the rest of the app is unchanged.
//
// Domain types use lowercase string unions; the Postgres schema uses
// uppercase Prisma enums. The maps below translate between them.

// `as const` keeps the values as string-literal types, which are structurally
// identical to Prisma's generated enum unions — so they assign without casts
// and without depending on Prisma's exact input-type names.
const STAGE_TO_DB = {
  new: "NEW",
  screening: "SCREENING",
  meeting: "MEETING",
  proposal: "PROPOSAL",
  customer: "CUSTOMER",
  lost: "LOST",
} as const;
const STAGE_FROM_DB: Record<string, OpportunityStage> = {
  NEW: "new",
  SCREENING: "screening",
  MEETING: "meeting",
  PROPOSAL: "proposal",
  CUSTOMER: "customer",
  LOST: "lost",
};

const STATUS_TO_DB = {
  todo: "TODO",
  in_progress: "IN_PROGRESS",
  done: "DONE",
} as const;
const STATUS_FROM_DB: Record<string, TaskStatus> = {
  TODO: "todo",
  IN_PROGRESS: "in_progress",
  DONE: "done",
};

const ACTIVITY_TO_DB = {
  note: "NOTE",
  task: "TASK",
  field_update: "FIELD_UPDATE",
  record_created: "RECORD_CREATED",
} as const;
const ACTIVITY_FROM_DB: Record<string, ActivityType> = {
  NOTE: "note",
  TASK: "task",
  FIELD_UPDATE: "field_update",
  RECORD_CREATED: "record_created",
};

const TARGET_TO_DB = {
  person: "PERSON",
  company: "COMPANY",
  opportunity: "OPPORTUNITY",
} as const;
const TARGET_FROM_DB: Record<string, TargetType> = {
  PERSON: "person",
  COMPANY: "company",
  OPPORTUNITY: "opportunity",
};

const undef = <T>(value: T | null): T | undefined =>
  value === null ? undefined : value;

// ---- Row mappers ---------------------------------------------------------

type CompanyRow = {
  id: string;
  name: string;
  domainName: string | null;
  address: string | null;
  employees: number | null;
  annualRevenue: number | null;
  linkedinUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
};

function mapCompany(c: CompanyRow): Company {
  return {
    id: c.id,
    name: c.name,
    domainName: undef(c.domainName),
    address: undef(c.address),
    employees: undef(c.employees),
    annualRevenue: undef(c.annualRevenue),
    linkedinUrl: undef(c.linkedinUrl),
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  };
}

type PersonRow = {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  jobTitle: string | null;
  city: string | null;
  linkedinUrl: string | null;
  companyId: string | null;
  createdAt: Date;
  updatedAt: Date;
};

function mapPerson(p: PersonRow): Person {
  return {
    id: p.id,
    firstName: p.firstName,
    lastName: p.lastName,
    email: undef(p.email),
    phone: undef(p.phone),
    jobTitle: undef(p.jobTitle),
    city: undef(p.city),
    linkedinUrl: undef(p.linkedinUrl),
    companyId: undef(p.companyId),
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

type OpportunityRow = {
  id: string;
  name: string;
  amount: number | null;
  stage: string;
  closeDate: Date | null;
  companyId: string | null;
  pointOfContactId: string | null;
  ownerId: string | null;
  createdAt: Date;
  updatedAt: Date;
};

function mapOpportunity(o: OpportunityRow): Opportunity {
  return {
    id: o.id,
    name: o.name,
    amount: undef(o.amount),
    stage: STAGE_FROM_DB[o.stage] ?? "new",
    closeDate: o.closeDate ? o.closeDate.toISOString() : undefined,
    companyId: undef(o.companyId),
    pointOfContactId: undef(o.pointOfContactId),
    ownerId: undef(o.ownerId),
    createdAt: o.createdAt.toISOString(),
    updatedAt: o.updatedAt.toISOString(),
  };
}

type MemberRow = {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  role: string;
  active: boolean;
  lastActiveAt: Date | null;
  passwordHash?: string | null;
};

function mapMember(m: MemberRow): WorkspaceMember {
  return {
    id: m.id,
    name: m.name,
    email: m.email,
    avatarUrl: undef(m.avatarUrl),
    role: ROLE_FROM_DB[m.role] ?? "member",
    active: m.active,
    lastActiveAt: m.lastActiveAt ? m.lastActiveAt.toISOString() : undefined,
  };
}

type TargetRow = { targetType: string; targetId: string };

function mapTargets(targets: TargetRow[]): RecordTarget[] {
  return targets.map((t) => ({
    targetType: TARGET_FROM_DB[t.targetType] ?? "person",
    targetId: t.targetId,
  }));
}

// ---- Members -------------------------------------------------------------

export async function getMembers(): Promise<WorkspaceMember[]> {
  const rows = await prisma.workspaceMember.findMany({ orderBy: { name: "asc" } });
  return rows.map(mapMember);
}

export async function getMember(id?: string): Promise<WorkspaceMember | undefined> {
  if (!id) return undefined;
  const row = await prisma.workspaceMember.findUnique({ where: { id } });
  return row ? mapMember(row) : undefined;
}

export async function getMemberByEmail(
  email: string,
): Promise<WorkspaceMember | undefined> {
  const row = await prisma.workspaceMember.findUnique({
    where: { email: email.trim().toLowerCase() },
  });
  return row ? mapMember(row) : undefined;
}

export async function getCredentialByEmail(
  email: string,
): Promise<{ member: WorkspaceMember; passwordHash: string } | undefined> {
  const row = await prisma.workspaceMember.findUnique({
    where: { email: email.trim().toLowerCase() },
  });
  if (!row || !row.passwordHash) return undefined;
  return { member: mapMember(row), passwordHash: row.passwordHash };
}

export async function getPasswordHash(
  memberId: string,
): Promise<string | undefined> {
  const row = await prisma.workspaceMember.findUnique({
    where: { id: memberId },
    select: { passwordHash: true },
  });
  return row?.passwordHash ?? undefined;
}

export async function createMember(input: {
  name: string;
  email: string;
  role: Role;
  passwordHash: string;
  avatarUrl?: string;
}): Promise<WorkspaceMember> {
  const row = await prisma.workspaceMember.create({
    data: {
      name: input.name,
      email: input.email.trim().toLowerCase(),
      role: ROLE_TO_DB[input.role],
      passwordHash: input.passwordHash,
      avatarUrl: input.avatarUrl ?? null,
    },
  });
  return mapMember(row);
}

export async function updateMember(
  id: string,
  patch: Partial<Pick<WorkspaceMember, "name" | "avatarUrl" | "role">>,
): Promise<WorkspaceMember | undefined> {
  const data: Prisma.WorkspaceMemberUncheckedUpdateInput = {};
  if (patch.name !== undefined) data.name = patch.name;
  if ("avatarUrl" in patch) data.avatarUrl = patch.avatarUrl ?? null;
  if (patch.role !== undefined) data.role = ROLE_TO_DB[patch.role];
  const row = await prisma.workspaceMember.update({ where: { id }, data });
  return mapMember(row);
}

export async function updateMemberPassword(
  id: string,
  passwordHash: string,
): Promise<void> {
  await prisma.workspaceMember.update({
    where: { id },
    data: { passwordHash },
  });
}

export async function countAdmins(): Promise<number> {
  return prisma.workspaceMember.count({
    where: { role: "ADMIN", active: true },
  });
}

export async function setMemberActive(
  id: string,
  active: boolean,
): Promise<WorkspaceMember | undefined> {
  const row = await prisma.workspaceMember.update({
    where: { id },
    data: { active },
  });
  // Force sign-out of a deactivated member by dropping their sessions.
  if (!active) await prisma.session.deleteMany({ where: { memberId: id } });
  return mapMember(row);
}

export async function touchLastActive(id: string): Promise<void> {
  await prisma.workspaceMember
    .update({ where: { id }, data: { lastActiveAt: new Date() } })
    .catch(() => undefined);
}

export async function deleteMember(id: string): Promise<boolean> {
  // Sessions cascade (schema). Ownership/assignment FKs are onDelete: SetNull.
  await prisma.workspaceMember.delete({ where: { id } });
  return true;
}

// ---- Sessions ------------------------------------------------------------

export async function createSession(memberId: string): Promise<string> {
  const row = await prisma.session.create({
    data: {
      memberId,
      token: crypto.randomUUID() + crypto.randomUUID(),
      expiresAt: new Date(Date.now() + SESSION_TTL_MS),
    },
  });
  return row.token;
}

export async function getSessionMember(
  token: string,
): Promise<WorkspaceMember | undefined> {
  const session = await prisma.session.findUnique({
    where: { token },
    include: { member: true },
  });
  if (!session) return undefined;
  if (session.expiresAt.getTime() < Date.now()) {
    await prisma.session.delete({ where: { token } }).catch(() => undefined);
    return undefined;
  }
  // Deactivated members are treated as signed out on every request.
  if (!session.member.active) return undefined;
  return mapMember(session.member);
}

export async function deleteSession(token: string): Promise<void> {
  await prisma.session.delete({ where: { token } }).catch(() => undefined);
}

// ---- Invitations ---------------------------------------------------------

export async function createInvitation(input: {
  email: string;
  role: Role;
  invitedByName?: string;
}): Promise<Invitation> {
  const email = input.email.trim().toLowerCase();
  const row = await prisma.invitation.upsert({
    where: { email },
    update: {
      role: ROLE_TO_DB[input.role],
      token: crypto.randomUUID() + crypto.randomUUID(),
      invitedByName: input.invitedByName ?? null,
      expiresAt: new Date(Date.now() + INVITE_TTL_MS),
    },
    create: {
      email,
      role: ROLE_TO_DB[input.role],
      token: crypto.randomUUID() + crypto.randomUUID(),
      invitedByName: input.invitedByName ?? null,
      expiresAt: new Date(Date.now() + INVITE_TTL_MS),
    },
  });
  return mapInvitation(row);
}

export async function listInvitations(): Promise<Invitation[]> {
  const rows = await prisma.invitation.findMany({
    orderBy: { createdAt: "desc" },
  });
  return rows.map(mapInvitation);
}

export async function getInvitationByToken(
  token: string,
): Promise<Invitation | undefined> {
  const row = await prisma.invitation.findUnique({ where: { token } });
  if (!row) return undefined;
  if (row.expiresAt.getTime() < Date.now()) return undefined;
  return mapInvitation(row);
}

export async function deleteInvitation(id: string): Promise<void> {
  await prisma.invitation.delete({ where: { id } }).catch(() => undefined);
}

type InvitationRow = {
  id: string;
  email: string;
  role: string;
  token: string;
  invitedByName: string | null;
  createdAt: Date;
  expiresAt: Date;
};

function mapInvitation(i: InvitationRow): Invitation {
  return {
    id: i.id,
    email: i.email,
    role: ROLE_FROM_DB[i.role] ?? "member",
    token: i.token,
    invitedByName: undef(i.invitedByName),
    createdAt: i.createdAt.toISOString(),
    expiresAt: i.expiresAt.toISOString(),
  };
}

// ---- Saved views ---------------------------------------------------------

type ViewRow = {
  id: string;
  objectType: string;
  ownerId: string;
  name: string;
  config: Prisma.JsonValue;
  createdAt: Date;
};

function mapView(v: ViewRow): SavedView {
  return {
    id: v.id,
    objectType: TARGET_FROM_DB[v.objectType] ?? "person",
    ownerId: v.ownerId,
    name: v.name,
    config: v.config as unknown as ViewConfig,
    createdAt: v.createdAt.toISOString(),
  };
}

export async function listViews(
  objectType: TargetType,
  ownerId: string,
): Promise<SavedView[]> {
  const rows = await prisma.savedView.findMany({
    where: { objectType: TARGET_TO_DB[objectType], ownerId },
    orderBy: { createdAt: "asc" },
  });
  return rows.map(mapView);
}

export async function getView(id: string): Promise<SavedView | undefined> {
  const row = await prisma.savedView.findUnique({ where: { id } });
  return row ? mapView(row) : undefined;
}

export async function createView(input: {
  objectType: TargetType;
  ownerId: string;
  name: string;
  config: ViewConfig;
}): Promise<SavedView> {
  const row = await prisma.savedView.create({
    data: {
      objectType: TARGET_TO_DB[input.objectType],
      ownerId: input.ownerId,
      name: input.name,
      config: input.config as unknown as Prisma.InputJsonValue,
    },
  });
  return mapView(row);
}

export async function updateView(
  id: string,
  patch: { name?: string; config?: ViewConfig },
): Promise<SavedView | undefined> {
  const data: Prisma.SavedViewUncheckedUpdateInput = {};
  if (patch.name !== undefined) data.name = patch.name;
  if (patch.config !== undefined)
    data.config = patch.config as unknown as Prisma.InputJsonValue;
  const row = await prisma.savedView.update({ where: { id }, data });
  return mapView(row);
}

export async function deleteView(id: string): Promise<void> {
  await prisma.savedView.delete({ where: { id } }).catch(() => undefined);
}

// ---- Favorites -----------------------------------------------------------

type FavoriteRow = {
  id: string;
  ownerId: string;
  targetType: string;
  targetId: string;
  createdAt: Date;
};

function mapFavorite(f: FavoriteRow): Favorite {
  return {
    id: f.id,
    ownerId: f.ownerId,
    targetType: TARGET_FROM_DB[f.targetType] ?? "person",
    targetId: f.targetId,
    createdAt: f.createdAt.toISOString(),
  };
}

export async function listFavorites(ownerId: string): Promise<Favorite[]> {
  const rows = await prisma.favorite.findMany({ where: { ownerId } });
  return rows.map(mapFavorite);
}

export async function listFavoritesWithRecords(
  ownerId: string,
): Promise<FavoriteWithRecord[]> {
  const favs = await prisma.favorite.findMany({ where: { ownerId } });
  const idsOf = (t: string) =>
    favs.filter((f) => f.targetType === t).map((f) => f.targetId);
  const [people, companies, opportunities] = await Promise.all([
    prisma.person.findMany({ where: { id: { in: idsOf("PERSON") } } }),
    prisma.company.findMany({ where: { id: { in: idsOf("COMPANY") } } }),
    prisma.opportunity.findMany({ where: { id: { in: idsOf("OPPORTUNITY") } } }),
  ]);

  const result: FavoriteWithRecord[] = [];
  for (const f of favs) {
    let resolved: { label: string; href: string } | undefined;
    if (f.targetType === "PERSON") {
      const p = people.find((x) => x.id === f.targetId);
      if (p) resolved = { label: `${p.firstName} ${p.lastName}`, href: `/people/${p.id}` };
    } else if (f.targetType === "COMPANY") {
      const c = companies.find((x) => x.id === f.targetId);
      if (c) resolved = { label: c.name, href: `/companies/${c.id}` };
    } else {
      const o = opportunities.find((x) => x.id === f.targetId);
      if (o) resolved = { label: o.name, href: `/opportunities/${o.id}` };
    }
    if (resolved) result.push({ ...mapFavorite(f), ...resolved });
  }
  return result.sort((a, b) => a.label.localeCompare(b.label));
}

export async function addFavorite(
  ownerId: string,
  targetType: TargetType,
  targetId: string,
): Promise<Favorite> {
  const row = await prisma.favorite.upsert({
    where: {
      ownerId_targetType_targetId: {
        ownerId,
        targetType: TARGET_TO_DB[targetType],
        targetId,
      },
    },
    update: {},
    create: { ownerId, targetType: TARGET_TO_DB[targetType], targetId },
  });
  return mapFavorite(row);
}

export async function removeFavorite(
  ownerId: string,
  targetType: TargetType,
  targetId: string,
): Promise<void> {
  await prisma.favorite.deleteMany({
    where: { ownerId, targetType: TARGET_TO_DB[targetType], targetId },
  });
}

// ---- Attachments ---------------------------------------------------------

type AttachmentRow = {
  id: string;
  fileName: string;
  mimeType: string;
  size: number;
  targetType: string;
  targetId: string;
  uploaderName: string | null;
  createdAt: Date;
};

function mapAttachment(a: AttachmentRow): Attachment {
  return {
    id: a.id,
    fileName: a.fileName,
    mimeType: a.mimeType,
    size: a.size,
    targetType: TARGET_FROM_DB[a.targetType] ?? "person",
    targetId: a.targetId,
    uploaderName: undef(a.uploaderName),
    createdAt: a.createdAt.toISOString(),
  };
}

export async function listAttachments(
  targetType: TargetType,
  targetId: string,
): Promise<Attachment[]> {
  const rows = await prisma.attachment.findMany({
    where: { targetType: TARGET_TO_DB[targetType], targetId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      fileName: true,
      mimeType: true,
      size: true,
      targetType: true,
      targetId: true,
      uploaderName: true,
      createdAt: true,
    },
  });
  return rows.map(mapAttachment);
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
  const row = await prisma.attachment.create({
    data: {
      fileName: input.fileName,
      mimeType: input.mimeType,
      size: input.size,
      data: Buffer.from(input.dataBase64, "base64"),
      targetType: TARGET_TO_DB[input.targetType],
      targetId: input.targetId,
      uploaderName: input.uploaderName ?? null,
    },
    select: {
      id: true,
      fileName: true,
      mimeType: true,
      size: true,
      targetType: true,
      targetId: true,
      uploaderName: true,
      createdAt: true,
    },
  });
  return mapAttachment(row);
}

export async function getAttachmentData(
  id: string,
): Promise<AttachmentData | undefined> {
  const row = await prisma.attachment.findUnique({
    where: { id },
    select: { fileName: true, mimeType: true, data: true },
  });
  if (!row) return undefined;
  return {
    fileName: row.fileName,
    mimeType: row.mimeType,
    dataBase64: Buffer.from(row.data).toString("base64"),
  };
}

export async function deleteAttachment(id: string): Promise<void> {
  await prisma.attachment.delete({ where: { id } }).catch(() => undefined);
}

// ---- Workspace settings --------------------------------------------------

export async function getWorkspaceSettings(): Promise<WorkspaceSettings> {
  // Read-then-create rather than upsert: the settings row is a singleton, and
  // concurrent first-load requests would otherwise race to `create` the same
  // fixed id and trip the unique constraint. If we lose the create race, just
  // read the row the winner made.
  let row = await prisma.workspaceSettings.findUnique({
    where: { id: WORKSPACE_SETTINGS_ID },
  });
  if (!row) {
    row = await prisma.workspaceSettings
      .create({ data: { id: WORKSPACE_SETTINGS_ID, name: "Collaborator" } })
      .catch(() =>
        prisma.workspaceSettings.findUnique({
          where: { id: WORKSPACE_SETTINGS_ID },
        }),
      );
  }
  return {
    name: row?.name ?? "Collaborator",
    attachmentCapMb: row?.attachmentCapMb ?? 5,
  };
}

export async function updateWorkspaceSettings(patch: {
  name?: string;
  attachmentCapMb?: number;
}): Promise<WorkspaceSettings> {
  const name = patch.name?.trim();
  const update: Prisma.WorkspaceSettingsUncheckedUpdateInput = {};
  if (name) update.name = name;
  if (
    patch.attachmentCapMb !== undefined &&
    Number.isFinite(patch.attachmentCapMb)
  ) {
    update.attachmentCapMb = patch.attachmentCapMb;
  }
  const row = await prisma.workspaceSettings.upsert({
    where: { id: WORKSPACE_SETTINGS_ID },
    update,
    create: { id: WORKSPACE_SETTINGS_ID, name: name || "Collaborator" },
  });
  return { name: row.name, attachmentCapMb: row.attachmentCapMb };
}

// ---- Admin: audit log, stats, bulk ops -----------------------------------

const AUDIT_ACTION_SET = new Set([
  "member_invited",
  "member_role_changed",
  "member_deactivated",
  "member_reactivated",
  "member_removed",
  "invitation_revoked",
  "invitation_resent",
  "settings_updated",
  "records_bulk_deleted",
  "attachments_cleared",
  "login",
]);

function mapAudit(a: {
  id: string;
  action: string;
  summary: string;
  actorId: string | null;
  actorName: string | null;
  createdAt: Date;
}): AuditLogEntry {
  const action = (AUDIT_ACTION_SET.has(a.action) ? a.action : "login") as AuditAction;
  return {
    id: a.id,
    action,
    summary: a.summary,
    actorId: undef(a.actorId),
    actorName: undef(a.actorName),
    createdAt: a.createdAt.toISOString(),
  };
}

export async function logAudit(input: {
  action: AuditAction;
  summary: string;
  actorId?: string;
  actorName?: string;
}): Promise<void> {
  await prisma.auditLog.create({
    data: {
      action: input.action,
      summary: input.summary,
      actorId: input.actorId ?? null,
      actorName: input.actorName ?? null,
    },
  });
}

export async function listAuditLogs(limit = 200): Promise<AuditLogEntry[]> {
  const rows = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
  });
  return rows.map(mapAudit);
}

export async function getAttachmentStats(): Promise<AttachmentStats> {
  const agg = await prisma.attachment.aggregate({
    _count: { _all: true },
    _sum: { size: true },
  });
  return { count: agg._count._all, totalBytes: agg._sum.size ?? 0 };
}

export async function deleteAllAttachments(): Promise<number> {
  const res = await prisma.attachment.deleteMany({});
  return res.count;
}

export async function deleteAllRecords(type: TargetType): Promise<number> {
  const targetType = TARGET_TO_DB[type];
  return prisma.$transaction(async (tx) => {
    // Detach polymorphic references first (notes/tasks targets, timeline,
    // favorites, attachments), mirroring the single-record delete paths.
    await tx.noteTarget.deleteMany({ where: { targetType } });
    await tx.taskTarget.deleteMany({ where: { targetType } });
    await tx.timelineActivity.deleteMany({ where: { targetType } });
    await tx.favorite.deleteMany({ where: { targetType } });
    await tx.attachment.deleteMany({ where: { targetType } });
    // Drop notes/tasks left with no remaining targets.
    await tx.note.deleteMany({ where: { targets: { none: {} } } });
    await tx.task.deleteMany({ where: { targets: { none: {} } } });
    let count = 0;
    if (type === "person") count = (await tx.person.deleteMany({})).count;
    else if (type === "company")
      count = (await tx.company.deleteMany({})).count;
    else count = (await tx.opportunity.deleteMany({})).count;
    return count;
  });
}

// ---- Automations ---------------------------------------------------------

type AutomationRow = {
  id: string;
  name: string;
  enabled: boolean;
  trigger: string;
  triggerStage: string | null;
  action: string;
  taskTitle: string | null;
  taskDueInDays: number | null;
  noteTitle: string | null;
  noteBody: string | null;
  activitySummary: string | null;
  createdAt: Date;
};

function mapAutomation(a: AutomationRow): Automation {
  return {
    id: a.id,
    name: a.name,
    enabled: a.enabled,
    trigger: a.trigger as Automation["trigger"],
    triggerStage: a.triggerStage ? STAGE_FROM_DB[a.triggerStage] : undefined,
    action: a.action as Automation["action"],
    taskTitle: undef(a.taskTitle),
    taskDueInDays: undef(a.taskDueInDays),
    noteTitle: undef(a.noteTitle),
    noteBody: undef(a.noteBody),
    activitySummary: undef(a.activitySummary),
    createdAt: a.createdAt.toISOString(),
  };
}

export async function listAutomations(): Promise<Automation[]> {
  const rows = await prisma.automation.findMany({ orderBy: { createdAt: "asc" } });
  return rows.map(mapAutomation);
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
  const row = await prisma.automation.create({
    data: {
      name: input.name,
      enabled: input.enabled ?? true,
      trigger: input.trigger,
      triggerStage: input.triggerStage ? STAGE_TO_DB[input.triggerStage] : null,
      action: input.action,
      taskTitle: input.taskTitle ?? null,
      taskDueInDays: input.taskDueInDays ?? null,
      noteTitle: input.noteTitle ?? null,
      noteBody: input.noteBody ?? null,
      activitySummary: input.activitySummary ?? null,
    },
  });
  return mapAutomation(row);
}

export async function updateAutomation(
  id: string,
  patch: Partial<Omit<Automation, "id" | "createdAt">>,
): Promise<Automation | undefined> {
  const data: Prisma.AutomationUncheckedUpdateInput = {};
  if (patch.name !== undefined) data.name = patch.name;
  if (patch.enabled !== undefined) data.enabled = patch.enabled;
  if (patch.trigger !== undefined) data.trigger = patch.trigger;
  if ("triggerStage" in patch)
    data.triggerStage = patch.triggerStage ? STAGE_TO_DB[patch.triggerStage] : null;
  if (patch.action !== undefined) data.action = patch.action;
  if ("taskTitle" in patch) data.taskTitle = patch.taskTitle ?? null;
  if ("taskDueInDays" in patch) data.taskDueInDays = patch.taskDueInDays ?? null;
  if ("noteTitle" in patch) data.noteTitle = patch.noteTitle ?? null;
  if ("noteBody" in patch) data.noteBody = patch.noteBody ?? null;
  if ("activitySummary" in patch)
    data.activitySummary = patch.activitySummary ?? null;
  const row = await prisma.automation.update({ where: { id }, data });
  return mapAutomation(row);
}

export async function deleteAutomation(id: string): Promise<void> {
  await prisma.automation.delete({ where: { id } }).catch(() => undefined);
}

// ---- Calendar events (per-user) ------------------------------------------

type CalendarEventRow = {
  id: string;
  ownerId: string;
  title: string;
  type: string;
  startAt: Date;
  endAt: Date;
  allDay: boolean;
  location: string | null;
  notes: string | null;
  targetType: string | null;
  targetId: string | null;
  createdAt: Date;
};

function mapEvent(e: CalendarEventRow): CalendarEvent {
  return {
    id: e.id,
    ownerId: e.ownerId,
    title: e.title,
    type: APPOINTMENT_FROM_DB[e.type] ?? "meeting",
    startAt: e.startAt.toISOString(),
    endAt: e.endAt.toISOString(),
    allDay: e.allDay,
    location: undef(e.location),
    notes: undef(e.notes),
    targetType: e.targetType ? TARGET_FROM_DB[e.targetType] : undefined,
    targetId: undef(e.targetId),
    createdAt: e.createdAt.toISOString(),
  };
}

export async function listCalendarEvents(
  ownerId: string,
): Promise<CalendarEvent[]> {
  const rows = await prisma.calendarEvent.findMany({
    where: { ownerId },
    orderBy: { startAt: "asc" },
  });
  return rows.map(mapEvent);
}

export async function listCalendarEventsWithLinks(
  ownerId: string,
): Promise<CalendarEventWithLink[]> {
  const events = (
    await prisma.calendarEvent.findMany({
      where: { ownerId },
      orderBy: { startAt: "asc" },
    })
  ).map(mapEvent);

  const idsOf = (t: TargetType) =>
    events
      .filter((e) => e.targetType === t && e.targetId)
      .map((e) => e.targetId as string);
  const [people, companies, opportunities] = await Promise.all([
    prisma.person.findMany({ where: { id: { in: idsOf("person") } } }),
    prisma.company.findMany({ where: { id: { in: idsOf("company") } } }),
    prisma.opportunity.findMany({ where: { id: { in: idsOf("opportunity") } } }),
  ]);

  return events.map((e) => {
    if (!e.targetType || !e.targetId) return e;
    if (e.targetType === "person") {
      const p = people.find((x) => x.id === e.targetId);
      return p
        ? { ...e, recordLabel: `${p.firstName} ${p.lastName}`, recordHref: `/people/${p.id}` }
        : e;
    }
    if (e.targetType === "company") {
      const c = companies.find((x) => x.id === e.targetId);
      return c ? { ...e, recordLabel: c.name, recordHref: `/companies/${c.id}` } : e;
    }
    const o = opportunities.find((x) => x.id === e.targetId);
    return o ? { ...e, recordLabel: o.name, recordHref: `/opportunities/${o.id}` } : e;
  });
}

export async function getEventsForTarget(
  ownerId: string,
  targetType: TargetType,
  targetId: string,
): Promise<CalendarEvent[]> {
  const rows = await prisma.calendarEvent.findMany({
    where: { ownerId, targetType: TARGET_TO_DB[targetType], targetId },
    orderBy: { startAt: "asc" },
  });
  return rows.map(mapEvent);
}

export async function getCalendarEvent(
  id: string,
): Promise<CalendarEvent | undefined> {
  const row = await prisma.calendarEvent.findUnique({ where: { id } });
  return row ? mapEvent(row) : undefined;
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
  const row = await prisma.calendarEvent.create({
    data: {
      ownerId: input.ownerId,
      title: input.title,
      type: APPOINTMENT_TO_DB[input.type],
      startAt: new Date(input.startAt),
      endAt: new Date(input.endAt),
      allDay: input.allDay,
      location: input.location ?? null,
      notes: input.notes ?? null,
      targetType: input.targetType ? TARGET_TO_DB[input.targetType] : null,
      targetId: input.targetId ?? null,
    },
  });
  return mapEvent(row);
}

export async function updateCalendarEvent(
  id: string,
  patch: Partial<Omit<CalendarEvent, "id" | "ownerId" | "createdAt">>,
): Promise<CalendarEvent | undefined> {
  const data: Prisma.CalendarEventUncheckedUpdateInput = {};
  if (patch.title !== undefined) data.title = patch.title;
  if (patch.type !== undefined) data.type = APPOINTMENT_TO_DB[patch.type];
  if (patch.startAt !== undefined) data.startAt = new Date(patch.startAt);
  if (patch.endAt !== undefined) data.endAt = new Date(patch.endAt);
  if (patch.allDay !== undefined) data.allDay = patch.allDay;
  if ("location" in patch) data.location = patch.location ?? null;
  if ("notes" in patch) data.notes = patch.notes ?? null;
  if ("targetType" in patch)
    data.targetType = patch.targetType ? TARGET_TO_DB[patch.targetType] : null;
  if ("targetId" in patch) data.targetId = patch.targetId ?? null;
  const row = await prisma.calendarEvent.update({ where: { id }, data });
  return mapEvent(row);
}

export async function deleteCalendarEvent(id: string): Promise<void> {
  await prisma.calendarEvent.delete({ where: { id } }).catch(() => undefined);
}

// ---- Dashboard config (per-user) -----------------------------------------

export async function getDashboardConfig(
  ownerId: string,
): Promise<DashboardConfig | undefined> {
  const row = await prisma.dashboardConfig.findUnique({ where: { ownerId } });
  if (!row) return undefined;
  return { ownerId: row.ownerId, widgets: row.widgets as unknown as DashboardWidget[] };
}

export async function saveDashboardConfig(
  ownerId: string,
  widgets: DashboardWidget[],
): Promise<DashboardConfig> {
  const json = widgets as unknown as Prisma.InputJsonValue;
  const row = await prisma.dashboardConfig.upsert({
    where: { ownerId },
    update: { widgets: json },
    create: { ownerId, widgets: json },
  });
  return { ownerId: row.ownerId, widgets: row.widgets as unknown as DashboardWidget[] };
}

export async function deleteDashboardConfig(ownerId: string): Promise<void> {
  await prisma.dashboardConfig.deleteMany({ where: { ownerId } });
}

// ---- Recent activity (across all records) --------------------------------

export async function getRecentActivities(
  limit = 8,
): Promise<TimelineActivity[]> {
  const rows = await prisma.timelineActivity.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
  });
  return rows.map(mapActivity);
}

// ---- Companies -----------------------------------------------------------

export async function getCompanies(): Promise<Company[]> {
  const rows = await prisma.company.findMany({ orderBy: { name: "asc" } });
  return rows.map(mapCompany);
}

export async function getCompany(id: string): Promise<Company | undefined> {
  const row = await prisma.company.findUnique({ where: { id } });
  return row ? mapCompany(row) : undefined;
}

export async function updateCompany(
  id: string,
  patch: Partial<Company>,
): Promise<Company | undefined> {
  const data: Prisma.CompanyUncheckedUpdateInput = {};
  if (patch.name !== undefined) data.name = patch.name;
  if ("domainName" in patch) data.domainName = patch.domainName ?? null;
  if ("address" in patch) data.address = patch.address ?? null;
  if ("employees" in patch) data.employees = patch.employees ?? null;
  if ("annualRevenue" in patch) data.annualRevenue = patch.annualRevenue ?? null;
  if ("linkedinUrl" in patch) data.linkedinUrl = patch.linkedinUrl ?? null;
  const row = await prisma.company.update({ where: { id }, data });
  return mapCompany(row);
}

export async function createCompany(
  input: Pick<Company, "name"> & Partial<Company>,
): Promise<Company> {
  const row = await prisma.company.create({
    data: {
      name: input.name,
      domainName: input.domainName ?? null,
      address: input.address ?? null,
      employees: input.employees ?? null,
      annualRevenue: input.annualRevenue ?? null,
      linkedinUrl: input.linkedinUrl ?? null,
    },
  });
  return mapCompany(row);
}

export async function deleteCompany(id: string): Promise<boolean> {
  // Person.company / Opportunity.company use onDelete: SetNull, so those FKs
  // clear automatically. Polymorphic note/task targets and timeline activities
  // have no DB-level FK, so detach them explicitly.
  await detachTargets("COMPANY", id);
  await prisma.company.delete({ where: { id } });
  return true;
}

// ---- People --------------------------------------------------------------

export async function getPeople(): Promise<PersonWithRelations[]> {
  const rows = await prisma.person.findMany({
    orderBy: { lastName: "asc" },
    include: { company: true },
  });
  return rows.map((p) => ({
    ...mapPerson(p),
    company: p.company ? mapCompany(p.company) : undefined,
  }));
}

export async function getPerson(
  id: string,
): Promise<PersonWithRelations | undefined> {
  const p = await prisma.person.findUnique({
    where: { id },
    include: { company: true },
  });
  if (!p) return undefined;
  return { ...mapPerson(p), company: p.company ? mapCompany(p.company) : undefined };
}

export async function getPeopleByCompany(companyId: string): Promise<Person[]> {
  const rows = await prisma.person.findMany({ where: { companyId } });
  return rows.map(mapPerson);
}

export async function updatePerson(
  id: string,
  patch: Partial<Person>,
): Promise<Person | undefined> {
  const data: Prisma.PersonUncheckedUpdateInput = {};
  if (patch.firstName !== undefined) data.firstName = patch.firstName;
  if (patch.lastName !== undefined) data.lastName = patch.lastName;
  if ("email" in patch) data.email = patch.email ?? null;
  if ("phone" in patch) data.phone = patch.phone ?? null;
  if ("jobTitle" in patch) data.jobTitle = patch.jobTitle ?? null;
  if ("city" in patch) data.city = patch.city ?? null;
  if ("linkedinUrl" in patch) data.linkedinUrl = patch.linkedinUrl ?? null;
  if ("companyId" in patch) data.companyId = patch.companyId ?? null;
  const row = await prisma.person.update({ where: { id }, data });
  return mapPerson(row);
}

export async function createPerson(
  input: Pick<Person, "firstName" | "lastName"> & Partial<Person>,
): Promise<Person> {
  const row = await prisma.person.create({
    data: {
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email ?? null,
      phone: input.phone ?? null,
      jobTitle: input.jobTitle ?? null,
      city: input.city ?? null,
      linkedinUrl: input.linkedinUrl ?? null,
      companyId: input.companyId ?? null,
    },
  });
  return mapPerson(row);
}

export async function deletePerson(id: string): Promise<boolean> {
  await detachTargets("PERSON", id);
  await prisma.person.delete({ where: { id } });
  return true;
}

// ---- Opportunities -------------------------------------------------------

const oppInclude = {
  company: true,
  pointOfContact: true,
  owner: true,
} satisfies Prisma.OpportunityInclude;

type OppWithIncludes = OpportunityRow & {
  company: CompanyRow | null;
  pointOfContact: PersonRow | null;
  owner: MemberRow | null;
};

function mapOpportunityWithRelations(
  o: OppWithIncludes,
): OpportunityWithRelations {
  return {
    ...mapOpportunity(o),
    company: o.company ? mapCompany(o.company) : undefined,
    pointOfContact: o.pointOfContact ? mapPerson(o.pointOfContact) : undefined,
    owner: o.owner ? mapMember(o.owner) : undefined,
  };
}

export async function getOpportunities(): Promise<OpportunityWithRelations[]> {
  const rows = await prisma.opportunity.findMany({
    orderBy: { amount: "desc" },
    include: oppInclude,
  });
  return rows.map(mapOpportunityWithRelations);
}

export async function getOpportunity(
  id: string,
): Promise<OpportunityWithRelations | undefined> {
  const o = await prisma.opportunity.findUnique({
    where: { id },
    include: oppInclude,
  });
  return o ? mapOpportunityWithRelations(o) : undefined;
}

export async function getOpportunitiesByCompany(
  companyId: string,
): Promise<OpportunityWithRelations[]> {
  const rows = await prisma.opportunity.findMany({
    where: { companyId },
    include: oppInclude,
  });
  return rows.map(mapOpportunityWithRelations);
}

export async function updateOpportunity(
  id: string,
  patch: Partial<Opportunity>,
): Promise<Opportunity | undefined> {
  const data: Prisma.OpportunityUncheckedUpdateInput = {};
  if (patch.name !== undefined) data.name = patch.name;
  if ("amount" in patch) data.amount = patch.amount ?? null;
  if (patch.stage !== undefined) data.stage = STAGE_TO_DB[patch.stage];
  if ("closeDate" in patch)
    data.closeDate = patch.closeDate ? new Date(patch.closeDate) : null;
  if ("companyId" in patch) data.companyId = patch.companyId ?? null;
  if ("pointOfContactId" in patch)
    data.pointOfContactId = patch.pointOfContactId ?? null;
  if ("ownerId" in patch) data.ownerId = patch.ownerId ?? null;
  const row = await prisma.opportunity.update({ where: { id }, data });
  return mapOpportunity(row);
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
  const row = await prisma.opportunity.create({
    data: {
      name: input.name,
      amount: input.amount ?? null,
      stage: STAGE_TO_DB[input.stage ?? "new"],
      closeDate: input.closeDate ? new Date(input.closeDate) : null,
      companyId: input.companyId ?? null,
      pointOfContactId: input.pointOfContactId ?? null,
      ownerId: input.ownerId ?? null,
    },
  });
  return mapOpportunity(row);
}

export async function deleteOpportunity(id: string): Promise<boolean> {
  await detachTargets("OPPORTUNITY", id);
  await prisma.opportunity.delete({ where: { id } });
  return true;
}

// Remove a deleted record's polymorphic references (note/task targets and
// timeline activities) which have no DB-level foreign key to cascade.
async function detachTargets(
  dbTargetType: (typeof TARGET_TO_DB)[TargetType],
  id: string,
): Promise<void> {
  await prisma.$transaction([
    prisma.noteTarget.deleteMany({
      where: { targetType: dbTargetType, targetId: id },
    }),
    prisma.taskTarget.deleteMany({
      where: { targetType: dbTargetType, targetId: id },
    }),
    prisma.timelineActivity.deleteMany({
      where: { targetType: dbTargetType, targetId: id },
    }),
    prisma.favorite.deleteMany({
      where: { targetType: dbTargetType, targetId: id },
    }),
    prisma.attachment.deleteMany({
      where: { targetType: dbTargetType, targetId: id },
    }),
  ]);
}

// ---- Notes & Tasks (polymorphic targets) --------------------------------

type NoteRow = {
  id: string;
  title: string;
  body: string | null;
  authorId: string | null;
  targets: TargetRow[];
  createdAt: Date;
  updatedAt: Date;
};

function mapNote(n: NoteRow): Note {
  return {
    id: n.id,
    title: n.title,
    body: undef(n.body),
    authorId: undef(n.authorId),
    targets: mapTargets(n.targets),
    createdAt: n.createdAt.toISOString(),
    updatedAt: n.updatedAt.toISOString(),
  };
}

export async function getNotes(): Promise<Note[]> {
  const rows = await prisma.note.findMany({
    orderBy: { createdAt: "desc" },
    include: { targets: true },
  });
  return rows.map(mapNote);
}

export async function getNotesForTarget(
  type: TargetType,
  id: string,
): Promise<Note[]> {
  const rows = await prisma.note.findMany({
    where: { targets: { some: { targetType: TARGET_TO_DB[type], targetId: id } } },
    orderBy: { createdAt: "desc" },
    include: { targets: true },
  });
  return rows.map(mapNote);
}

export async function createNote(input: {
  title: string;
  body?: string;
  authorId?: string;
  targets: RecordTarget[];
}): Promise<Note> {
  const row = await prisma.note.create({
    data: {
      title: input.title,
      body: input.body ?? null,
      authorId: input.authorId ?? null,
      targets: {
        create: input.targets.map((t) => ({
          targetType: TARGET_TO_DB[t.targetType],
          targetId: t.targetId,
        })),
      },
    },
    include: { targets: true },
  });
  return mapNote(row);
}

type TaskRow = {
  id: string;
  title: string;
  body: string | null;
  status: string;
  dueDate: Date | null;
  assigneeId: string | null;
  targets: TargetRow[];
  createdAt: Date;
  updatedAt: Date;
};

function mapTask(t: TaskRow): Task {
  return {
    id: t.id,
    title: t.title,
    body: undef(t.body),
    status: STATUS_FROM_DB[t.status] ?? "todo",
    dueDate: t.dueDate ? t.dueDate.toISOString() : undefined,
    assigneeId: undef(t.assigneeId),
    targets: mapTargets(t.targets),
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
  };
}

export async function getTasks(): Promise<Task[]> {
  const rows = await prisma.task.findMany({
    orderBy: { createdAt: "desc" },
    include: { targets: true },
  });
  return rows.map(mapTask);
}

export async function getTasksForTarget(
  type: TargetType,
  id: string,
): Promise<Task[]> {
  const rows = await prisma.task.findMany({
    where: { targets: { some: { targetType: TARGET_TO_DB[type], targetId: id } } },
    orderBy: { createdAt: "desc" },
    include: { targets: true },
  });
  return rows.map(mapTask);
}

export async function createTask(input: {
  title: string;
  body?: string;
  status?: TaskStatus;
  dueDate?: string;
  assigneeId?: string;
  targets: RecordTarget[];
}): Promise<Task> {
  const row = await prisma.task.create({
    data: {
      title: input.title,
      body: input.body ?? null,
      status: STATUS_TO_DB[input.status ?? "todo"],
      dueDate: input.dueDate ? new Date(input.dueDate) : null,
      assigneeId: input.assigneeId ?? null,
      targets: {
        create: input.targets.map((t) => ({
          targetType: TARGET_TO_DB[t.targetType],
          targetId: t.targetId,
        })),
      },
    },
    include: { targets: true },
  });
  return mapTask(row);
}

export async function setTaskStatus(
  id: string,
  status: TaskStatus,
): Promise<Task | undefined> {
  const row = await prisma.task.update({
    where: { id },
    data: { status: STATUS_TO_DB[status] },
    include: { targets: true },
  });
  return mapTask(row);
}

// ---- Timeline ------------------------------------------------------------

type ActivityRow = {
  id: string;
  type: string;
  summary: string;
  targetType: string;
  targetId: string;
  actorName: string | null;
  createdAt: Date;
};

function mapActivity(a: ActivityRow): TimelineActivity {
  return {
    id: a.id,
    type: ACTIVITY_FROM_DB[a.type] ?? "field_update",
    summary: a.summary,
    targetType: TARGET_FROM_DB[a.targetType] ?? "person",
    targetId: a.targetId,
    actorName: undef(a.actorName),
    createdAt: a.createdAt.toISOString(),
  };
}

export async function getTimelineForTarget(
  type: TargetType,
  id: string,
): Promise<TimelineActivity[]> {
  const rows = await prisma.timelineActivity.findMany({
    where: { targetType: TARGET_TO_DB[type], targetId: id },
    orderBy: { createdAt: "desc" },
  });
  return rows.map(mapActivity);
}

export async function logActivity(input: {
  type: ActivityType;
  summary: string;
  targetType: TargetType;
  targetId: string;
  actorName?: string;
}): Promise<void> {
  await prisma.timelineActivity.create({
    data: {
      type: ACTIVITY_TO_DB[input.type],
      summary: input.summary,
      targetType: TARGET_TO_DB[input.targetType],
      targetId: input.targetId,
      actorName: input.actorName ?? null,
    },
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
  const q = query.trim();
  if (!q) return [];
  const insensitive = { contains: q, mode: "insensitive" as const };

  const [people, companies, opportunities] = await Promise.all([
    prisma.person.findMany({
      where: {
        OR: [
          { firstName: insensitive },
          { lastName: insensitive },
          { email: insensitive },
        ],
      },
      take: limit,
    }),
    prisma.company.findMany({ where: { name: insensitive }, take: limit }),
    prisma.opportunity.findMany({ where: { name: insensitive }, take: limit }),
  ]);

  const results: SearchResult[] = [
    ...people.map((p) => ({
      id: p.id,
      type: "person" as const,
      title: `${p.firstName} ${p.lastName}`,
      subtitle: p.jobTitle ?? undefined,
    })),
    ...companies.map((c) => ({
      id: c.id,
      type: "company" as const,
      title: c.name,
      subtitle: c.domainName ?? undefined,
    })),
    ...opportunities.map((o) => ({
      id: o.id,
      type: "opportunity" as const,
      title: o.name,
    })),
  ];

  return results.slice(0, limit);
}
