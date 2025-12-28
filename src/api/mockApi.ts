import { auditLogs, dashboardStats, groups, projects, users } from "../data/mock";

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const fetchDashboard = async () => {
  await delay(200);
  return dashboardStats;
};

export const fetchUsers = async () => {
  await delay(200);
  return users;
};

export const fetchUsersAll = async ({ q }: { q?: string } = {}) => {
  await delay(200);
  const query = q?.toLowerCase().trim();
  const items = query
    ? users.filter((user) =>
        [user.userName, user.displayName, user.name, user.email].some((value) =>
          (value ?? "").toLowerCase().includes(query)
        )
      )
    : users;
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
  await delay(200);
  const query = q?.toLowerCase().trim();
  const filtered = query
    ? users.filter((user) =>
        [user.userName, user.displayName, user.name, user.email].some((value) =>
          (value ?? "").toLowerCase().includes(query)
        )
      )
    : users;
  const start = nextToken ? Number(nextToken) : 0;
  const page = filtered.slice(start, start + limit);
  const newNextToken = start + limit < filtered.length ? String(start + limit) : undefined;

  return { items: page, nextToken: newNextToken };
};

export const fetchGroups = async () => {
  await delay(200);
  return groups;
};

export const fetchProjects = async () => {
  await delay(200);
  return projects;
};

export const fetchAuditLogs = async () => {
  await delay(200);
  return auditLogs;
};
