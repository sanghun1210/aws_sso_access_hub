import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import DataTable from "../components/DataTable";
import DetailPanel from "../components/DetailPanel";
import SearchBar from "../components/SearchBar";
import { fetchGroups, fetchUsers } from "../api";
import { canManageGroups, getUserRole } from "../access";
import { startLogin } from "../auth";
import ErrorState from "../components/ErrorState";
import { isUnauthorizedError } from "../api/client";
import LoadingState from "../components/LoadingState";
import { useFilteredData } from "../hooks/useFilteredData";

type GroupRow = {
  id: string;
  name: string;
  affiliate: string;
  projectId: string;
  members: number;
};

type Group = {
  id: string;
  name: string;
  affiliate: string;
  projectId: string;
  members?: number;
  memberCount?: number;
  description?: string;
};

type Member = {
  id: string;
  userName?: string;
  displayName?: string;
  name?: string;
  email: string;
  groups?: string[];
};

const affiliateFilters = ["all", "hds", "pap", "tec"] as const;

export default function GroupDirectory() {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const [affiliate, setAffiliate] = useState("all");
  const {
    data: groups = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery<Group[]>({
    queryKey: ["groups"],
    queryFn: fetchGroups,
  });
  const {
    data: users = [],
    isLoading: isUsersLoading,
    isError: isUsersError,
  } = useQuery<Member[]>({
    queryKey: ["users"],
    queryFn: fetchUsers,
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const canManage = canManageGroups(getUserRole());
  const unauthorized = isUnauthorizedError(error);

  useEffect(() => {
    if (!selectedId && groups.length > 0) {
      setSelectedId(groups[0].id);
    }
  }, [groups, selectedId]);

  // useFilteredData 훅으로 텍스트 검색 필터링
  const filteredByQuery = useFilteredData(groups, query, ["name", "projectId", "affiliate"]);

  const rows: GroupRow[] = useMemo(() => {
    return filteredByQuery
      .filter((group) => (affiliate === "all" ? true : group.affiliate === affiliate))
      .map((group) => ({
        id: group.id,
        name: group.name,
        affiliate: group.affiliate.toUpperCase(),
        projectId: group.projectId,
        members: group.members ?? group.memberCount ?? 0,
      }));
  }, [affiliate, filteredByQuery]);

  const selected = groups.find((group) => group.id === selectedId) ?? groups[0];
  const membersForSelected = useMemo(() => {
    if (!selected) return [];
    return users.filter((user) => (user.groups ?? []).includes(selected.name));
  }, [selected, users]);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <section className="flex items-start justify-between">
          <div>
            <p className="text-sm text-ink-100/80">{t("groups.eyebrow")}</p>
            <h1 className="font-display text-3xl">{t("groups.title")}</h1>
            <p className="mt-2 text-sm text-ink-100/80">{t("groups.subtitle")}</p>
          </div>
          {canManage ? (
            <button className="rounded-2xl bg-mint-600 px-4 py-2 text-sm font-semibold text-ink-900 shadow-soft hover:bg-mint-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint-500/60">
              {t("groups.create")}
            </button>
          ) : null}
        </section>
        <LoadingState title={t("common.loading")} description={t("common.loadingHint")} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="flex items-start justify-between">
        <div>
          <p className="text-sm text-ink-100/80">{t("groups.eyebrow")}</p>
          <h1 className="font-display text-3xl">{t("groups.title")}</h1>
          <p className="mt-2 text-sm text-ink-100/80">{t("groups.subtitle")}</p>
        </div>
        {canManage ? (
          <button className="rounded-2xl bg-mint-600 px-4 py-2 text-sm font-semibold text-ink-900 shadow-soft hover:bg-mint-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint-500/60">
            {t("groups.create")}
          </button>
        ) : null}
      </section>

      {isError ? (
        <ErrorState
          title={unauthorized ? t("errors.unauthorizedTitle") : t("errors.fetchTitle")}
          description={unauthorized ? t("errors.unauthorizedDescription") : t("errors.fetchDescription")}
          onRetry={() => refetch()}
          onLogin={() => startLogin()}
          showLogin={unauthorized}
          retryLabel={t("errors.retry")}
          loginLabel={t("errors.signIn")}
        />
      ) : (
        <>
          <SearchBar
            value={query}
            onChange={setQuery}
            placeholder={t("groups.searchPlaceholder")}
            filters={
              <div className="flex items-center gap-2">
                {affiliateFilters.map((item) => (
                  <button
                    key={item}
                    onClick={() => setAffiliate(item)}
                    className={[
                      "rounded-full border px-3 py-1 text-xs uppercase",
                      affiliate === item
                        ? "border-mint-500 bg-mint-600 text-ink-900"
                        : "border-ink-700/70 text-ink-100/80",
                    ].join(" ")}
                  >
                    {item}
                  </button>
                ))}
              </div>
            }
          />

          <section className="grid gap-6 lg:grid-cols-[1.3fr,1fr]">
            <div>
              <DataTable
                columns={[
                  { key: "name", label: t("columns.group") },
                  { key: "projectId", label: t("columns.project") },
                  { key: "members", label: t("columns.members") },
                  { key: "affiliate", label: t("columns.affiliate") },
                ]}
                rows={rows}
                selectedId={selected?.id}
                onSelect={(row) => setSelectedId(row.id)}
                emptyMessage={t("table.empty")}
              />
            </div>
            {selected ? (
              <DetailPanel title={selected.name} subtitle={selected.description}>
                <div className="rounded-2xl border border-ink-700/60 bg-ink-900/60 p-4">
                  <p className="text-xs uppercase tracking-[0.3em] text-ink-100/80">{t("groups.info")}</p>
                  <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-ink-100/80">{t("columns.affiliate")}</p>
                      <p>{selected.affiliate.toUpperCase()}</p>
                    </div>
                    <div>
                      <p className="text-ink-100/80">{t("groups.project")}</p>
                      <p>{selected.projectId}</p>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-ink-700/60 bg-ink-900/60 p-4">
                  <p className="text-xs uppercase tracking-[0.3em] text-ink-100/80">{t("groups.members")}</p>
                  <p className="mt-2 text-sm text-ink-100/80">
                    {t("groups.membersHint")} · {selected.members}
                  </p>
                  {isUsersLoading ? (
                    <p className="mt-3 text-sm text-ink-100/80">{t("common.loading")}</p>
                  ) : isUsersError ? (
                    <p className="mt-3 text-sm text-ink-100/80">{t("groups.membersUnavailable")}</p>
                  ) : membersForSelected.length === 0 ? (
                    <p className="mt-3 text-sm text-ink-100/80">{t("groups.membersEmpty")}</p>
                  ) : (
                    <div className="mt-3 space-y-2 text-sm">
                      {membersForSelected.map((member) => {
                        const label =
                          member.displayName ?? member.userName ?? member.name ?? member.email ?? "";
                        return (
                          <div key={member.id} className="rounded-xl border border-ink-700/70 px-3 py-2">
                            <p>{label}</p>
                            <p className="text-xs text-ink-100/80">{member.email}</p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  {canManage ? (
                    <button className="mt-3 rounded-xl border border-ink-700/70 px-3 py-2 text-xs text-ink-100/80">
                      {t("groups.addMember")}
                    </button>
                  ) : null}
                </div>

                <div className="rounded-2xl border border-ink-700/60 bg-ink-900/60 p-4">
                  <p className="text-xs uppercase tracking-[0.3em] text-ink-100/80">{t("groups.relations")}</p>
                  <p className="mt-2 text-sm text-ink-100/80">{t("groups.relationsHint")}</p>
                </div>
              </DetailPanel>
            ) : null}
          </section>
        </>
      )}
    </div>
  );
}
