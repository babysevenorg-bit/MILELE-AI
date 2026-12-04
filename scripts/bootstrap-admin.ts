/**
 * MILELE AI — Admin bootstrap CLI (server-side, secure procedure).
 *
 * Promotes an existing user (by email) to super_admin.
 * Env-gated: the email must be in ADMIN_BOOTSTRAP_EMAIL / ADMIN_BOOTSTRAP_ALLOWLIST.
 * First-time-only: fails if an admin already exists.
 *
 * Usage:
 *   bun run scripts/bootstrap-admin.ts owner@milele.ai
 *
 * Prerequisites:
 *   - The user must already be registered via normal signup.
 *   - ADMIN_ENCRYPTION_KEY, ADMIN_BOOTSTRAP_EMAIL, DATABASE_URL_UNPOOLED must be set in .env.
 */
import { bootstrapFirstAdmin } from "../src/server/services/admin.service";

async function main() {
  const email = process.argv[2];
  if (!email) {
    console.error("Usage: bun run scripts/bootstrap-admin.ts <email>");
    process.exit(1);
  }
  try {
    const result = await bootstrapFirstAdmin(email);
    console.log(`✓ Promoted ${email} to super_admin (userId: ${result.userId}).`);
  } catch (e: any) {
    console.error(`✗ Bootstrap failed: ${e.message}`);
    process.exit(1);
  }
}

main();
