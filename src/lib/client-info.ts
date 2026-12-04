import { headers } from "next/headers";

/** Get a forwarded client IP (best-effort) from request headers. */
export async function getClientIp(): Promise<string> {
  const h = await headers();
  return (
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip") ||
    "0.0.0.0"
  );
}

/** Get a normalized user agent string. */
export async function getUserAgent(): Promise<string | null> {
  const h = await headers();
  return h.get("user-agent");
}

/** Detect platform from Authorization flow / UA hints. */
export async function detectPlatform(): Promise<"web" | "android" | "ios"> {
  const h = await headers();
  const ua = (h.get("user-agent") || "").toLowerCase();
  if (ua.includes("android")) return "android";
  if (ua.includes("iphone") || ua.includes("ipad") || ua.includes("ios")) return "ios";
  return "web";
}
