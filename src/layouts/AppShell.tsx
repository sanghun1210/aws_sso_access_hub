import { Outlet } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import Sidebar from "../components/Sidebar";
import TopBar from "../components/TopBar";

export default function AppShell() {
  const { isAuthenticated, profile, role } = useAuth();

  return (
    <div className="min-h-screen bg-ink-900 text-ink-100">
      <div className="relative flex">
        <Sidebar role={role} />
        <div className="flex min-h-screen flex-1 flex-col">
          <TopBar isAuthenticated={isAuthenticated} profile={profile} role={role} />
          <main className="flex-1 bg-gradient-to-br from-indigo-500/5 via-transparent to-sky-500/5 px-10 py-8">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
