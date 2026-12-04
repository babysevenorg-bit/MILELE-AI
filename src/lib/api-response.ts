import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AuthError } from "@/lib/session";

export type ApiOk<T> = { ok: true; data: T };
export type ApiErr = { ok: false; error: { code: string; message: string; details?: unknown } };
export type ApiResponse<T> = ApiOk<T> | ApiErr;

export function ok<T>(data: T, status = 200) {
  return NextResponse.json<ApiOk<T>>({ ok: true, data }, { status });
}

export function err(code: string, message: string, status = 400, details?: unknown) {
  return NextResponse.json<ApiErr>(
    { ok: false, error: { code, message, details } },
    { status }
  );
}

/** Central error handler for route handlers. */
export function handleApiError(e: unknown) {
  if (e instanceof AuthError) {
    return err("AUTH_ERROR", e.message, e.status);
  }
  if (e instanceof ZodError) {
    return err(
      "VALIDATION_ERROR",
      "Request validation failed",
      422,
      e.issues.map((i) => ({ path: i.path.join("."), message: i.message }))
    );
  }
  const message = e instanceof Error ? e.message : "Internal server error";
  console.error("[api] error:", message, e);
  return err("INTERNAL_ERROR", message, 500);
}

export function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}
