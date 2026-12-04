import type { ApiResponse } from "@/lib/api-response";

/** Admin API client — separate token storage from the ordinary user session. */
const ADMIN_TOKEN_KEY = "milele_admin_token";

export class AdminApiError extends Error {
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

export function getAdminToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(ADMIN_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAdminToken(token: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ADMIN_TOKEN_KEY, token);
  } catch {
    /* ignore */
  }
}

export function clearAdminToken() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(ADMIN_TOKEN_KEY);
  } catch {
    /* ignore */
  }
}

function adminHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(extra || {}),
  };
  const token = getAdminToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;
  return headers;
}

async function request<T>(input: string, init?: RequestInit): Promise<T> {
  const res = await fetch(input, {
    ...init,
    credentials: "include",
    headers: adminHeaders(init?.headers as Record<string, string> | undefined),
  });
  const contentType = res.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    throw new AdminApiError("HTTP_ERROR", "Unexpected response", res.status);
  }
  const body = (await res.json()) as ApiResponse<T>;
  if (!body.ok) {
    if (body.error.code === "UNAUTHORIZED" || body.error.code === "AUTH_ERROR") {
      clearAdminToken();
    }
    throw new AdminApiError(
      body.error.code,
      body.error.message,
      res.status,
      body.error.details
    );
  }
  return body.data;
}

export const adminApi = {
  get: <T>(url: string) => request<T>(url, { method: "GET" }),
  post: <T>(url: string, data?: unknown) =>
    request<T>(url, { method: "POST", body: data ? JSON.stringify(data) : undefined }),
  patch: <T>(url: string, data?: unknown) =>
    request<T>(url, { method: "PATCH", body: data ? JSON.stringify(data) : undefined }),
  del: <T>(url: string) => request<T>(url, { method: "DELETE" }),
};
