import { db } from "@/lib/db";
import { decryptSecret } from "@/lib/encryption";

/**
 * Resolve a provider API key.
 * Priority: active DB credential (admin-managed, encrypted) → env var.
 * Returns null if neither exists (provider unavailable).
 */
export async function resolveApiKey(
  providerKey: string,
  envVar?: string
): Promise<string | null> {
  // 1. DB credential (admin-managed)
  try {
    const cred = await db.providerCredential.findFirst({
      where: { providerKey, status: "active" },
      orderBy: { createdAt: "desc" },
    });
    if (cred) {
      try {
        return decryptSecret({
          encryptedKey: cred.encryptedKey,
          iv: cred.iv,
          tag: cred.tag,
        });
      } catch {
        // decryption failed (key rotated?) — fall through to env
      }
    }
  } catch {
    // DB unavailable — fall through to env
  }

  // 2. Environment fallback
  if (envVar && process.env[envVar]) {
    return process.env[envVar] as string;
  }

  return null;
}

/** Whether a provider has ANY credential source configured. */
export async function hasCredential(
  providerKey: string,
  envVar?: string
): Promise<boolean> {
  const key = await resolveApiKey(providerKey, envVar);
  return Boolean(key);
}
