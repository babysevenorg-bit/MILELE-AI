import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * RFC 6238 TOTP (Time-Based One-Time Password) for admin MFA.
 * 30-second step, 6 digits, SHA-1 — compatible with Google Authenticator,
 * Authy, 1Password, etc.
 */

const STEP = 30; // seconds
const DIGITS = 6;

/** Generate a new base32-encoded TOTP secret (20 random bytes). */
export function generateTotpSecret(): string {
  const bytes = randomBytes(20);
  return base32Encode(bytes);
}

/** Build the otpauth:// URI for QR enrollment. */
export function buildOtpauthUri(opts: {
  issuer: string;
  account: string;
  secret: string;
}): string {
  const label = encodeURIComponent(`${opts.issuer}:${opts.account}`);
  const params = new URLSearchParams({
    secret: opts.secret,
    issuer: opts.issuer,
    algorithm: "SHA1",
    digits: String(DIGITS),
    period: String(STEP),
  });
  return `otpauth://totp/${label}?${params.toString()}`;
}

/** Compute the current TOTP code for a secret + time. */
export function generateTotp(secret: string, now: number = Date.now()): string {
  const counter = Math.floor(now / 1000 / STEP);
  const key = base32Decode(secret);
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(counter));
  const hmac = createHmac("sha1", key).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const slice = hmac.subarray(offset, offset + 4);
  const num = (slice.readUInt32BE(0) & 0x7fffffff) % 10 ** DIGITS;
  return num.toString().padStart(DIGITS, "0");
}

/**
 * Verify a TOTP code with a ±1 step window to allow clock drift.
 * Constant-time comparison.
 */
export function verifyTotp(
  secret: string,
  code: string,
  now: number = Date.now()
): boolean {
  if (!/^\d{6}$/.test(code)) return false;
  const counter = Math.floor(now / 1000 / STEP);
  for (const delta of [-1, 0, 1]) {
    const candidate = generateTotp(secret, (counter + delta) * STEP * 1000);
    if (timingSafeEqual(Buffer.from(candidate), Buffer.from(code))) {
      return true;
    }
  }
  return false;
}

// --- base32 (RFC 4648) helpers ---

const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function base32Encode(buf: Buffer): string {
  let bits = 0;
  let value = 0;
  let out = "";
  for (const byte of buf) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += B32[(value >>> (bits - 5)) & 0x1f];
      bits -= 5;
    }
  }
  if (bits > 0) {
    out += B32[(value << (5 - bits)) & 0x1f];
  }
  return out;
}

function base32Decode(str: string): Buffer {
  const clean = str.replace(/=+$/, "").toUpperCase();
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (const ch of clean) {
    const idx = B32.indexOf(ch);
    if (idx < 0) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}
