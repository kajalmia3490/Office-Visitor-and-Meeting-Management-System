import { apiRequest, apiRequestEnvelope, type ApiListMeta } from "../api-client";
import { listPayload, type FetchResult } from "../fetch-with-fallback";

export type ListResult<T = Record<string, unknown>> = FetchResult<T[]> & {
  meta?: ApiListMeta;
};

async function listFromApi<T = Record<string, unknown>>(
  path: string,
): Promise<ListResult<T>> {
  const { data, meta } = await apiRequestEnvelope<unknown>(path);
  return { data: listPayload(data) as T[], meta, source: "api" };
}

export const resourceService = {
  listMeetingRooms: (limit = 100) => listFromApi(`/meeting-rooms?limit=${limit}`),
  listUsers: (limit = 100) => listFromApi(`/users?limit=${limit}`),
  listDepartments: (limit = 100) => listFromApi(`/departments?limit=${limit}`),
  listAuditLogs: (limit = 100) => listFromApi(`/audit-logs?limit=${limit}`),
  listVisitors: (limit = 100) => listFromApi(`/visitors?limit=${limit}`),
  listMeetings: (limit = 100) => listFromApi(`/meetings?limit=${limit}`),
  listActiveVisits: () => listFromApi("/visits/active"),
  listAppointments: (limit = 100) => listFromApi(`/appointments?limit=${limit}`),
  listNotifications: (limit = 100) => listFromApi(`/notifications?limit=${limit}`),
  getReport: <T = unknown>(path: string) => apiRequest<T>(path),
};