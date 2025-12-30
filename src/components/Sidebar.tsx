import { NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  LayoutDashboard,
  Users,
  UserCircle2,
  Boxes,
  Database,
  ClipboardCheck,
  ChevronRight,
} from "lucide-react";
import { canAccess } from "../access";
import type { UserRole } from "../access";
import type { LucideIcon } from "lucide-react";

type NavItem = {
  to: string;
  labelKey: string;
  icon: LucideIcon;
  access: Parameters<typeof canAccess>[1];
};

const navItems: NavItem[] = [
  { to: "/dashboard", labelKey: "nav.dashboard", icon: LayoutDashboard, access: "dashboard" },
  { to: "/users", labelKey: "nav.users", icon: UserCircle2, access: "users" },
  { to: "/groups", labelKey: "nav.groups", icon: Users, access: "groups" },
  { to: "/projects", labelKey: "nav.projects", icon: Boxes, access: "projects" },
  { to: "/datazone", labelKey: "nav.datazone", icon: Database, access: "datazone" },
  { to: "/audit", labelKey: "nav.audit", icon: ClipboardCheck, access: "audit" },
];

interface SidebarProps {
  role: UserRole;
}

export default function Sidebar({ role }: SidebarProps) {
  const { t } = useTranslation();

  return (
    <aside className="w-72 border-r border-ink-700/60 bg-gradient-to-b from-ink-800 via-ink-800 to-ink-900 backdrop-blur-sm shadow-lg dark:from-ink-900 dark:via-ink-900 dark:to-ink-800/95">
      <div className="px-6 py-7">
        <div className="group flex items-center gap-3 cursor-default">
          <div className="relative">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-indigo-600 to-indigo-500 text-white font-display text-lg shadow-glow-indigo transition-all duration-300 group-hover:shadow-glow-indigo group-hover:scale-105">
              DH
            </div>
            <div className="absolute inset-0 rounded-2xl bg-indigo-600/20 blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          </div>
          <div>
            <p className="font-display text-lg font-semibold text-ink-100">DAP Access Hub</p>
            <p className="text-xs text-ink-200">SSO Console · MVP</p>
          </div>
        </div>
      </div>
      <nav className="px-4 pb-6">
        <p className="px-3 text-xs uppercase tracking-[0.25em] text-ink-200/90 font-semibold">{t("common.navigate")}</p>
        <div className="mt-3 h-px bg-gradient-to-r from-transparent via-ink-700/70 to-transparent" />
        <div className="mt-5 space-y-1.5">
          {navItems.filter((item) => canAccess(role, item.access)).map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  [
                    "group relative flex items-center justify-between rounded-xl px-3.5 py-3 text-sm font-semibold transition-all duration-200",
                    isActive
                      ? "bg-gradient-to-r from-indigo-600/20 to-transparent text-ink-100 shadow-[inset_3px_0_0_rgb(var(--indigo-500))] dark:from-indigo-600/15"
                      : "text-ink-200 hover:bg-ink-700/40 hover:text-ink-100 hover:shadow-[inset_3px_0_0_rgba(99,102,241,0.4)] dark:hover:bg-ink-800/90",
                  ].join(" ")
                }
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 transition-transform duration-200 group-hover:scale-110" />
                  {t(item.labelKey)}
                </span>
                <ChevronRight className="h-4 w-4 opacity-0 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0.5" />
              </NavLink>
            );
          })}
        </div>
      </nav>
    </aside>
  );
}
