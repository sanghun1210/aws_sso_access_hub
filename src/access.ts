import { getUserProfile } from "./auth";
import type { UserProfile } from "./auth";

export type UserRole = "ct-admin" | "coe-admin" | "user";
export type AccessKey = "dashboard" | "users" | "groups" | "projects" | "datazone" | "audit";

const normalizeGroup = (value: string) => value.trim().toLowerCase();

const getEnvGroup = (key: string, fallback: string) => {
  const raw = (import.meta.env[key] as string | undefined) ?? "";
  const normalized = raw.trim().toLowerCase();
  return normalized || fallback;
};

const getGroupConfig = () => ({
  ctAdmin: getEnvGroup("VITE_COGNITO_CT_ADMIN_GROUP", "ct-admin"),
  coeAdmin: getEnvGroup("VITE_COGNITO_COE_ADMIN_GROUP", "coe-admin"),
});

export const getRoleFromProfile = (profile: UserProfile | null): UserRole => {
  if (!profile) return "user";
  const { ctAdmin, coeAdmin } = getGroupConfig();
  const groups = profile.groups.map(normalizeGroup);
  if (groups.includes(ctAdmin)) return "ct-admin";
  if (groups.includes(coeAdmin)) return "coe-admin";
  return "user";
};

export const getUserRole = (): UserRole => getRoleFromProfile(getUserProfile());

const accessMatrix: Record<AccessKey, UserRole[]> = {
  dashboard: ["ct-admin", "coe-admin", "user"],
  users: ["ct-admin", "coe-admin", "user"],
  groups: ["ct-admin", "coe-admin"],
  projects: ["ct-admin", "coe-admin", "user"],
  datazone: ["ct-admin", "coe-admin", "user"],
  audit: ["ct-admin"],
};

export const canAccess = (role: UserRole, access: AccessKey) => accessMatrix[access].includes(role);

export const canManageGroups = (role: UserRole) => role === "ct-admin" || role === "coe-admin";
