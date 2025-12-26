import { Navigate, Route, Routes } from "react-router-dom";
import AppShell from "./layouts/AppShell";
import Dashboard from "./pages/Dashboard";
import UserDirectory from "./pages/UserDirectory";
import GroupDirectory from "./pages/GroupDirectory";
import ProjectDirectory from "./pages/ProjectDirectory";
import AuditLog from "./pages/AuditLog";
import AuthCallback from "./pages/AuthCallback";

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/users" element={<UserDirectory />} />
        <Route path="/groups" element={<GroupDirectory />} />
        <Route path="/projects" element={<ProjectDirectory />} />
        <Route path="/audit" element={<AuditLog />} />
        <Route path="/auth/callback" element={<AuthCallback />} />
      </Route>
    </Routes>
  );
}
