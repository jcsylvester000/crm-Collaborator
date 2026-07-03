// Repository facade — the only data module the app imports.
//
// At runtime it picks an implementation based on DATABASE_URL:
//   • set   → Prisma against Neon/Postgres (repositories.prisma.ts)
//   • unset → in-memory seeded store (repositories.memory.ts)
//
// Both modules export identical signatures, so swapping is transparent to
// the rest of the app. The Prisma module (and @prisma/client) is loaded
// lazily and only when DATABASE_URL is present, keeping the default
// in-memory mode dependency-free.

import type * as Repo from "./repositories.memory";

export type { SearchResult } from "./repositories.memory";

type RepoModule = typeof Repo;

const backend: Promise<RepoModule> = process.env.DATABASE_URL
  ? (import("./repositories.prisma") as Promise<RepoModule>)
  : import("./repositories.memory");

// ---- Members -------------------------------------------------------------
export const getMembers: RepoModule["getMembers"] = async (...a) =>
  (await backend).getMembers(...a);
export const getMember: RepoModule["getMember"] = async (...a) =>
  (await backend).getMember(...a);
export const getMemberByEmail: RepoModule["getMemberByEmail"] = async (...a) =>
  (await backend).getMemberByEmail(...a);
export const getCredentialByEmail: RepoModule["getCredentialByEmail"] = async (
  ...a
) => (await backend).getCredentialByEmail(...a);
export const getPasswordHash: RepoModule["getPasswordHash"] = async (...a) =>
  (await backend).getPasswordHash(...a);
export const createMember: RepoModule["createMember"] = async (...a) =>
  (await backend).createMember(...a);
export const updateMember: RepoModule["updateMember"] = async (...a) =>
  (await backend).updateMember(...a);
export const updateMemberPassword: RepoModule["updateMemberPassword"] = async (
  ...a
) => (await backend).updateMemberPassword(...a);
export const countAdmins: RepoModule["countAdmins"] = async (...a) =>
  (await backend).countAdmins(...a);
export const setMemberActive: RepoModule["setMemberActive"] = async (...a) =>
  (await backend).setMemberActive(...a);
export const touchLastActive: RepoModule["touchLastActive"] = async (...a) =>
  (await backend).touchLastActive(...a);
export const deleteMember: RepoModule["deleteMember"] = async (...a) =>
  (await backend).deleteMember(...a);

// ---- Sessions ------------------------------------------------------------
export const createSession: RepoModule["createSession"] = async (...a) =>
  (await backend).createSession(...a);
export const getSessionMember: RepoModule["getSessionMember"] = async (...a) =>
  (await backend).getSessionMember(...a);
export const deleteSession: RepoModule["deleteSession"] = async (...a) =>
  (await backend).deleteSession(...a);

// ---- Invitations ---------------------------------------------------------
export const createInvitation: RepoModule["createInvitation"] = async (...a) =>
  (await backend).createInvitation(...a);
export const listInvitations: RepoModule["listInvitations"] = async (...a) =>
  (await backend).listInvitations(...a);
export const getInvitationByToken: RepoModule["getInvitationByToken"] = async (
  ...a
) => (await backend).getInvitationByToken(...a);
export const deleteInvitation: RepoModule["deleteInvitation"] = async (...a) =>
  (await backend).deleteInvitation(...a);

// ---- Saved views ---------------------------------------------------------
export const listViews: RepoModule["listViews"] = async (...a) =>
  (await backend).listViews(...a);
export const getView: RepoModule["getView"] = async (...a) =>
  (await backend).getView(...a);
export const createView: RepoModule["createView"] = async (...a) =>
  (await backend).createView(...a);
export const updateView: RepoModule["updateView"] = async (...a) =>
  (await backend).updateView(...a);
export const deleteView: RepoModule["deleteView"] = async (...a) =>
  (await backend).deleteView(...a);

// ---- Favorites -----------------------------------------------------------
export const listFavorites: RepoModule["listFavorites"] = async (...a) =>
  (await backend).listFavorites(...a);
export const listFavoritesWithRecords: RepoModule["listFavoritesWithRecords"] =
  async (...a) => (await backend).listFavoritesWithRecords(...a);
export const addFavorite: RepoModule["addFavorite"] = async (...a) =>
  (await backend).addFavorite(...a);
export const removeFavorite: RepoModule["removeFavorite"] = async (...a) =>
  (await backend).removeFavorite(...a);

// ---- Attachments ---------------------------------------------------------
export const listAttachments: RepoModule["listAttachments"] = async (...a) =>
  (await backend).listAttachments(...a);
export const createAttachment: RepoModule["createAttachment"] = async (...a) =>
  (await backend).createAttachment(...a);
export const getAttachmentData: RepoModule["getAttachmentData"] = async (...a) =>
  (await backend).getAttachmentData(...a);
export const deleteAttachment: RepoModule["deleteAttachment"] = async (...a) =>
  (await backend).deleteAttachment(...a);

// ---- Workspace settings --------------------------------------------------
export const getWorkspaceSettings: RepoModule["getWorkspaceSettings"] = async (
  ...a
) => (await backend).getWorkspaceSettings(...a);
export const updateWorkspaceSettings: RepoModule["updateWorkspaceSettings"] =
  async (...a) => (await backend).updateWorkspaceSettings(...a);

// ---- Admin: audit log, stats, bulk ops -----------------------------------
export const logAudit: RepoModule["logAudit"] = async (...a) =>
  (await backend).logAudit(...a);
export const listAuditLogs: RepoModule["listAuditLogs"] = async (...a) =>
  (await backend).listAuditLogs(...a);
export const getAttachmentStats: RepoModule["getAttachmentStats"] = async (
  ...a
) => (await backend).getAttachmentStats(...a);
export const deleteAllAttachments: RepoModule["deleteAllAttachments"] = async (
  ...a
) => (await backend).deleteAllAttachments(...a);
export const deleteAllRecords: RepoModule["deleteAllRecords"] = async (...a) =>
  (await backend).deleteAllRecords(...a);

// ---- Automations ---------------------------------------------------------
export const listAutomations: RepoModule["listAutomations"] = async (...a) =>
  (await backend).listAutomations(...a);
export const createAutomation: RepoModule["createAutomation"] = async (...a) =>
  (await backend).createAutomation(...a);
export const updateAutomation: RepoModule["updateAutomation"] = async (...a) =>
  (await backend).updateAutomation(...a);
export const deleteAutomation: RepoModule["deleteAutomation"] = async (...a) =>
  (await backend).deleteAutomation(...a);

// ---- Calendar events -----------------------------------------------------
export const listCalendarEvents: RepoModule["listCalendarEvents"] = async (
  ...a
) => (await backend).listCalendarEvents(...a);
export const listCalendarEventsWithLinks: RepoModule["listCalendarEventsWithLinks"] =
  async (...a) => (await backend).listCalendarEventsWithLinks(...a);
export const getEventsForTarget: RepoModule["getEventsForTarget"] = async (
  ...a
) => (await backend).getEventsForTarget(...a);
export const getCalendarEvent: RepoModule["getCalendarEvent"] = async (...a) =>
  (await backend).getCalendarEvent(...a);
export const createCalendarEvent: RepoModule["createCalendarEvent"] = async (
  ...a
) => (await backend).createCalendarEvent(...a);
export const updateCalendarEvent: RepoModule["updateCalendarEvent"] = async (
  ...a
) => (await backend).updateCalendarEvent(...a);
export const deleteCalendarEvent: RepoModule["deleteCalendarEvent"] = async (
  ...a
) => (await backend).deleteCalendarEvent(...a);

// ---- Dashboard config ----------------------------------------------------
export const getDashboardConfig: RepoModule["getDashboardConfig"] = async (
  ...a
) => (await backend).getDashboardConfig(...a);
export const saveDashboardConfig: RepoModule["saveDashboardConfig"] = async (
  ...a
) => (await backend).saveDashboardConfig(...a);
export const deleteDashboardConfig: RepoModule["deleteDashboardConfig"] = async (
  ...a
) => (await backend).deleteDashboardConfig(...a);
export const getRecentActivities: RepoModule["getRecentActivities"] = async (
  ...a
) => (await backend).getRecentActivities(...a);

// ---- Companies -----------------------------------------------------------
export const getCompanies: RepoModule["getCompanies"] = async (...a) =>
  (await backend).getCompanies(...a);
export const getCompany: RepoModule["getCompany"] = async (...a) =>
  (await backend).getCompany(...a);
export const updateCompany: RepoModule["updateCompany"] = async (...a) =>
  (await backend).updateCompany(...a);
export const createCompany: RepoModule["createCompany"] = async (...a) =>
  (await backend).createCompany(...a);
export const deleteCompany: RepoModule["deleteCompany"] = async (...a) =>
  (await backend).deleteCompany(...a);

// ---- People --------------------------------------------------------------
export const getPeople: RepoModule["getPeople"] = async (...a) =>
  (await backend).getPeople(...a);
export const getPerson: RepoModule["getPerson"] = async (...a) =>
  (await backend).getPerson(...a);
export const getPeopleByCompany: RepoModule["getPeopleByCompany"] = async (...a) =>
  (await backend).getPeopleByCompany(...a);
export const updatePerson: RepoModule["updatePerson"] = async (...a) =>
  (await backend).updatePerson(...a);
export const createPerson: RepoModule["createPerson"] = async (...a) =>
  (await backend).createPerson(...a);
export const deletePerson: RepoModule["deletePerson"] = async (...a) =>
  (await backend).deletePerson(...a);

// ---- Opportunities -------------------------------------------------------
export const getOpportunities: RepoModule["getOpportunities"] = async (...a) =>
  (await backend).getOpportunities(...a);
export const getOpportunity: RepoModule["getOpportunity"] = async (...a) =>
  (await backend).getOpportunity(...a);
export const getOpportunitiesByCompany: RepoModule["getOpportunitiesByCompany"] =
  async (...a) => (await backend).getOpportunitiesByCompany(...a);
export const updateOpportunity: RepoModule["updateOpportunity"] = async (...a) =>
  (await backend).updateOpportunity(...a);
export const setOpportunityStage: RepoModule["setOpportunityStage"] = async (...a) =>
  (await backend).setOpportunityStage(...a);
export const createOpportunity: RepoModule["createOpportunity"] = async (...a) =>
  (await backend).createOpportunity(...a);
export const deleteOpportunity: RepoModule["deleteOpportunity"] = async (...a) =>
  (await backend).deleteOpportunity(...a);

// ---- Notes & Tasks -------------------------------------------------------
export const getNotes: RepoModule["getNotes"] = async (...a) =>
  (await backend).getNotes(...a);
export const getNotesForTarget: RepoModule["getNotesForTarget"] = async (...a) =>
  (await backend).getNotesForTarget(...a);
export const createNote: RepoModule["createNote"] = async (...a) =>
  (await backend).createNote(...a);
export const getTasks: RepoModule["getTasks"] = async (...a) =>
  (await backend).getTasks(...a);
export const getTasksForTarget: RepoModule["getTasksForTarget"] = async (...a) =>
  (await backend).getTasksForTarget(...a);
export const createTask: RepoModule["createTask"] = async (...a) =>
  (await backend).createTask(...a);
export const setTaskStatus: RepoModule["setTaskStatus"] = async (...a) =>
  (await backend).setTaskStatus(...a);

// ---- Timeline ------------------------------------------------------------
export const getTimelineForTarget: RepoModule["getTimelineForTarget"] = async (...a) =>
  (await backend).getTimelineForTarget(...a);
export const logActivity: RepoModule["logActivity"] = async (...a) =>
  (await backend).logActivity(...a);

// ---- Search --------------------------------------------------------------
export const searchRecords: RepoModule["searchRecords"] = async (...a) =>
  (await backend).searchRecords(...a);
