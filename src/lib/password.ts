import { randomBytes, scryptSync, timingSafeEqual } from "crypto";

// Password hashing with Node's built-in scrypt — no external dependency, works
// on Netlify's serverless (Node) runtime. Stored format is "salt:hash" (hex).
// Server-only (uses node:crypto). Never import from client components.

const KEYLEN = 64;

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, KEYLEN).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(":");
  if (!salt || !key) return false;
  const hashed = scryptSync(password, salt, KEYLEN);
  const keyBuffer = Buffer.from(key, "hex");
  if (keyBuffer.length !== hashed.length) return false;
  return timingSafeEqual(keyBuffer, hashed);
}
