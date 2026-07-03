// Shared constants safe to import from any runtime (including Edge
// middleware and Client Components). Keep this module free of next/headers
// and other server-only imports.

export const SESSION_COOKIE = "collaborator_session";

// Demo credentials for the Phase-1 placeholder auth. Intentionally public
// and shown on the login screen. Lives here (not in auth.ts) so the client
// login page can import it without pulling in next/headers.
export const DEMO_CREDENTIALS = {
  email: "avery@collaborator.app",
  password: "demo1234",
};
