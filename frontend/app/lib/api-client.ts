import { getApiErrorMessage } from "./api-error";
import { ACCESS_TOKEN_KEY } from "./auth/session";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api/v1";

export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function setAccessToken(token: string | null) {
  if (typeof window === "undefined") return;
  if (!token) {
    window.localStorage.removeItem(ACCESS_TOKEN_KEY);
    return;
  }
  window.localStorage.setItem(ACCESS_TOKEN_KEY, token);
}

export type ApiListMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

type ApiJsonBody = {
  data?: unknown;
  meta?: ApiListMeta;
  message?: string;
};

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const { data } = await apiRequestEnvelope<T>(path, options);
  return data;
}

/** Same as apiRequest but preserves pagination meta from list endpoints. */
export async function apiRequestEnvelope<T>(
  path: string,
  options: RequestInit = {},
): Promise<{ data: T; meta?: ApiListMeta }> {
  const token = getAccessToken();
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers ?? {}),
      },
    });
  } catch {
    throw new Error(
      "Cannot reach the API server. Make sure the backend is running on http://localhost:5000.",
    );
  }
  const body = (await response.json().catch(() => null)) as ApiJsonBody | null;
  if (!response.ok) {
    throw new Error(
      getApiErrorMessage(body, `API request failed (${response.status})`),
    );
  }
  return {
    data: (body?.data ?? body) as T,
    meta: body?.meta,
  };
}
