import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { handleAuthCallback } from "../auth";

export default function AuthCallback() {
  const navigate = useNavigate();
  const { t } = useTranslation();

  useEffect(() => {
    handleAuthCallback()
      .then(() => navigate("/dashboard", { replace: true }))
      .catch(() => navigate("/dashboard", { replace: true }));
  }, [navigate]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center rounded-3xl border border-ink-700/60 bg-ink-800/60 p-8 text-center">
      <div>
        <p className="text-sm text-ink-100/80">{t("auth.processing")}</p>
        <p className="mt-2 font-display text-2xl">{t("auth.redirecting")}</p>
      </div>
    </div>
  );
}
