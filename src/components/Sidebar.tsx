import { NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  LayoutDashboard,
  Users,
  UserCircle2,
  Boxes,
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
  { to: "/audit", labelKey: "nav.audit", icon: ClipboardCheck, access: "audit" },
];

interface SidebarProps {
  role: UserRole;
}

export default function Sidebar({ role }: SidebarProps) {
  const { t } = useTranslation();

  return (
    <aside className="w-72 border-r border-ink-700/60 bg-gradient-to-b from-ink-900 via-ink-900 to-ink-800/95">
      <div className="px-6 py-6">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-2xl bg-mint-600 text-ink-900 font-display text-lg">
            DH
          </div>
          <div>
            <p className="font-display text-lg">DAP Access Hub</p>
            <p className="text-xs text-ink-100/80">SSO Console · MVP</p>
          </div>
        </div>
      </div>
      <nav className="px-4">
        <p className="px-3 text-xs uppercase tracking-[0.2em] text-ink-100">{t("common.navigate")}</p>
        <div className="mt-3 h-px bg-ink-700/70" />
        <div className="mt-4 space-y-1">
          {navItems.filter((item) => canAccess(role, item.access)).map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  [
                    "group flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold transition",
                    isActive
                      ? "bg-ink-600/80 text-ink-100 shadow-soft"
                      : "text-ink-100 hover:bg-ink-800/90 hover:text-ink-100",
                  ].join(" ")
                }
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4" />
                  {t(item.labelKey)}
                </span>
                <ChevronRight className="h-4 w-4 opacity-0 transition group-hover:opacity-100" />
              </NavLink>
            );
          })}
        </div>
      </nav>
    </aside>
  );
}
