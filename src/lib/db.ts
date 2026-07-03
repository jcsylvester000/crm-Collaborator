import { PrismaClient } from "@prisma/client";

// Lazy Prisma client singleton.
//
// The client is constructed on FIRST USE, not at module import. This keeps
// importing the Prisma data layer side-effect-free, so the app never hard-
// crashes at module load — for example before `prisma generate` has run, or
// during Next's RSC/Server-Action module analysis. If the generated client
// is missing or the database is unreachable, the (clear) Prisma error then
// surfaces only when a query actually runs, on the route that needs it,
// instead of taking down unrelated routes like /login.
//
// The instance is cached on globalThis so it's reused across hot-reloads in
// development and across warm serverless invocations (Netlify + Neon), which
// avoids exhausting the Postgres connection pool.

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

function getClient(): PrismaClient {
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = new PrismaClient();
  }
  return globalForPrisma.prisma;
}

export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = getClient();
    const value = Reflect.get(client, prop, client);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
