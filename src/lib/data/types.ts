// Domain types for Collaborator's standard CRM objects.
// These mirror prisma/schema.prisma so swapping the in-memory store for
// Prisma/Neon later is a clean, type-compatible change.

export type TargetType = "person" | "company" | "opportunity";

export const OPPORTUNITY_STAGES = [
  "new",
  "screening",
  "meeting",
  "proposal",
  "customer",
  "lost",
] as const;
export type OpportunityStage = (typeof OPPORTUNITY_STAGES)[number];

export const STAGE_LABELS: Record<OpportunityStage, string> = {
  new: "New",
  screening: "Screening",
  meeting: "Meeting",
  proposal: "Proposal",
  customer: "Customer",
  lost: "Lost",
};

export const TASK_STATUSES = ["todo", "in_progress", "done"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "To do",
  in_progress: "In progress",
  done: "Done",
};

export type ActivityType =
  | "note"
  | "task"
  | "field_update"
  | "record_created";

// ---- Roles & permissions -------------------------------------------------

export const ROLES = ["admin", "member", "viewer"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Admin",
  member: "Member",
  viewer: "Viewer",
};

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  admin: "Full access, including team and workspace settings",
  member: "Can create, edit, and delete records",
  viewer: "Read-only access",
};

// Capability checks — pure and client-safe so both server actions and UI can
// gate on them without importing server-only auth code.
export function canWrite(role: Role): boolean {
  return role === "admin" || role === "member";
}

export function canManageTeam(role: Role): boolean {
  return role === "admin";
}

export type WorkspaceMember = {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  role: Role;
  // Deactivated members keep their data but cannot sign in and are blocked
  // on every authenticated request (see getSessionMember).
  active: boolean;
  // ISO timestamp of the member's most recent sign-in (approximate
  // "last active"). Undefined until they first log in.
  lastActiveAt?: string;
};

// Internal credential record — never returned to client components. Pairs a
// member with their password hash (see src/lib/password.ts).
export type MemberCredential = {
  memberId: string;
  passwordHash: string;
};

export type Session = {
  token: string;
  memberId: string;
  expiresAt: string;
  createdAt: string;
};

export type Invitation = {
  id: string;
  email: string;
  role: Role;
  token: string;
  invitedByName?: string;
  createdAt: string;
  expiresAt: string;
};

// CSV import row shapes (used by the importer UI and the import server actions).
// Kept here rather than in actions.ts so a "use server" module only exports
// async functions.
export type PersonImportRow = {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  jobTitle?: string;
  city?: string;
  company?: string;
};

export type CompanyImportRow = {
  name?: string;
  domainName?: string;
  address?: string;
  employees?: string;
  annualRevenue?: string;
};

export type Company = {
  id: string;
  name: string;
  domainName?: string;
  address?: string;
  employees?: number;
  annualRevenue?: number;
  linkedinUrl?: string;
  createdAt: string;
  updatedAt: string;
};

export type Person = {
  id: string;
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  jobTitle?: string;
  city?: string;
  linkedinUrl?: string;
  companyId?: string;
  createdAt: string;
  updatedAt: string;
};

export type Opportunity = {
  id: string;
  name: string;
  amount?: number;
  stage: OpportunityStage;
  closeDate?: string;
  companyId?: string;
  pointOfContactId?: string;
  ownerId?: string;
  createdAt: string;
  updatedAt: string;
};

export type RecordTarget = {
  targetType: TargetType;
  targetId: string;
};

export type Note = {
  id: string;
  title: string;
  body?: string;
  authorId?: string;
  targets: RecordTarget[];
  createdAt: string;
  updatedAt: string;
};

export type Task = {
  id: string;
  title: string;
  body?: string;
  status: TaskStatus;
  dueDate?: string;
  assigneeId?: string;
  targets: RecordTarget[];
  createdAt: string;
  updatedAt: string;
};

export type TimelineActivity = {
  id: string;
  type: ActivityType;
  summary: string;
  targetType: TargetType;
  targetId: string;
  actorName?: string;
  createdAt: string;
};

// ---- Views (saved sort/filter/group/column configs) ----------------------

export type SortDir = "asc" | "desc";
export type ViewSort = { field: string; dir: SortDir };
export type ViewFilter = { field: string; value: string };

export type ViewConfig = {
  sort?: ViewSort;
  filters: ViewFilter[];
  groupBy?: string;
  hiddenColumns: string[];
};

export function emptyViewConfig(): ViewConfig {
  return { filters: [], hiddenColumns: [] };
}

export type SavedView = {
  id: string;
  objectType: TargetType;
  ownerId: string;
  name: string;
  config: ViewConfig;
  createdAt: string;
};

// ---- Favorites -----------------------------------------------------------

export type Favorite = {
  id: string;
  ownerId: string;
  targetType: TargetType;
  targetId: string;
  createdAt: string;
};

// A favorite joined with a display label + href for lists (sidebar, /favorites).
export type FavoriteWithRecord = Favorite & {
  label: string;
  href: string;
};

// ---- Attachments ---------------------------------------------------------

export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024; // 5 MB

// Metadata only — the binary payload is fetched separately (see
// getAttachmentData) so lists stay light and bytes never hit client bundles.
export type Attachment = {
  id: string;
  fileName: string;
  mimeType: string;
  size: number;
  targetType: TargetType;
  targetId: string;
  uploaderName?: string;
  createdAt: string;
};

export type AttachmentData = {
  fileName: string;
  mimeType: string;
  // Base64-encoded binary payload (transport-friendly across both backends).
  dataBase64: string;
};

// ---- Workspace settings (single row) -------------------------------------

// Hard ceiling for the per-workspace attachment cap. The configurable cap
// (attachmentCapMb) can be tightened below this but never above it, since the
// serverless function body limit (~4.5 MB effective) bounds uploads.
export const ATTACHMENT_CAP_MB_MAX = 5;
export const DEFAULT_ATTACHMENT_CAP_MB = 5;

export type WorkspaceSettings = {
  name: string;
  // Max attachment size in MB an uploader may add. Admin-configurable in the
  // /admin data settings; enforced on upload.
  attachmentCapMb: number;
};

// ---- Admin: audit log ----------------------------------------------------

// Workspace-wide record of security/admin-relevant events, shown in the admin
// audit feed. Distinct from TimelineActivity (which is per-record).
export const AUDIT_ACTIONS = [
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
  "automation_created",
  "automation_updated",
  "automation_deleted",
  "login",
] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export const AUDIT_ACTION_LABELS: Record<AuditAction, string> = {
  member_invited: "Member invited",
  member_role_changed: "Role changed",
  member_deactivated: "Member deactivated",
  member_reactivated: "Member reactivated",
  member_removed: "Member removed",
  invitation_revoked: "Invitation revoked",
  invitation_resent: "Invitation resent",
  settings_updated: "Settings updated",
  records_bulk_deleted: "Records bulk-deleted",
  attachments_cleared: "Attachments cleared",
  automation_created: "Automation created",
  automation_updated: "Automation updated",
  automation_deleted: "Automation deleted",
  login: "Signed in",
};

export type AuditLogEntry = {
  id: string;
  action: AuditAction;
  summary: string;
  actorId?: string;
  actorName?: string;
  createdAt: string;
};

// ---- Admin: aggregate stats ----------------------------------------------

export type AttachmentStats = { count: number; totalBytes: number };

// ---- Automations (When → Then rules, workspace-level, admin-managed) ------
//
// Deliberately simple: a fixed menu of triggers and actions, no custom code,
// no branching, no queues. Rules run synchronously inside the server action
// that fires the trigger. The action set is chosen to be loop-free (creating a
// task/note/activity never re-fires a create/stage/complete trigger).

export const AUTOMATION_TRIGGERS = [
  "opportunity_created",
  "opportunity_stage_changed",
  "person_created",
  "company_created",
  "task_completed",
] as const;
export type AutomationTrigger = (typeof AUTOMATION_TRIGGERS)[number];

export const AUTOMATION_TRIGGER_LABELS: Record<AutomationTrigger, string> = {
  opportunity_created: "An opportunity is created",
  opportunity_stage_changed: "An opportunity moves to a stage",
  person_created: "A person is created",
  company_created: "A company is created",
  task_completed: "A task is completed",
};

export const AUTOMATION_ACTIONS = [
  "create_task",
  "add_note",
  "log_activity",
] as const;
export type AutomationActionType = (typeof AUTOMATION_ACTIONS)[number];

export const AUTOMATION_ACTION_LABELS: Record<AutomationActionType, string> = {
  create_task: "Create a follow-up task",
  add_note: "Add a note",
  log_activity: "Log a timeline note",
};

export type Automation = {
  id: string;
  name: string;
  enabled: boolean;
  trigger: AutomationTrigger;
  // Only meaningful when trigger is opportunity_stage_changed. Undefined = any
  // stage change fires the rule.
  triggerStage?: OpportunityStage;
  action: AutomationActionType;
  // Action parameters — which apply depends on `action`.
  taskTitle?: string;
  taskDueInDays?: number;
  noteTitle?: string;
  noteBody?: string;
  activitySummary?: string;
  createdAt: string;
};

// ---- Calendar / appointments (per-user) ----------------------------------

export const APPOINTMENT_TYPES = [
  "meeting",
  "call",
  "demo",
  "follow_up",
  "deadline",
  "personal",
  "other",
] as const;
export type AppointmentType = (typeof APPOINTMENT_TYPES)[number];

export const APPOINTMENT_TYPE_LABELS: Record<AppointmentType, string> = {
  meeting: "Meeting",
  call: "Call",
  demo: "Demo",
  follow_up: "Follow-up",
  deadline: "Deadline",
  personal: "Personal",
  other: "Other",
};

// A tailwind color token per type, used for chips/dots on the calendar.
export const APPOINTMENT_TYPE_COLORS: Record<AppointmentType, string> = {
  meeting: "#6366f1",
  call: "#0ea5e9",
  demo: "#8b5cf6",
  follow_up: "#f59e0b",
  deadline: "#ef4444",
  personal: "#10b981",
  other: "#64748b",
};

export type CalendarEvent = {
  id: string;
  ownerId: string;
  title: string;
  type: AppointmentType;
  // ISO datetimes. For all-day events the time portion is ignored.
  startAt: string;
  endAt: string;
  allDay: boolean;
  location?: string;
  notes?: string;
  // Optional link to a record (polymorphic).
  targetType?: TargetType;
  targetId?: string;
  createdAt: string;
};

// Event joined with its linked record's display label + href (for lists).
export type CalendarEventWithLink = CalendarEvent & {
  recordLabel?: string;
  recordHref?: string;
};

// ---- Configurable dashboard (per-user) -----------------------------------

export const DASHBOARD_WIDGETS = [
  "open_pipeline",
  "won_value",
  "win_rate",
  "open_deals",
  "people_count",
  "companies_count",
  "open_tasks_count",
  "pipeline_by_stage",
  "deal_outcomes",
  "top_opportunities",
  "my_tasks",
  "upcoming_appointments",
  "recent_activity",
] as const;
export type WidgetType = (typeof DASHBOARD_WIDGETS)[number];

export type WidgetWidth = "third" | "half" | "full";

export type DashboardWidget = { type: WidgetType; width: WidgetWidth };

export type DashboardConfig = {
  ownerId: string;
  widgets: DashboardWidget[];
};

export const WIDGET_LABELS: Record<WidgetType, string> = {
  open_pipeline: "Open pipeline ($)",
  won_value: "Won value ($)",
  win_rate: "Win rate (%)",
  open_deals: "Open deals (#)",
  people_count: "People (#)",
  companies_count: "Companies (#)",
  open_tasks_count: "Open tasks (#)",
  pipeline_by_stage: "Pipeline by stage",
  deal_outcomes: "Deal outcomes",
  top_opportunities: "Top open opportunities",
  my_tasks: "My open tasks",
  upcoming_appointments: "Upcoming appointments",
  recent_activity: "Recent activity",
};

// Which widgets are "stat cards" (small) vs. content panels — used for default
// widths and grouping in the widget palette.
export const STAT_WIDGETS: WidgetType[] = [
  "open_pipeline",
  "won_value",
  "win_rate",
  "open_deals",
  "people_count",
  "companies_count",
  "open_tasks_count",
];

export const DEFAULT_DASHBOARD: DashboardWidget[] = [
  { type: "open_pipeline", width: "third" },
  { type: "win_rate", width: "third" },
  { type: "open_deals", width: "third" },
  { type: "pipeline_by_stage", width: "half" },
  { type: "deal_outcomes", width: "half" },
  { type: "top_opportunities", width: "half" },
  { type: "my_tasks", width: "half" },
  { type: "upcoming_appointments", width: "half" },
];

// View-model helpers — records joined with their relations for display.
export type PersonWithRelations = Person & { company?: Company };
export type OpportunityWithRelations = Opportunity & {
  company?: Company;
  pointOfContact?: Person;
  owner?: WorkspaceMember;
};
