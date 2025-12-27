import { fetchJson, normalizeList } from "./client";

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

export const fetchDashboard = () => fetchJson<DashboardResponse>("/viewer/dashboard");

export const fetchUsers = async () => {
  const payload = await fetchJson<unknown>("/viewer/users");
  return normalizeList<UserResponse>(payload);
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
