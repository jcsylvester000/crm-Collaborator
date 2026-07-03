# Collaborator — CRM (Phase 1 MVP)

A clean, modern CRM rebuilt from the open-source **Twenty** application. This is
a ground-up conversion (concepts carried over, no original code copied) into a
current Next.js stack.

## Stack

- **Next.js 15** (App Router, React Server Components, Server Actions)
- **React 19** + **TypeScript** (strict)
- **Tailwind CSS** + **shadcn/ui**-style components (Radix primitives, `cmdk`, `lucide-react`)
- **Data layer:** auto-switching — in-memory seeded store by default, **Prisma + Postgres (Neon.tech)** when `DATABASE_URL` is set
- **Deploy:** GitHub → **Netlify** (`@netlify/plugin-nextjs`)

## What's included (Phase 1 scope)

- Email/password auth (lightweight, single workspace) with route protection
- **People**, **Companies**, **Opportunities** — list + detail pages
- **Table** and **Kanban** views for the opportunity pipeline (drag a card between stages)
- Record detail pages with **inline field editing** and an **activity timeline**
- **Notes** and **Tasks** attached to any record (polymorphic targets)
- Global **⌘K command menu** — search records, navigate, quick actions
- App shell (sidebar + top bar), Home dashboard, Settings

## What's new (Phase 2 enhancements)

- **Create & delete records** — "New" dialogs on the People, Companies, and
  Opportunities list pages (with company/contact pickers and stage selection),
  and a confirm-guarded **Delete** on every record detail page. Deletes detach
  related notes/tasks/activities and null out foreign keys so no dangling
  references remain (matches the Postgres `onDelete: SetNull` behavior).
- **Global search page** (`/search`) — full results across People, Companies,
  and Opportunities, grouped by type. Reachable from the sidebar, and from the
  ⌘K menu via "Search everywhere for …".
- **CSV import** (`/import`) — upload or paste a CSV to bulk-add People or
  Companies. Columns are auto-mapped (adjustable), rows are previewed before
  import, and a People CSV can reference companies by name (existing ones are
  linked, new ones are created automatically).
- **Dashboard with pipeline charts** — the Home page now shows a pipeline
  value-by-stage bar chart, a Won/Lost/Open deal-outcomes donut, win-rate and
  open-pipeline stats, and a top-open-opportunities list. Charts are pure
  server-rendered SVG/CSS — no charting dependency added.

## What's new (Phase 2b — accounts, team & roles)

- **Real auth** — email/password **sign up** (`/signup`) and **sign in**, with
  passwords hashed via Node's built-in **scrypt** (no external dependency) and
  **database-backed sessions** (an opaque token in an httpOnly cookie, validated
  and expired server-side). Users can **change their password** from Settings.
  The first-ever account bootstraps the workspace **admin**; later self-service
  sign-ups join as **viewers** (read-only) so a stranger who finds the URL can't
  modify data — an admin promotes them, or pre-assigns a role via an invite. SSO
  and email-based password reset are intentionally deferred (they need external
  provider credentials).
- **Team management** — admins can **invite teammates** (an invite link is
  generated and copyable, since email delivery isn't wired yet), **change roles**,
  and **remove members**, all from Settings. Invited users set their name and
  password at `/invite/[token]`. Guardrails prevent demoting or removing the
  last admin, or removing yourself.
- **Roles & permissions** — three roles: **Admin** (full access incl. team &
  settings), **Member** (create/edit/delete records, notes, tasks), and
  **Viewer** (read-only). Enforced both in **every server action** (defense in
  depth) and in the **UI** (New/Delete/Import buttons, inline editing, kanban
  drag, and note/task forms are hidden or disabled for viewers).
- **Profile editing** — name and avatar URL, editable from Settings.

Demo accounts (both password `demo1234`): `avery@collaborator.app` (admin) and
`jordan@collaborator.app` (member). The **viewer** role still exists — invite a
teammate as a viewer, or change a member's role in Settings → Team, to see the
read-only experience.

### Neon/Postgres readiness

Every persisted model has a Prisma model **and** a matching method in both the
in-memory and Prisma backends — verified by compiling `repositories.prisma.ts`
against a generated client plus a compile-time memory↔Prisma parity check.
Persisted tables: `WorkspaceMember`, `Session`, `Invitation`, `SavedView`,
`Favorite`, `Attachment`, `WorkspaceSettings`, `CalendarEvent`, `Company`,
`Person`, `Opportunity`, `Note`(+`NoteTarget`), `Task`(+`TaskTarget`),
`TimelineActivity`. To go live on Neon: set `DATABASE_URL`/`DIRECT_URL`, run
`npx prisma generate && npx prisma migrate deploy` (or `db push`), then
`npm run db:seed`.

### Database note (when connecting Neon)

This phase adds new schema: a `Role` enum, `passwordHash` on `WorkspaceMember`,
and new **`Session`** and **`Invitation`** tables. After pulling this build,
regenerate and migrate before running against Postgres:

```bash
npx prisma generate
npx prisma migrate dev --name auth_team_roles   # or: npx prisma db push
npm run db:seed                                  # seeds members WITH password hashes
```

The in-memory mode needs no migration — it picks up the new model automatically.

## What's new (Phase 2c — view power & favorites)

- **Interactive tables** — People, Companies, and Opportunities now use a
  reusable data table with **column sorting** (click a header), **per-column
  filters**, **group-by** any groupable field (collapsible groups), and
  **show/hide columns**. The Opportunities Kanban board is still there via the
  Kanban/Table toggle.
- **Saved views** — save the current sort/filter/grouping/column layout as a
  **named view** per object (per user), switch between saved views with the
  pills above the table, update or delete them. Adds a `SavedView` table.
- **Favorites** — star any person, company, or opportunity from a list row, the
  quick-view panel, or the detail page. Starred records appear in a
  **Favorites** section in the sidebar and on the **/favorites** page. Per user;
  adds a `Favorite` table.
- **Record side-panel** — a slide-over **quick view** (the eye icon on a row)
  shows a record's fields without leaving the list, with a link to open the full
  page. The full detail pages are unchanged.

### Database note (Phase 2c)

Adds two tables — **`SavedView`** (with a `config` JSON column) and
**`Favorite`** — plus relations on `WorkspaceMember`. Run
`npx prisma generate && npx prisma migrate dev --name views_favorites` (or
`npx prisma db push`) when on Postgres. In-memory mode needs no migration.

## What's new (Phase 3 — attachments, rich fields & settings admin)

- **Attachments** — upload files to any record (person/company/opportunity)
  from the detail page. Stored **inline in Postgres** (`bytea`, capped at 5 MB)
  — no external object store. Images preview inline; everything else downloads.
  Upload/delete are gated to admin/member roles. Upload/serve go through route
  handlers (`/api/attachments`) so files can exceed the server-action body
  limit; the serve route requires a session.
- **Rich field types** — inline fields now render by type: **email → mailto**,
  **phone → tel**, **links → clickable** (opens in a new tab). LinkedIn (people
  & companies) and company Domain are surfaced as link fields; currency/number/
  date keep their typed inputs.
- **Settings admin** — admins can rename the **workspace**; the name is the app
  brand shown in the sidebar and mobile nav. Non-admins see it read-only.

### Database note (Phase 3)

Adds an **`Attachment`** table (with a `data bytea` column) and a single-row
**`WorkspaceSettings`** table. Run `npx prisma generate && npx prisma migrate
dev --name attachments_settings` (or `npx prisma db push`) when on Postgres.
In-memory mode needs no migration.

**Netlify note:** serverless function request bodies are capped (~4.5 MB
effective after encoding). If uploads near 5 MB fail in production, lower
`MAX_ATTACHMENT_BYTES` in `src/lib/data/types.ts`, or move large files to an
object store (the `Attachment.data` column would become a URL).

## What's new (Phase 4a — Calendar / Appointments)

- A **per-user calendar** at **/calendar** with a **month grid** and an
  **agenda list**. No email/invites and no external (Google/Microsoft) sync —
  it's a personal appointment store, as scoped.
- **Appointments** have a title, **type** (Meeting, Call, Demo, Follow-up,
  Deadline, Personal, Other — color-coded), date, start/end time or **all-day**,
  optional location and notes, and an **optional link to a record** (person /
  company / opportunity).
- Create/edit/delete via a modal; click a day to add, click an event to edit.
- On a record's detail page, an **Appointments** section shows your appointments
  linked to that record and lets you add one pre-linked.
- Times are captured in the browser's local timezone and stored as ISO
  (UTC) — they round-trip correctly for display.

### Database note (Phase 4a)

Adds a **`CalendarEvent`** table and an `AppointmentType` enum, plus a relation
on `WorkspaceMember`. Run `npx prisma generate && npx prisma migrate dev --name
calendar` (or `npx prisma db push`) when on Postgres. In-memory mode needs no
migration.

## What's new (Phase 4b — Configurable Dashboards)

- The **Home dashboard** is now composed from a **catalog of widgets** each user
  picks and arranges — no fixed layout.
- **Widget catalog:** stat cards (open pipeline, won, win rate, open deals,
  people, companies, open tasks), pipeline-by-stage bar chart, deal-outcomes
  donut, top open opportunities, my open tasks, upcoming appointments (from the
  calendar), and recent activity.
- **Customize mode** (the "Customize" button): add widgets from a palette,
  remove them, reorder (up/down), and resize each (third / half / full width),
  then **Save layout** — or **Reset** to the default. Stored per user.
- The layout is validated server-side (unknown widget types are dropped) and
  persisted to the `DashboardConfig` table.

### Database note (Phase 4b)

Adds a per-user **`DashboardConfig`** table (`widgets` JSON) with a relation on
`WorkspaceMember`. Run `npx prisma generate && npx prisma migrate dev --name
dashboards` (or `db push`) when on Postgres. In-memory mode needs no migration.

## What's new (Admin area)

A dedicated, admin-only **`/admin`** area (separate from personal Settings),
reachable from an admin-only sidebar entry. Four tabs:

- **Overview** — workspace stat cards (active vs. deactivated members, pending
  invites, open pipeline, people/companies, attachment storage), a members-by-role
  breakdown, and a recent-activity feed from the audit log.
- **Members** — full management table with search, role/status filters, bulk
  role changes, per-member role change, **deactivate/reactivate**, remove, and
  **last-active** time. Deactivated members keep their data but can't sign in
  and are logged out immediately. Pending invitations can be copied, **resent**
  (refreshes the link), or revoked. The last active admin is always protected.
- **Audit log** — a searchable, filterable feed of security/admin events (role
  changes, deactivations, invitations, destructive data actions, sign-ins).
- **Data** — configure the **attachment size cap** (1–5 MB), **export** a JSON
  snapshot of the workspace (no passwords or file binaries), and a guarded
  **danger zone** (delete all people/companies/opportunities, clear all
  attachments) with typed confirmations.

Every admin action is admin-gated on the server and writes an audit entry.

### Database note (Admin)

Adds an **`AuditLog`** table, `active` + `lastActiveAt` columns on
`WorkspaceMember`, and `attachmentCapMb` on `WorkspaceSettings`. Run
`npx prisma generate && npx prisma migrate dev --name admin` (or `db push`) when
on Postgres. In-memory mode needs no migration.

## What's new (Simple Automations)

Deliberately-simple **When → Then** rules, managed by admins under
**Admin → Automations**. No custom code, no branching, no queues — rules run
synchronously inside the server action that fires the trigger.

- **Triggers:** an opportunity is created · an opportunity moves to a stage
  (optionally a specific stage) · a person is created · a company is created ·
  a task is completed.
- **Actions:** create a follow-up task (optional title + "due in N days") · add
  a note · log a timeline note — all applied to the record that fired the rule.
- Each rule can be enabled/paused, edited, or deleted; every change is audited.
- **Loop-free by design:** the available actions never fire another trigger, and
  there is no "change stage" action, so rules can't cascade.

### Database note (Automations)

Adds an **`Automation`** table. Run
`npx prisma generate && npx prisma migrate dev --name automations` (or `db push`)
when on Postgres. In-memory mode needs no migration.

## Rich field types & settings — further work

Heavier field types (ratings, multi-select, addresses/maps) and settings areas
(default currency/timezone, integrations) are deliberately deferred — the schema
is fixed-object, so these are additive when needed.

## Run it

```bash
# If a partial `node_modules/` folder exists from setup, delete it first,
# then install cleanly:
#   PowerShell:   Remove-Item -Recurse -Force node_modules
#   cmd.exe:      rmdir /s /q node_modules
#   macOS/Linux:  rm -rf node_modules
npm install
npm run dev
# open http://localhost:3000
```

Sign in with the prefilled demo credentials (shown on the login screen):

```
email:    avery@collaborator.app
password: demo1234
```

No database is required for Phase 1 — the app runs on a seeded in-memory store.
Mutations (inline edits, kanban moves, new notes/tasks) persist for the lifetime
of the running server process.

## Architecture notes

- `src/lib/data/` is the **only** place the app reads/writes data. `repositories.ts`
  is a thin facade that picks an implementation at runtime:
  `repositories.memory.ts` (in-memory seeded store) when `DATABASE_URL` is unset,
  or `repositories.prisma.ts` (Prisma → Postgres/Neon) when it's set. Both expose
  identical async signatures, so pages and components never change.
- `src/lib/db.ts` is the Prisma client singleton (loaded only when `DATABASE_URL`
  is present). `prisma/schema.prisma` is the Postgres schema; `prisma/seed.ts`
  loads the same demo dataset the in-memory store uses.
- `src/lib/actions.ts` holds all Server Actions (auth, inline edits, kanban
  moves, notes/tasks, search). `src/middleware.ts` protects authenticated routes.
- UI primitives live in `src/components/ui/`; feature components alongside them.

## Connecting Neon.tech Postgres

The schema is already designed (`prisma/schema.prisma`) and the Prisma data layer
is implemented. To switch from in-memory to a real database, just provide the
connection — **no code changes**:

1. Create a Neon project; copy the **pooled** and **direct** connection strings.
2. Set them in `.env` (see `.env.example`):

   ```
   DATABASE_URL="postgresql://…-pooler.…neon.tech/collaborator?sslmode=require"
   DIRECT_URL="postgresql://…neon.tech/collaborator?sslmode=require"
   ```

3. Install cleanly, generate the client, create the tables, and seed:

   ```bash
   # IMPORTANT: start from a clean install so Prisma's engine packages are
   # complete. Skipping this is the #1 cause of the two errors below.
   #   PowerShell:   Remove-Item -Recurse -Force node_modules, package-lock.json
   #   cmd.exe:      rmdir /s /q node_modules & del package-lock.json
   #   macOS/Linux:  rm -rf node_modules package-lock.json
   npm install                  # postinstall runs `prisma generate`
   npx prisma generate          # explicit — ensures the client exists
   npx prisma migrate dev --name init   # creates the tables on Neon
   npm run db:seed              # loads the demo dataset
   npm run dev
   ```

   On `npm run dev`, the app detects `DATABASE_URL` and uses Prisma/Neon
   automatically. Unset it (or rename `.env`) to fall back to the in-memory store.

### Troubleshooting

- **`@prisma/client did not initialize yet. Please run "prisma generate"`** —
  the client wasn't generated. Run `npx prisma generate`. If it still fails, do a
  clean reinstall (delete `node_modules` and `package-lock.json`, then
  `npm install`). The app no longer crashes on import when this happens — only
  data routes error — but you must generate the client for the database to work.
- **`Cannot find module '@prisma/fetch-engine'` (during `prisma migrate`)** —
  a partial/corrupted `node_modules` (often a leftover folder installed on top
  of). Fix with a clean reinstall, then retry the migration:

  ```powershell
  # PowerShell
  Remove-Item -Recurse -Force node_modules, package-lock.json
  npm install
  npx prisma generate
  npx prisma migrate dev --name init
  ```
- **Migration can't connect / pooler error** — make sure `DIRECT_URL` in `.env`
  is the **non-pooled** Neon string. The reliable source is the Neon dashboard:
  Connection Details → turn **Connection pooling off** → copy that string into
  `DIRECT_URL` (it's the pooled host with `-pooler` removed). As an alternative
  to migrations, `npx prisma db push` also creates the tables.

See `DEPLOYMENT.md` for the full environment-variable catalog and the
GitHub → Netlify steps.

## Deploy — GitHub → Netlify

Summary (full details in `DEPLOYMENT.md`):

1. Push this folder to a GitHub repository.
2. In Netlify, **Add new site → Import from GitHub** and select the repo. Build
   settings come from `netlify.toml` (`@netlify/plugin-nextjs`, Node 20).
3. Add env vars under **Site settings → Environment variables**: `DATABASE_URL`,
   `DIRECT_URL`, `AUTH_SECRET`.
4. Run `npm run prisma:migrate` once against the production database (locally with
   the production `DATABASE_URL`, or via a one-off command) to create the tables.
5. Deploy.

## Roadmap (later phases)

- Phase 2 (in progress): ~~global search results page~~ ✅, ~~CSV import~~ ✅,
  ~~create/delete records~~ ✅, ~~dashboards/charts~~ ✅ — remaining:
  attachments/files, team members & roles
- Phase 3: email/calendar sync, workflow automation, AI

See `CONVERSION-BRIEF.md` in this folder for the full conversion analysis.
