import { randomBytes, scryptSync, timingSafeEqual, createHash } from "node:crypto";

const SCRYPT_KEYLEN = 64;
// N=16384, r=8 needs ~16MB; OpenSSL default maxmem is 32MB which covers it.
const SCRYPT_OPTS = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

/** Hash a password with scrypt + random salt. Format: scrypt:<saltHex>:<hashHex> */
export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, SCRYPT_KEYLEN, SCRYPT_OPTS);
  return `scrypt:${salt.toString("hex")}:${hash.toString("hex")}`;
}

/** Verify a password against a stored scrypt hash. */
export function verifyPassword(password: string, stored: string): boolean {
  if (!stored) return false;
  const [scheme, saltHex, hashHex] = stored.split(":");
  if (scheme !== "scrypt" || !saltHex || !hashHex) return false;
  try {
    const salt = Buffer.from(saltHex, "hex");
    const expected = Buffer.from(hashHex, "hex");
    const hash = scryptSync(password, salt, expected.length, SCRYPT_OPTS);
    return hash.length === expected.length && timingSafeEqual(hash, expected);
  } catch {
    return false;
  }
}

/** Generate an opaque session token (returned to client) */
export function generateSessionToken(): string {
  return randomBytes(32).toString("hex");
}

/** Hash a session token for DB storage (so a DB leak never exposes live tokens) */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Constant-time safe random verification code generator (email verification) */
export function generateVerificationCode(): string {
  // 6-digit code
  return Math.floor(100000 + randomBytes(4).readUInt32BE(0) % 900000).toString();
}
