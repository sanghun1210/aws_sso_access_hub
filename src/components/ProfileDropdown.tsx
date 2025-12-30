import { useRef, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { logout } from "../auth";
import type { UserProfile } from "../auth";
import type { UserRole } from "../access";

interface ProfileDropdownProps {
  profile: UserProfile | null;
  role: UserRole;
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
}

export default function ProfileDropdown({
  profile,
  role,
  isOpen,
  onToggle,
  onClose,
}: ProfileDropdownProps) {
  const { t } = useTranslation();
  const profileRef = useRef<HTMLDivElement | null>(null);
  const groupsStatus = profile?.groupsStatus ?? "missing";
  const roleLabel =
    role === "ct-admin"
      ? t("profile.roleCtAdmin")
      : role === "coe-admin"
        ? t("profile.roleCoeAdmin")
        : t("profile.roleUser");

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleClick = (event: PointerEvent) => {
      if (!profileRef.current) return;
      if (!profileRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    window.addEventListener("pointerdown", handleClick);
    return () => window.removeEventListener("pointerdown", handleClick);
  }, [isOpen, onClose]);

  return (
    <div className="relative" ref={profileRef}>
      <button
        onClick={onToggle}
        className="flex items-center gap-2 rounded-full border border-ink-700/70 px-3 py-1 text-xs text-ink-100/80 hover:text-ink-100"
        aria-haspopup="menu"
        aria-expanded={isOpen}
      >
        <span className="grid h-6 w-6 place-items-center rounded-full bg-mint-600 text-[10px] font-semibold text-ink-900">
          {(profile?.email ?? profile?.username ?? "U").slice(0, 1).toUpperCase()}
        </span>
        <span className="max-w-[160px] truncate text-left">
          {profile?.email || profile?.username || "사용자"}
        </span>
      </button>
      {isOpen ? (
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
              {groupsStatus === "loaded" && profile ? (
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
              onClose();
            }}
            className="mt-4 w-full rounded-xl border border-ink-700/70 px-3 py-2 text-xs text-ink-100/80 hover:text-ink-100"
          >
            {t("common.signOut")}
          </button>
        </div>
      ) : null}
    </div>
  );
}
