import { cookies } from "next/headers";
import * as repo from "./data/repositories";
import { canManageTeam, canWrite, type WorkspaceMember } from "./data/types";
import { DEMO_CREDENTIALS, SESSION_COOKIE } from "./constants";

// Session-based auth for the single workspace. The session cookie holds an
// opaque token; the matching Session row (in-memory or Postgres) is validated
// on every request and expired sessions are rejected. Passwords are hashed
// with scrypt (see src/lib/password.ts). Server-only — imports next/headers.

export { DEMO_CREDENTIALS, SESSION_COOKIE };

const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days, matches the session TTL

export async function getCurrentUser(): Promise<WorkspaceMember | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return (await repo.getSessionMember(token)) ?? null;
}

// Create a session for a member and set the httpOnly cookie. Used by the
// sign-in, sign-up, and invitation-accept actions.
export async function startSession(memberId: string): Promise<void> {
  const token = await repo.createSession(memberId);
  // Record sign-in time for the admin "last active" column (best-effort).
  await repo.touchLastActive(memberId);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

// Invalidate the current session (delete the row + clear the cookie).
export async function endSession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await repo.deleteSession(token);
  store.delete(SESSION_COOKIE);
}

// ---- Authorization guards ------------------------------------------------

export async function requireUser(): Promise<WorkspaceMember | null> {
  return getCurrentUser();
}

// Returns the user only if they can create/edit/delete records (admin/member).
export async function requireWriter(): Promise<WorkspaceMember | null> {
  const user = await getCurrentUser();
  return user && canWrite(user.role) ? user : null;
}

// Returns the user only if they can manage the team (admin).
export async function requireAdmin(): Promise<WorkspaceMember | null> {
  const user = await getCurrentUser();
  return user && canManageTeam(user.role) ? user : null;
}
