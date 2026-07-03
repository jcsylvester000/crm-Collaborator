# Collaborator — Conversion Brief

**Source:** `2 - Code Intake/twenty-main` (Twenty, the open-source CRM)
**Target stack:** Next.js (App Router) · React · TypeScript · modern CSS library
**Backend (later):** PostgreSQL on Neon.tech · deploy to GitHub → Netlify
**Phase:** Understanding only — no refactoring yet. Prepared by the Conversion Specialist for the Senior Engineer.

---

## 1. What the source application is

Twenty is a full open-source CRM. It is not a simple contacts app — it is a **metadata-driven, multi-tenant platform** where the data model itself is configurable. Users (workspaces) define objects, fields, and views, and the entire UI is generated dynamically from that metadata. Think "Airtable-meets-Salesforce, open source."

The original is a large **Nx monorepo** (~20 packages). Only two packages are the actual product:

- **`twenty-front`** — React 18 + TypeScript SPA. State via **Jotai**, styling via **Linaria** (zero-runtime CSS-in-JS), data via **Apollo Client / GraphQL**, built with **Vite**.
- **`twenty-server`** — **NestJS** API. **GraphQL** (code-first), **TypeORM** on **PostgreSQL**, **Redis** for cache/sessions, **BullMQ** for background jobs, optional ClickHouse for analytics.

Everything else (marketing website, docs, Zapier app, SDK, CLI, email templates, e2e tests) is supporting infrastructure and is **out of scope** for the rebuild.

This matters for conversion: Twenty's real complexity is the **dynamic metadata engine** (objects/fields defined at runtime, multi-tenant Postgres schemas, dynamically generated GraphQL). Faithfully reproducing that is a multi-month platform build. The conceptual recommendation below is to **carry over the CRM that users experience**, not the runtime-configurable platform underneath it — unless you explicitly want the platform.

---

## 2. Core concepts to carry over (the "what")

These are the ideas worth keeping. The original's *implementation* of them (Jotai atoms, Linaria, code-first GraphQL, TypeORM workspace entities) gets reinvented in the target stack, not copied.

**Records & objects.** The CRM revolves around standard objects, each a table of records with typed fields, relationships, and activity history.

**Rich field types.** Fields are not just text. The source supports full-name, emails, phones, links, currency, dates, select/multi-select, ratings, addresses, relations, and more. Each renders and edits differently.

**Multiple views per object.** Every object can be viewed as a **Table** (spreadsheet-like, sortable/filterable/groupable) or a **Kanban board** (grouped by a select field — e.g. Opportunities by stage). Views store filters, sorts, visible fields, and grouping.

**Record detail pages.** Clicking a record opens a detail page: editable fields on one side, a **timeline/activity feed** (notes, tasks, emails, calendar events, attachments) on the other.

**Relationships.** People belong to Companies; Opportunities link to People and Companies; Notes/Tasks attach to any record via "targets."

**Activity layer.** Notes, Tasks, Attachments, and Timeline activities can be associated with any record.

**Command menu.** A keyboard-driven (⌘K) search/navigation/action palette is central to the UX.

**Auth & workspaces.** Email/password + SSO, multi-user workspaces with invitations, roles/permissions, onboarding flow.

---

## 3. Standard data model (from `twenty-server` workspace entities)

The standard CRM objects, with their relationships. This is the schema the Database Engineer will redesign for Neon Postgres.

| Object | Purpose | Key relationships |
|---|---|---|
| **Person** | A contact/individual | belongs to Company; has emails, phones, job title, name |
| **Company** | An organization | has many People; has Opportunities; domain, address, employees |
| **Opportunity** | A deal in a pipeline | linked to Company + Person (point of contact); has **stage**, amount, close date |
| **Note** | Free-form note | attached to records via **Note Target** |
| **Task** | A to-do | attached to records via **Task Target**; status, due date, assignee |
| **Attachment** | Uploaded file | attached to any record |
| **Timeline Activity** | Audit/activity event | attached to records, drives the activity feed |
| **Workspace Member** | A user within a workspace | owns/assigns records |
| **Dashboard** | Saved analytics view | charts over records |
| **Favorite / View / View Filter / View Sort** | UI personalization | per-user, per-object |

**Communication & automation objects** (heavier — likely later phases): Message / Message Thread / Message Channel (email sync), Calendar Event / Calendar Channel (calendar sync), Blocklist, Connected Account, Workflow / Workflow Version / Workflow Run (automation engine), Message Campaign, Call Recording.

The junction pattern ("Note Target", "Task Target") is how the source lets one note/task attach to many record types polymorphically — worth keeping conceptually, implementable cleanly with join tables in Postgres.

---

## 4. Feature inventory (from `twenty-front` modules)

Grouped roughly by how essential each is to a working CRM.

**Foundation / always needed**

- `auth`, `onboarding`, `users`, `workspace`, `workspace-member`, `workspace-invitation` — sign-in/up, SSO, workspace setup, team invites, roles.
- `object-record`, `object-metadata`, `metadata-store` — the record engine: list, detail, inline edit, create/delete.
- `views` — Table + Kanban views with filters, sorts, grouping, visible-field config.
- `navigation`, `layout`, `command-menu`, `side-panel`, `keyboard-shortcut-menu` — app shell, ⌘K palette, navigation, shortcuts.
- `companies`, `people` — the two flagship standard objects with custom UIs.

**Core CRM**

- `activities` — notes, tasks, timeline feed on records.
- `file`, `file-upload` — attachments.
- `settings` — workspace, profile, objects/fields admin, members, integrations.
- `search` — global record search.
- `spreadsheet-import` — CSV import of records.

**Advanced / later phases**

- `workflow` — visual automation builder (triggers → actions). Large subsystem.
- `dashboards`, `analytics`, `page-layout` — charts and configurable dashboards.
- `accounts`, `messaging`-adjacent — email & calendar sync (IMAP/SMTP, Google, Microsoft).
- `ai`, `command-menu` AI — assistant features.
- `marketplace`, `applications`, `client-sdk` — the app/extension platform.
- `geo-map`, `domain-manager`, `billing`, `captcha`, `sso` infrastructure.

---

## 5. Route / screen map (target Next.js App Router)

A proposed structure for the rebuild (concept, not final):

```
/login, /signup, /onboarding              auth & first-run
/                                          home / default dashboard
/objects/[objectName]                      record list (Table or Kanban view)
/objects/[objectName]/[recordId]           record detail + activity timeline
/people, /companies, /opportunities        flagship object shortcuts (alias the above)
/tasks, /notes                             activity-centric lists
/search                                    global search results
/settings/...                              profile, members, objects/fields, integrations
```

The command menu (⌘K) overlays every route. The app shell (left nav + top bar + optional right side-panel for record detail) wraps all authenticated routes.

---

## 6. External integrations & infrastructure

- **Database:** PostgreSQL → target **Neon.tech**. Original uses multi-tenant schemas + TypeORM; rebuild can use a single well-designed schema (Prisma/Drizzle) unless multi-tenancy is required.
- **Auth:** email/password, Google/Microsoft SSO, magic links. Rebuild candidates: Auth.js (NextAuth), Clerk, or Supabase Auth.
- **File storage:** local/S3 in original → choose an object store (S3/R2) for Netlify deploys.
- **Background jobs:** BullMQ + Redis (email/calendar sync, workflows). On a Netlify/serverless target these become scheduled functions or a separate worker — a known architecture decision for later.
- **Email/calendar sync:** IMAP/SMTP, Google, Microsoft APIs (advanced phase).
- **Realtime:** original uses SSE for live DB events; rebuild can defer or use websockets/polling.

---

## 7. Conversion traps (flag before building)

1. **Don't port the metadata engine by reflex.** The runtime object/field designer + dynamically generated GraphQL + per-workspace Postgres schemas is the single biggest source of complexity. Decide deliberately whether Collaborator needs user-configurable objects, or fixed standard objects with normal typed tables. This choice drives the entire architecture.
2. **GraphQL is not a requirement.** The original is code-first GraphQL. Next.js favors typed Route Handlers / Server Actions + Prisma or Drizzle. Recommend rebuilding the data layer the Next.js-native way rather than recreating Apollo + GraphQL.
3. **Jotai + Linaria are stack-specific.** Replace with the target's idioms: React Server Components + minimal client state (Zustand/Jotai optional) and a modern CSS library (Tailwind, or CSS-in-JS like vanilla-extract). Do not try to mirror the original's atom graph.
4. **Monorepo overhead.** The Nx workspace, SDK, CLI, and 18 supporting packages are not part of the app — ignore them entirely.
5. **Serverless vs. long-running worker.** Email/calendar sync and workflows assume a persistent worker + Redis. Netlify is serverless; this needs an explicit plan (scheduled functions, external worker, or defer these features).
6. **Scale of a 1:1 port.** Twenty is years of work by a full team. A literal full-feature rebuild is not a single project. The realistic path is a phased MVP — see the scope question below.

---

## 8. Recommended target structure (concept)

```
collaborator/
  app/                     Next.js App Router (routes above)
    (auth)/                login, signup, onboarding
    (app)/                 authenticated shell + object/record routes
    api/                   route handlers (or Server Actions)
  components/              UI: tables, kanban, fields, command menu, side panel
  lib/                     db client, auth, validation, data access
  db/ (or prisma/)         schema + migrations (Neon Postgres)
  styles/                  theme tokens, modern CSS library config
```

Modern CSS library choice is open — Tailwind CSS (+ shadcn/ui or Radix primitives) is the most common Next.js pairing and gives accessible components fast. Final choice to be confirmed.

---

## 9. Suggested phasing

- **Phase 1 (MVP):** Auth + single workspace; People, Companies, Opportunities; Table + Kanban views; record detail with inline edit; Notes & Tasks on records; ⌘K command menu; the app shell. Postgres on Neon.
- **Phase 2:** Attachments/files, global search, CSV import, settings & team members/roles, dashboards.
- **Phase 3:** Email/calendar sync, workflow automation, AI features, marketplace/apps.

---

## 10. Handoff status

This brief is the Conversion Specialist's pass. **Next agents** (after scope is confirmed): Senior Engineer & Developer (rebuild plan in Next.js) → Database Engineer (Neon Postgres schema) → UI/UX Specialist → QnA → User Journey → Security Auditor → Deployment & Integration (GitHub → Netlify + Neon).

**Open decision blocking the build:** the scope and the metadata-engine question in section 7.1. Confirm before the Senior Engineer starts.

---

## 11. Locked decisions (confirmed by user, 2026-06-25)

- **Scope:** Phase 1 MVP — Auth + single workspace; People, Companies, Opportunities; Table + Kanban views; record detail with inline edit; Notes & Tasks on records; ⌘K command menu; app shell.
- **Data model:** Fixed standard CRM objects as normal typed Postgres tables (no runtime metadata/object designer). Simpler, faster, Next.js-native.
- **CSS / UI:** Tailwind CSS + shadcn/ui (Radix primitives) for accessible, modern components.
- **Backend/deploy (later):** PostgreSQL on Neon.tech; GitHub → Netlify.

These resolve the trap in section 7.1: we are rebuilding the CRM users experience, **not** the configurable metadata platform.

