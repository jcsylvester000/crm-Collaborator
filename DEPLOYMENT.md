# Collaborator — Deployment Note

How to ship Collaborator to **Netlify** with an external **Neon.tech Postgres**
database. Nothing here requires code changes — only configuration.

## Stack & build

| Setting | Value |
|---|---|
| Framework | Next.js 15 (App Router, Server Components, Server Actions) |
| Build command | `npm run build` (runs `prisma generate && next build`) |
| Publish directory | `.next` (handled by `@netlify/plugin-nextjs`) |
| Node version | 20 (set in `netlify.toml`) |
| Server runtime | Netlify Functions (SSR, Server Actions, middleware) |
| Database | PostgreSQL on Neon.tech via Prisma |

The Next.js plugin maps server components, Server Actions, and `middleware.ts`
onto Netlify Functions automatically — no manual function setup needed.

## Environment variables

Set these in **Netlify → Site settings → Environment variables**. None are
committed to the repo (`.env` is gitignored); `.env.example` documents them.

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | Yes (prod) | Neon **pooled** connection string (pgbouncer). What the app queries at runtime. When unset, the app falls back to the in-memory store. |
| `DIRECT_URL` | Yes (prod) | Neon **direct** (non-pooled) connection. Used by Prisma for migrations. |
| `AUTH_SECRET` | Reserved | Not consumed yet — the Phase-1 demo auth uses an unsigned session cookie. Set it in advance for the real auth provider (Auth.js / Clerk / Supabase) that replaces the placeholder before production. |

Neon gives you both strings on the project dashboard. Use the **pooled** host
(contains `-pooler`) for `DATABASE_URL` and the **direct** host for `DIRECT_URL`.
Keep `?sslmode=require` on both.

```
DATABASE_URL="postgresql://USER:PASSWORD@ep-xxxx-pooler.REGION.aws.neon.tech/collaborator?sslmode=require"
DIRECT_URL="postgresql://USER:PASSWORD@ep-xxxx.REGION.aws.neon.tech/collaborator?sslmode=require"
```

## Database setup (one time)

Prisma needs the tables created before first use. Run the migration against the
production database once — locally, with the production connection strings in
your `.env`:

```bash
npm run prisma:migrate     # prisma migrate deploy — creates tables on Neon
npm run db:seed            # optional: load the demo dataset
```

`prisma generate` runs automatically on every install/build (via `postinstall`
and the build script), and the client is built for both local (`native`) and
Netlify's serverless (`rhel-openssl-3.0.x`) targets — see `prisma/schema.prisma`.

## Deploy steps

1. **Push to GitHub.** Commit this folder and push to a new repository.
   `node_modules`, `.next`, and `.env` are gitignored.
2. **Create the Neon project** and copy the pooled + direct connection strings.
3. **Run the migration** once (see "Database setup" above) so the tables exist.
4. **Import to Netlify:** *Add new site → Import an existing project → GitHub →*
   select the repo. Build command and Node version come from `netlify.toml`.
5. **Add the environment variables** (`DATABASE_URL`, `DIRECT_URL`,
   `AUTH_SECRET`) in the Netlify UI before the first build.
6. **Deploy.** Netlify installs deps (generating the Prisma client), builds, and
   publishes. Subsequent pushes to the connected branch auto-deploy.

## Connection pooling (important for serverless)

Netlify Functions are short-lived and can spin up many concurrent instances, so
always point `DATABASE_URL` at Neon's **pooled** endpoint to avoid exhausting
Postgres connections. `DIRECT_URL` (non-pooled) is used only for migrations,
which Prisma runs outside the serverless runtime.

## Hosting-model notes / caveats

- **Auth is a Phase-1 placeholder.** Cookie-based session with demo credentials —
  fine for preview, not for production. Swap in Auth.js / Clerk / Supabase Auth
  before exposing real data, and rotate `AUTH_SECRET`.
- **No long-running workers.** Phase 1 has no background jobs. The later
  email/calendar-sync and workflow features (see `CONVERSION-BRIEF.md`, Phase 3)
  assume a persistent worker + Redis and will need scheduled functions or an
  external worker — not part of this build.
- **In-memory mode on Netlify:** if you deploy without `DATABASE_URL`, each
  function instance has its own memory and data won't persist or be shared. Set
  `DATABASE_URL` for any real deployment.
