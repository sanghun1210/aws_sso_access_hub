import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Moon, Sun, Bell } from "lucide-react";
import { startLogin } from "../auth";
import { useTheme } from "../hooks/useTheme";
import ProfileDropdown from "./ProfileDropdown";
import type { UserProfile } from "../auth";
import type { UserRole } from "../access";

interface TopBarProps {
  isAuthenticated: boolean;
  profile: UserProfile | null;
  role: UserRole;
}

export default function TopBar({ isAuthenticated, profile, role }: TopBarProps) {
  const { t, i18n } = useTranslation();
  const { resolvedTheme, toggleTheme } = useTheme();
  const [profileOpen, setProfileOpen] = useState(false);

  const toggleLocale = () => {
    i18n.changeLanguage(i18n.language === "ko" ? "en" : "ko");
  };

  return (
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
          {resolvedTheme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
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
        {isAuthenticated ? (
          <ProfileDropdown
            profile={profile}
            role={role}
            isOpen={profileOpen}
            onToggle={() => setProfileOpen((prev) => !prev)}
            onClose={() => setProfileOpen(false)}
          />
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
  );
}
