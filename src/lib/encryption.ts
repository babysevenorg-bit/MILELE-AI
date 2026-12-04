import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/**
 * AES-256-GCM authenticated encryption for provider API credentials.
 *
 * The encryption key comes from the ADMIN_ENCRYPTION_KEY environment variable
 * (a 64-char hex string = 32 bytes). It is NEVER stored in the database, never
 * logged, and never sent to the client. If the key is missing, admin credential
 * features fail closed.
 */

const KEY_BYTES = 32;
const IV_BYTES = 12;

function getKey(): Buffer {
  const raw = process.env.ADMIN_ENCRYPTION_KEY;
  if (!raw) {
    throw new Error(
      "ADMIN_ENCRYPTION_KEY is not configured. Provider credential encryption is unavailable."
    );
  }
  // Accept hex (64 chars) or base64.
  let key: Buffer;
  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    key = Buffer.from(raw, "hex");
  } else {
    key = Buffer.from(raw, "base64");
  }
  if (key.length !== KEY_BYTES) {
    throw new Error(
      `ADMIN_ENCRYPTION_KEY must decode to ${KEY_BYTES} bytes (got ${key.length}).`
    );
  }
  return key;
}

export type EncryptedPayload = {
  encryptedKey: string; // base64 ciphertext
  iv: string; // base64 IV
  tag: string; // base64 auth tag
};

export function encryptSecret(plaintext: string): EncryptedPayload {
  const key = getKey();
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ct = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    encryptedKey: ct.toString("base64"),
    iv: iv.toString("base64"),
    tag: tag.toString("base64"),
  };
}

export function decryptSecret(payload: EncryptedPayload): string {
  const key = getKey();
  const decipher = createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(payload.iv, "base64")
  );
  decipher.setAuthTag(Buffer.from(payload.tag, "base64"));
  const pt = Buffer.concat([
    decipher.update(Buffer.from(payload.encryptedKey, "base64")),
    decipher.final(),
  ]);
  return pt.toString("utf8");
}

/** Whether encryption is configured (for UI to show readiness). */
export function isEncryptionConfigured(): boolean {
  try {
    getKey();
    return true;
  } catch {
    return false;
  }
}

/**
 * Mask a secret for display. Shows only the last 4 chars, e.g. "••••••••abcd".
 * If the secret is very short, masks entirely.
 */
export function maskSecret(secret: string): string {
  if (!secret) return "";
  if (secret.length <= 8) return "•".repeat(secret.length);
  return "•".repeat(8) + secret.slice(-4);
}

/**
 * A safe, non-sensitive hint about a stored credential — never the raw key.
 * Returns the mask of the decrypted key (only last 4 chars visible).
 */
export function maskedHint(encryptedKey: string, iv: string, tag: string): string {
  try {
    const plain = decryptSecret({ encryptedKey, iv, tag });
    return maskSecret(plain);
  } catch {
    return "••••••••????";
  }
}
