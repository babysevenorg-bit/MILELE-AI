/**
 * MILELE AI — Admin bootstrap CLI (server-side, secure procedure).
 *
 * Creates/promotes the allowlisted first user as super_admin.
 * First-time-only, serialized, and password-verified for an existing account.
 *
 * Usage:
 *   ADMIN_BOOTSTRAP_NAME='Owner' ADMIN_BOOTSTRAP_EMAIL='owner@milele.ai' \
 *   ADMIN_BOOTSTRAP_PASSWORD='...' bun run scripts/bootstrap-admin.ts
 *
 * Prerequisites:
 *   - ADMIN_BOOTSTRAP_NAME, ADMIN_BOOTSTRAP_EMAIL, ADMIN_BOOTSTRAP_PASSWORD, and DATABASE_URL_UNPOOLED must be set.
 */
import { bootstrapFirstAdmin } from "../src/server/services/admin.service";

async function main() {
  const name = process.env.ADMIN_BOOTSTRAP_NAME?.trim();
  const email = process.env.ADMIN_BOOTSTRAP_EMAIL?.trim();
  const password = process.env.ADMIN_BOOTSTRAP_PASSWORD;
  if (!name || !email || !password) {
    console.error("Set ADMIN_BOOTSTRAP_NAME, ADMIN_BOOTSTRAP_EMAIL, and ADMIN_BOOTSTRAP_PASSWORD before running this script.");
    process.exit(1);
  }
  try {
    const result = await bootstrapFirstAdmin({ name, email, password });
    console.log(`✓ Created first super_admin for ${email} (userId: ${result.userId}).`);
  } catch (e: any) {
    console.error(`✗ Bootstrap failed: ${e.message}`);
    process.exit(1);
  }
}

main();
