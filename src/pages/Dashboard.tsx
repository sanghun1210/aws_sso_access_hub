import { BarChart3, ShieldCheck, Users } from "lucide-react";
import { useTranslation } from "react-i18next";
import DataTable from "../components/DataTable";
import StatCard from "../components/StatCard";
import { dashboardStats } from "../data/mock";

type AffiliateRow = {
  id: string;
  affiliate: string;
  users: number;
  groups: number;
};

const affiliateRows: AffiliateRow[] = dashboardStats.affiliateBreakdown.map((item) => ({
  id: item.affiliateCode,
  affiliate: item.affiliateCode.toUpperCase(),
  users: item.users,
  groups: item.groups,
}));

export default function Dashboard() {
  const { t } = useTranslation();

  return (
    <div className="space-y-6">
      <section className="flex items-start justify-between">
        <div>
          <p className="text-sm text-ink-200">{t("dashboard.eyebrow")}</p>
          <h1 className="font-display text-3xl">{t("dashboard.title")}</h1>
          <p className="mt-2 text-sm text-ink-200">{t("dashboard.subtitle")}</p>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <StatCard
          label={t("dashboard.totalUsers")}
          value={dashboardStats.userCount.toLocaleString()}
          trend={t("dashboard.trendUsers")}
          icon={<Users className="h-4 w-4 text-mint-200" />}
        />
        <StatCard
          label={t("dashboard.totalGroups")}
          value={dashboardStats.groupCount.toLocaleString()}
          trend={t("dashboard.trendGroups")}
          icon={<ShieldCheck className="h-4 w-4 text-amber-200" />}
        />
        <StatCard
          label={t("dashboard.totalProjects")}
          value={dashboardStats.projectCount.toLocaleString()}
          trend={t("dashboard.trendProjects")}
          icon={<BarChart3 className="h-4 w-4 text-sky-200" />}
        />
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-3xl border border-ink-700/60 bg-ink-800/70 p-5 shadow-soft">
          <p className="text-xs uppercase tracking-[0.3em] text-ink-200">{t("dashboard.weeklyChanges")}</p>
          <p className="mt-4 font-display text-3xl">{dashboardStats.weeklyChanges}</p>
          <p className="text-xs text-ink-200">{t("dashboard.weeklyChangesHint")}</p>
        </div>
        <div className="rounded-3xl border border-ink-700/60 bg-ink-800/70 p-5 shadow-soft">
          <p className="text-xs uppercase tracking-[0.3em] text-ink-200">{t("dashboard.weeklyNewGroups")}</p>
          <p className="mt-4 font-display text-3xl">{dashboardStats.weeklyNewGroups}</p>
          <p className="text-xs text-ink-200">{t("dashboard.weeklyNewGroupsHint")}</p>
        </div>
        <div className="rounded-3xl border border-ink-700/60 bg-ink-800/70 p-5 shadow-soft">
          <p className="text-xs uppercase tracking-[0.3em] text-ink-200">{t("dashboard.failedAudits")}</p>
          <p className="mt-4 font-display text-3xl text-amber-200">{dashboardStats.failedAudits}</p>
          <p className="text-xs text-ink-200">{t("dashboard.failedAuditsHint")}</p>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-[2fr,3fr]">
        <div className="rounded-3xl border border-ink-700/60 bg-ink-800/70 p-6 shadow-soft">
          <p className="font-display text-xl">{t("dashboard.affiliateSnapshot")}</p>
          <p className="text-sm text-ink-200">{t("dashboard.affiliateSnapshotHint")}</p>
          <div className="mt-5 space-y-3">
            {dashboardStats.affiliateBreakdown.map((item) => (
              <div key={item.affiliateCode} className="rounded-2xl border border-ink-700/60 bg-ink-900/60 p-4">
                <div className="flex items-center justify-between">
                  <p className="font-display text-lg">{item.affiliateCode.toUpperCase()}</p>
                  <p className="text-xs text-ink-200">Users {item.users}</p>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-ink-700/60">
                  <div
                    className="h-full rounded-full bg-mint-500"
                    style={{ width: `${Math.min(100, item.users / 7)}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-ink-200">Groups {item.groups}</p>
              </div>
            ))}
          </div>
        </div>

        <div>
          <p className="font-display text-xl">{t("dashboard.affiliateTable")}</p>
          <p className="text-sm text-ink-200">{t("dashboard.affiliateTableHint")}</p>
          <div className="mt-4">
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
        </div>
      </section>
    </div>
  );
}
