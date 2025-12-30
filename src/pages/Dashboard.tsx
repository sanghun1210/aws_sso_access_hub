import { BarChart3, ShieldCheck, Users } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import DataTable from "../components/DataTable";
import StatCard from "../components/StatCard";
import { fetchDashboard } from "../api";
import { startLogin } from "../auth";
import ErrorState from "../components/ErrorState";
import { isUnauthorizedError } from "../api/client";
import LoadingState from "../components/LoadingState";

type AffiliateRow = {
  id: string;
  affiliate: string;
  users: number;
  groups: number;
};

export default function Dashboard() {
  const { t } = useTranslation();
  const {
    data: dashboardStats,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["dashboard"],
    queryFn: fetchDashboard,
  });
  const unauthorized = isUnauthorizedError(error);

  if (isLoading) {
    return (
      <div className="space-y-8 animate-fade-in">
        <section className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-indigo-600 dark:text-indigo-200 uppercase tracking-wider">{t("dashboard.eyebrow")}</p>
            <h1 className="font-display text-4xl font-semibold mt-1.5 tracking-tight">{t("dashboard.title")}</h1>
            <p className="mt-3 text-sm text-ink-100/70 max-w-2xl">{t("dashboard.subtitle")}</p>
          </div>
        </section>
        <LoadingState title={t("common.loading")} description={t("common.loadingHint")} variant="dashboard" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="space-y-8 animate-fade-in">
        <section className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-indigo-600 dark:text-indigo-200 uppercase tracking-wider">{t("dashboard.eyebrow")}</p>
            <h1 className="font-display text-4xl font-semibold mt-1.5 tracking-tight">{t("dashboard.title")}</h1>
            <p className="mt-3 text-sm text-ink-100/70 max-w-2xl">{t("dashboard.subtitle")}</p>
          </div>
        </section>
        <ErrorState
          title={unauthorized ? t("errors.unauthorizedTitle") : t("errors.fetchTitle")}
          description={unauthorized ? t("errors.unauthorizedDescription") : t("errors.fetchDescription")}
          onRetry={() => refetch()}
          onLogin={() => startLogin()}
          showLogin={unauthorized}
          retryLabel={t("errors.retry")}
          loginLabel={t("errors.signIn")}
        />
      </div>
    );
  }

  const affiliateRows: AffiliateRow[] =
    dashboardStats?.affiliateBreakdown.map((item) => ({
      id: item.affiliateCode,
      affiliate: item.affiliateCode.toUpperCase(),
      users: item.users,
      groups: item.groups,
    })) ?? [];

  return (
    <div className="space-y-8 animate-fade-in">
      <section className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-indigo-600 dark:text-indigo-200 uppercase tracking-wider">{t("dashboard.eyebrow")}</p>
          <h1 className="font-display text-4xl font-semibold mt-1.5 tracking-tight">{t("dashboard.title")}</h1>
          <p className="mt-3 text-sm text-ink-100/70 max-w-2xl">{t("dashboard.subtitle")}</p>
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-3">
        <StatCard
          label={t("dashboard.totalUsers")}
          value={(dashboardStats?.userCount ?? 0).toLocaleString()}
          trend={t("dashboard.trendUsers")}
          icon={<Users className="h-5 w-5 text-indigo-600 dark:text-indigo-200" />}
          variant="indigo"
        />
        <StatCard
          label={t("dashboard.totalGroups")}
          value={(dashboardStats?.groupCount ?? 0).toLocaleString()}
          trend={t("dashboard.trendGroups")}
          icon={<ShieldCheck className="h-5 w-5 text-amber-500 dark:text-amber-200" />}
          variant="amber"
        />
        <StatCard
          label={t("dashboard.totalProjects")}
          value={(dashboardStats?.projectCount ?? 0).toLocaleString()}
          trend={t("dashboard.trendProjects")}
          icon={<BarChart3 className="h-5 w-5 text-sky-500 dark:text-sky-200" />}
          variant="sky"
        />
      </section>

      <section className="grid gap-5 lg:grid-cols-3">
        <div className="group relative overflow-hidden rounded-3xl border border-ink-700/60 bg-ink-800/70 p-6 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-600/5 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
          <div className="relative">
            <p className="text-xs uppercase tracking-[0.3em] text-ink-100/80 font-semibold">{t("dashboard.weeklyChanges")}</p>
            <p className="mt-5 font-display text-3xl tabular-nums tracking-tight">{dashboardStats?.weeklyChanges ?? 0}</p>
            <p className="mt-2 text-xs text-ink-100/70">{t("dashboard.weeklyChangesHint")}</p>
          </div>
        </div>
        <div className="group relative overflow-hidden rounded-3xl border border-ink-700/60 bg-ink-800/70 p-6 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
          <div className="absolute inset-0 bg-gradient-to-br from-sky-500/5 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
          <div className="relative">
            <p className="text-xs uppercase tracking-[0.3em] text-ink-100/80 font-semibold">{t("dashboard.weeklyNewGroups")}</p>
            <p className="mt-5 font-display text-3xl tabular-nums tracking-tight">{dashboardStats?.weeklyNewGroups ?? 0}</p>
            <p className="mt-2 text-xs text-ink-100/70">{t("dashboard.weeklyNewGroupsHint")}</p>
          </div>
        </div>
        <div className="group relative overflow-hidden rounded-3xl border border-amber-500/30 dark:border-amber-500/20 bg-ink-800/70 p-6 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
          <div className="absolute inset-0 bg-gradient-to-br from-amber-500/8 to-transparent dark:from-amber-500/5 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
          <div className="relative">
            <p className="text-xs uppercase tracking-[0.3em] text-ink-100/80 font-semibold">{t("dashboard.failedAudits")}</p>
            <p className="mt-5 font-display text-3xl tabular-nums tracking-tight text-amber-600 dark:text-amber-200">{dashboardStats?.failedAudits ?? 0}</p>
            <p className="mt-2 text-xs text-ink-100/70">{t("dashboard.failedAuditsHint")}</p>
          </div>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-[2fr,3fr]">
        <div className="rounded-3xl border border-ink-700/60 bg-ink-800/70 p-7 shadow-soft backdrop-blur-sm">
          <p className="font-display text-xl font-semibold">{t("dashboard.affiliateSnapshot")}</p>
          <p className="mt-1.5 text-sm text-ink-100/70">{t("dashboard.affiliateSnapshotHint")}</p>
          <div className="mt-6 space-y-3.5">
            {(dashboardStats?.affiliateBreakdown ?? []).map((item, index) => (
              <div
                key={item.affiliateCode}
                className="group rounded-2xl border border-ink-700/60 bg-gradient-to-br from-ink-900/80 to-ink-900/60 p-4 transition-all duration-300 hover:border-indigo-600/30 hover:shadow-lg animate-fade-in"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="flex items-center justify-between mb-2.5">
                  <p className="font-display text-lg font-semibold">{item.affiliateCode.toUpperCase()}</p>
                  <div className="flex items-center gap-2 text-xs text-ink-100/70">
                    <span className="font-medium">Users</span>
                    <span className="tabular-nums font-semibold text-indigo-600 dark:text-indigo-200">{item.users}</span>
                  </div>
                </div>
                <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-ink-700/40 dark:bg-ink-700/60">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-indigo-500 shadow-glow-indigo transition-all duration-500"
                    style={{ width: `${Math.min(100, (item.users / 7) * 100)}%` }}
                  />
                </div>
                <div className="mt-2.5 flex items-center gap-2 text-xs text-ink-100/70">
                  <span className="font-medium">Groups</span>
                  <span className="tabular-nums font-semibold text-sky-600 dark:text-sky-200">{item.groups}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <p className="font-display text-xl font-semibold">{t("dashboard.affiliateTable")}</p>
            <p className="mt-1.5 text-sm text-ink-100/70">{t("dashboard.affiliateTableHint")}</p>
          </div>
          <DataTable
            columns={[
              { key: "affiliate", label: t("columns.affiliate") },
              { key: "users", label: t("columns.users") },
              { key: "groups", label: t("columns.groups") },
            ]}
            rows={affiliateRows}
            emptyMessage={t("table.empty")}
          />
        </div>
      </section>
    </div>
  );
}
