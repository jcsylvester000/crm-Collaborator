import {
  seedActivities,
  seedCompanies,
  seedCredentials,
  seedMembers,
  seedNotes,
  seedOpportunities,
  seedPeople,
  seedTasks,
} from "./seed";
import type {
  Attachment,
  AuditLogEntry,
  Automation,
  CalendarEvent,
  Company,
  DashboardConfig,
  Favorite,
  Invitation,
  MemberCredential,
  Note,
  Opportunity,
  Person,
  SavedView,
  Session,
  Task,
  TimelineActivity,
  WorkspaceMember,
  WorkspaceSettings,
} from "./types";
import { DEFAULT_ATTACHMENT_CAP_MB } from "./types";

// Attachments hold their binary payload inline as base64 in the in-memory
// store (Postgres uses a bytea column). Metadata is exposed via the Attachment
// type; the payload is only read when serving the file.
export type StoredAttachment = Attachment & { dataBase64: string };

// In-memory data store for the Phase 1 MVP.
//
// Mutations persist in the server process memory for the lifetime of the
// running instance (resets on restart). This is intentional: it lets the
// full app — lists, detail pages, inline edit, kanban drag, notes/tasks —
// work end to end with zero database setup. When Neon is connected, this
// module is replaced by Prisma-backed repositories against an identical
// schema (see prisma/schema.prisma). The repository layer (repositories.ts)
// is the only thing the app imports, so the swap is isolated.

type Store = {
  members: WorkspaceMember[];
  credentials: MemberCredential[];
  sessions: Session[];
  invitations: Invitation[];
  views: SavedView[];
  favorites: Favorite[];
  attachments: StoredAttachment[];
  calendarEvents: CalendarEvent[];
  dashboards: DashboardConfig[];
  auditLogs: AuditLogEntry[];
  automations: Automation[];
  settings: WorkspaceSettings;
  companies: Company[];
  people: Person[];
  opportunities: Opportunity[];
  notes: Note[];
  tasks: Task[];
  activities: TimelineActivity[];
};

// Persist across hot-reloads in dev by hanging the store off globalThis.
const globalForStore = globalThis as unknown as { __collaboratorStore?: Store };

function createStore(): Store {
  return {
    members: structuredClone(seedMembers),
    credentials: structuredClone(seedCredentials),
    sessions: [],
    invitations: [],
    views: [],
    favorites: [],
    attachments: [],
    calendarEvents: [],
    dashboards: [],
    auditLogs: [],
    automations: [],
    settings: { name: "Collaborator", attachmentCapMb: DEFAULT_ATTACHMENT_CAP_MB },
    companies: structuredClone(seedCompanies),
    people: structuredClone(seedPeople),
    opportunities: structuredClone(seedOpportunities),
    notes: structuredClone(seedNotes),
    tasks: structuredClone(seedTasks),
    activities: structuredClone(seedActivities),
  };
}

export const store: Store =
  globalForStore.__collaboratorStore ?? createStore();

if (process.env.NODE_ENV !== "production") {
  globalForStore.__collaboratorStore = store;
}

export function newId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}
