import * as mockApi from "./mockApi";
import * as liveApi from "./liveApi";

const apiMode = import.meta.env.VITE_API_MODE ?? "mock";

const api = apiMode === "live" ? liveApi : mockApi;

export const fetchDashboard = api.fetchDashboard;
export const fetchUsers = api.fetchUsers;
export const fetchUsersAll = api.fetchUsersAll;
export const fetchUsersPage = api.fetchUsersPage;
export const fetchGroups = api.fetchGroups;
export const fetchProjects = api.fetchProjects;
export const fetchAuditLogs = api.fetchAuditLogs;
export const fetchDataZoneProjects = liveApi.fetchDataZoneProjects;
