import { fetchAllPages, fetchJson, normalizeList } from "./client";

type DashboardResponse = {
  userCount: number;
  groupCount: number;
  projectCount: number;
  weeklyChanges: number;
  weeklyNewGroups: number;
  failedAudits: number;
  affiliateBreakdown: Array<{ affiliateCode: string; users: number; groups: number }>;
};

type UserResponse = {
  id: string;
  userName?: string;
  displayName?: string;
  name?: string;
  email: string;
  status: string;
  affiliate: string;
  groups?: string[];
  projects?: string[];
};

type GroupResponse = {
  id: string;
  name: string;
  affiliate: string;
  projectId: string;
  type: string;
  members?: number;
  memberCount?: number;
  description?: string;
};

type ProjectResponse = {
  id: string;
  projectId: string;
  projectKey: string;
  name: string;
  affiliate: string;
  groups?: string[];
  members: number;
};

type AuditResponse = {
  id: string;
  action: string;
  actor: string;
  resource: string;
  status: string;
  timestamp: string;
};

type DataZoneProjectResponse = {
  id: string;
  name: string;
  description: string;
  domainId: string;
  createdBy: string;
  createdAt: string;
};

export const fetchDashboard = () => fetchJson<DashboardResponse>("/viewer/dashboard");

export const fetchUsers = async () => {
  return fetchAllPages<UserResponse>("/viewer/users");
};

export const fetchUsersAll = async ({ q }: { q?: string } = {}) => {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  const path = params.toString() ? `/viewer/users?${params}` : "/viewer/users";
  const items = await fetchAllPages<UserResponse>(path);
  return { items, nextToken: undefined };
};

export const fetchUsersPage = async ({
  q,
  nextToken,
  limit = 50,
}: {
  q?: string;
  nextToken?: string;
  limit?: number;
} = {}) => {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (limit) params.set("limit", String(limit));
  if (nextToken) params.set("nextToken", nextToken);
  const path = params.toString() ? `/viewer/users?${params}` : "/viewer/users";
  const payload = await fetchJson<unknown>(path);
  if (Array.isArray(payload)) {
    return { items: payload as UserResponse[], nextToken: undefined };
  }
  if (payload && typeof payload === "object" && "items" in payload) {
    const { items, nextToken: token } = payload as { items?: UserResponse[]; nextToken?: string };
    return { items: items ?? [], nextToken: token };
  }
  return { items: [], nextToken: undefined };
};

export const fetchGroups = async () => {
  const payload = await fetchJson<unknown>("/viewer/groups");
  return normalizeList<GroupResponse>(payload);
};

export const fetchProjects = async () => {
  const payload = await fetchJson<unknown>("/viewer/projects");
  return normalizeList<ProjectResponse>(payload);
};

export const fetchAuditLogs = async () => {
  const payload = await fetchJson<unknown>("/viewer/audit-logs");
  return normalizeList<AuditResponse>(payload);
};

export const fetchDataZoneProjects = async (domainId?: string) => {
  const params = new URLSearchParams();
  if (domainId) {
    params.set("domainIdentifier", domainId);
  }
  const path = params.toString() ? `/viewer/datazone/projects?${params}` : "/viewer/datazone/projects";
  const payload = await fetchJson<unknown>(path);
  return normalizeList<DataZoneProjectResponse>(payload);
};
