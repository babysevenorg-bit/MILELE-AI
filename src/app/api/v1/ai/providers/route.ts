import { listProviders } from "@/lib/ai/provider";
import { ok } from "@/lib/api-response";

export async function GET() {
  return ok(listProviders());
}
