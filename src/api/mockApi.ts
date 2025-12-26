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
