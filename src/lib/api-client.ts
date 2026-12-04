import type { ApiResponse } from "@/lib/api-response";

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

async function request<T>(
  input: string,
  init?: RequestInit & { raw?: false }
): Promise<T> {
  const res = await fetch(input, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
    ...init,
  });
  const contentType = res.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    throw new ApiError("HTTP_ERROR", `Unexpected response`, res.status);
  }
  const body = (await res.json()) as ApiResponse<T>;
  if (!body.ok) {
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

export { request };
