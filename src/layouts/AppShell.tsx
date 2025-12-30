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
          <main className="flex-1 bg-[radial-gradient(circle_at_top,_rgba(47,213,160,0.08),_transparent_55%),radial-gradient(circle_at_bottom,_rgba(74,168,255,0.1),_transparent_50%)] px-8 py-6">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
