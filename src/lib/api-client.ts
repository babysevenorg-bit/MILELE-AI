import type { ApiResponse } from "@/lib/api-response";
import type { AuthUser } from "@/types";

export class ApiError extends Error {
  code: string;
  status: number;
  details?: unknown;
  constructor(code: string, message: string, status = 400, details?: unknown) {
    super(message);
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

const TOKEN_KEY = "milele_session_token";

/** Stored session token (works in cross-site iframes where SameSite cookies are blocked). */
export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(TOKEN_KEY, token);
  } catch {
    /* ignore */
  }
}

export function clearAuthToken() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
}

/** Headers including the Bearer token if present (used by api + raw fetches). */
export function authHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(extra || {}),
  };
  const token = getAuthToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;
  return headers;
}

async function request<T>(
  input: string,
  init?: RequestInit & { raw?: false }
): Promise<T> {
  const res = await fetch(input, {
    ...init,
    credentials: "include",
    headers: authHeaders(init?.headers as Record<string, string> | undefined),
  });
  const contentType = res.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    throw new ApiError("HTTP_ERROR", `Unexpected response`, res.status);
  }
  const body = (await res.json()) as ApiResponse<T>;
  if (!body.ok) {
    // Drop the stored token if the session is invalid/expired.
    if (body.error.code === "UNAUTHORIZED" || body.error.code === "AUTH_ERROR") {
      clearAuthToken();
    }
    throw new ApiError(
      body.error.code,
      body.error.message,
      res.status,
      body.error.details
    );
  }
  return body.data;
}

export const api = {
  get: <T>(url: string, init?: RequestInit) => request<T>(url, { ...init, method: "GET" }),
  post: <T>(url: string, data?: unknown, init?: RequestInit) =>
    request<T>(url, { ...init, method: "POST", body: data ? JSON.stringify(data) : undefined }),
  patch: <T>(url: string, data?: unknown, init?: RequestInit) =>
    request<T>(url, { ...init, method: "PATCH", body: data ? JSON.stringify(data) : undefined }),
  del: <T>(url: string, init?: RequestInit) =>
    request<T>(url, { ...init, method: "DELETE" }),
};

/** Shape returned by signup/login. */
export type AuthResult = { user: AuthUser; token: string };

export { request };
