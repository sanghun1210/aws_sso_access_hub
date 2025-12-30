import { Navigate, Route, Routes } from "react-router-dom";
import type { ReactElement } from "react";
import AppShell from "./layouts/AppShell";
import Dashboard from "./pages/Dashboard";
import UserDirectory from "./pages/UserDirectory";
import GroupDirectory from "./pages/GroupDirectory";
import ProjectDirectory from "./pages/ProjectDirectory";
import DataZoneProjects from "./pages/DataZoneProjects";
import AuditLog from "./pages/AuditLog";
import AuthCallback from "./pages/AuthCallback";
import { canAccess, getUserRole } from "./access";
import type { AccessKey } from "./access";

type AccessRouteProps = {
  access: AccessKey;
  element: ReactElement;
};

function AccessRoute({ access, element }: AccessRouteProps) {
  const role = getUserRole();
  if (!canAccess(role, access)) {
    return <Navigate to="/dashboard" replace />;
  }
  return element;
}

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/users" element={<UserDirectory />} />
        <Route path="/groups" element={<AccessRoute access="groups" element={<GroupDirectory />} />} />
        <Route path="/projects" element={<ProjectDirectory />} />
        <Route path="/datazone" element={<DataZoneProjects />} />
        <Route path="/audit" element={<AccessRoute access="audit" element={<AuditLog />} />} />
        <Route path="/auth/callback" element={<AuthCallback />} />
      </Route>
    </Routes>
  );
}
