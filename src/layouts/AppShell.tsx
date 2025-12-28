import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  LayoutDashboard,
  Users,
  UserCircle2,
  Boxes,
  ClipboardCheck,
  Bell,
  ChevronRight,
  Moon,
  Sun,
} from "lucide-react";
import { getUserProfile, handleAuthCallback, isAuthenticated, logout, startLogin } from "../auth";
import type { LucideIcon } from "lucide-react";
import { canAccess, getRoleFromProfile } from "../access";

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

const THEME_KEY = "dap-theme";

type ThemeMode = "light" | "dark" | "system";

const resolveTheme = (mode: ThemeMode) => {
  if (mode === "system") {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  return mode;
};

export default function AppShell() {
  const { t, i18n } = useTranslation();
  const [mode, setMode] = useState<ThemeMode>("system");
  const [authed, setAuthed] = useState(isAuthenticated());
  const [profileOpen, setProfileOpen] = useState(false);
  const [profile, setProfile] = useState(getUserProfile());
  const profileRef = useRef<HTMLDivElement | null>(null);
  const location = useLocation();
  const groupsStatus = profile?.groupsStatus ?? "missing";
  const role = getRoleFromProfile(profile);
  const roleLabel =
    role === "ct-admin"
      ? t("profile.roleCtAdmin")
      : role === "coe-admin"
        ? t("profile.roleCoeAdmin")
        : t("profile.roleUser");

  useEffect(() => {
    const stored = localStorage.getItem(THEME_KEY) as ThemeMode | null;
    if (stored) {
      setMode(stored);
    }
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const applyTheme = (theme: "light" | "dark") => {
      if (theme === "light") {
        root.classList.add("theme-light");
      } else {
        root.classList.remove("theme-light");
      }
    };

    const theme = resolveTheme(mode);
    applyTheme(theme);
    localStorage.setItem(THEME_KEY, mode);

    if (mode === "system") {
      const media = window.matchMedia("(prefers-color-scheme: dark)");
      const handler = () => applyTheme(media.matches ? "dark" : "light");
      media.addEventListener("change", handler);
      return () => media.removeEventListener("change", handler);
    }

    return undefined;
  }, [mode]);

  useEffect(() => {
    setAuthed(isAuthenticated());
    setProfile(getUserProfile());
  }, [location.pathname]);

  useEffect(() => {
    const onStorage = () => {
      setAuthed(isAuthenticated());
      setProfile(getUserProfile());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!profileOpen) return undefined;
    const handleClick = (event: PointerEvent) => {
      if (!profileRef.current) return;
      if (!profileRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    };
    window.addEventListener("pointerdown", handleClick);
    return () => window.removeEventListener("pointerdown", handleClick);
  }, [profileOpen]);

  const toggleTheme = () => {
    setMode((prev) => {
      if (prev === "system") return "light";
      if (prev === "light") return "dark";
      return "system";
    });
  };

  const toggleLocale = () => {
    i18n.changeLanguage(i18n.language === "ko" ? "en" : "ko");
  };

  return (
    <div className="min-h-screen bg-ink-900 text-ink-100">
      <div className="relative flex">
        <aside className="w-72 border-r border-ink-700/60 bg-gradient-to-b from-ink-900 via-ink-900 to-ink-800/95">
          <div className="px-6 py-6">
            <div className="flex items-center gap-3">
              <div className="grid h-11 w-11 place-items-center rounded-2xl bg-mint-600 text-ink-900 font-display text-lg">DH</div>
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
        <div className="flex min-h-screen flex-1 flex-col">
          <header className="sticky top-0 z-10 flex items-center justify-between border-b border-ink-700/60 bg-ink-900/90 px-8 py-4 backdrop-blur">
            <div>
              <p className="text-sm text-ink-100/80">{t("header.subtitle")}</p>
              <p className="font-display text-xl">{t("header.title")}</p>
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={toggleTheme}
                className="rounded-full border border-ink-700/70 p-2 text-ink-100/80 hover:text-ink-100"
                aria-label={t("common.toggleTheme")}
              >
                {resolveTheme(mode) === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
              <button
                onClick={toggleLocale}
                className="rounded-full border border-ink-700/70 px-3 py-1 text-xs text-ink-100/80 hover:text-ink-100"
                aria-label={t("common.toggleLanguage")}
              >
                {i18n.language === "ko" ? "KO" : "EN"}
              </button>
              <button className="rounded-full border border-ink-700/70 p-2 text-ink-100/80 hover:text-ink-100">
                <Bell className="h-4 w-4" />
              </button>
              {authed ? (
                <div className="relative" ref={profileRef}>
                  <button
                    onClick={() => setProfileOpen((prev) => !prev)}
                    className="flex items-center gap-2 rounded-full border border-ink-700/70 px-3 py-1 text-xs text-ink-100/80 hover:text-ink-100"
                    aria-haspopup="menu"
                    aria-expanded={profileOpen}
                  >
                    <span className="grid h-6 w-6 place-items-center rounded-full bg-mint-600 text-[10px] font-semibold text-ink-900">
                      {(profile?.email ?? profile?.username ?? "U").slice(0, 1).toUpperCase()}
                    </span>
                    <span className="max-w-[160px] truncate text-left">
                      {profile?.email || profile?.username || "사용자"}
                    </span>
                  </button>
                  {profileOpen ? (
                    <div className="absolute right-0 mt-3 w-72 rounded-2xl border border-ink-700/60 bg-ink-900/95 p-4 shadow-soft">
                      <div className="text-sm font-semibold text-ink-100">
                        {profile?.email || profile?.username || "사용자"}
                      </div>
                      <div className="mt-1 text-xs text-ink-300">
                        {profile?.username ? `@${profile.username}` : "계정 정보 없음"}
                      </div>
                      <div className="mt-3 flex items-center justify-between rounded-xl border border-ink-700/60 bg-ink-800/60 px-3 py-2 text-xs">
                        <span className="text-ink-400">{t("profile.roleLabel")}</span>
                        <span className="text-ink-100">{roleLabel}</span>
                      </div>
                      <div className="mt-4">
                        <p className="text-[11px] uppercase tracking-[0.18em] text-ink-400">
                          {t("profile.groupsTitle")}
                        </p>
                        <div className="mt-2 space-y-1">
                          {groupsStatus === "loaded" ? (
                            profile.groups.slice(0, 4).map((group) => (
                              <div
                                key={group}
                                className="rounded-lg border border-ink-700/50 bg-ink-800/60 px-2 py-1 text-xs text-ink-100/80"
                              >
                                {group}
                              </div>
                            ))
                          ) : (
                            <div className="text-xs text-ink-400">
                              {groupsStatus === "missing" ? t("profile.groupsMissing") : t("profile.groupsEmpty")}
                            </div>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          logout();
                          setAuthed(false);
                          setProfileOpen(false);
                        }}
                        className="mt-4 w-full rounded-xl border border-ink-700/70 px-3 py-2 text-xs text-ink-100/80 hover:text-ink-100"
                      >
                        {t("common.signOut")}
                      </button>
                    </div>
                  ) : null}
                </div>
              ) : (
                <button
                  onClick={() => startLogin()}
                  className="rounded-full border border-ink-700/70 px-3 py-1 text-xs text-ink-100/80 hover:text-ink-100"
                >
                  {t("common.signIn")}
                </button>
              )}
            </div>
          </header>
          <main className="flex-1 bg-[radial-gradient(circle_at_top,_rgba(47,213,160,0.08),_transparent_55%),radial-gradient(circle_at_bottom,_rgba(74,168,255,0.1),_transparent_50%)] px-8 py-6">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
