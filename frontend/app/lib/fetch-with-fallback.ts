import { apiRequest, apiRequestEnvelope, type ApiListMeta } from "./api-client";

export type FetchResult<T> = {
  data: T;
  source: "api";
  error?: string;
  meta?: ApiListMeta;
};

export function listPayload(value: unknown): Record<string, unknown>[] {
  if (Array.isArray(value)) return value as Record<string, unknown>[];
  const record = (value ?? {}) as Record<string, unknown>;
  const items = record.items ?? record.results ?? record.data;
  return Array.isArray(items) ? (items as Record<string, unknown>[]) : [];
}

/** Fetch a typed payload from the live API. Throws on failure. */
export async function fetchFromApi<T>(
  path: string,
  options?: RequestInit,
): Promise<FetchResult<T>> {
  const data = await apiRequest<T>(path, options);
  return { data, source: "api" };
}

/** Fetch a list payload from the live API. Throws on failure. */
export async function fetchListFromApi(
  path: string,
): Promise<FetchResult<Record<string, unknown>[]>> {
  const { data, meta } = await apiRequestEnvelope<unknown>(path);
  return { data: listPayload(data), meta, source: "api" };
}

/** @deprecated Use fetchFromApi — kept as an alias during migration. */
export const fetchWithFallback = fetchFromApi;

/** @deprecated Use fetchListFromApi — kept as an alias during migration. */
export const fetchListWithFallback = fetchListFromApi;
