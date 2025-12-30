import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useInfiniteQuery } from "@tanstack/react-query";
import DataTable from "../components/DataTable";
import DetailPanel from "../components/DetailPanel";
import SearchBar from "../components/SearchBar";
import { fetchUsersAll, fetchUsersPage } from "../api";
import { startLogin } from "../auth";
import ErrorState from "../components/ErrorState";
import { isUnauthorizedError } from "../api/client";
import LoadingState from "../components/LoadingState";
import { useFilteredData } from "../hooks/useFilteredData";

type User = {
  id: string;
  userName?: string;
  displayName?: string;
  name?: string;
  email: string;
  status: string;
  affiliate?: string;
  groups?: string[];
  projects?: string[];
};

type UserRow = {
  id: string;
  affiliate?: string;
  userName: string;
  displayName: string;
  email: string;
};

type UserTableRow = Omit<UserRow, "affiliate"> & {
  affiliate: ReactNode;
};

const affiliateStyles: Record<string, { label: string; className: string }> = {
  hds: {
    label: "HDS",
    className: "bg-fuchsia-300 text-slate-900 ring-1 ring-slate-900/10",
  },
  pap: {
    label: "PAP",
    className: "bg-cyan-300 text-slate-900 ring-1 ring-slate-900/10",
  },
  tec: {
    label: "TEC",
    className: "bg-lime-300 text-slate-900 ring-1 ring-slate-900/10",
  },
  pns: {
    label: "PNS",
    className: "bg-amber-300 text-slate-900 ring-1 ring-slate-900/10",
  },
  lgs: {
    label: "LGS",
    className: "bg-violet-300 text-slate-900 ring-1 ring-slate-900/10",
  },
};

export default function UserDirectory() {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const isSearchActive = query.trim().length > 0;
  const {
    data,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ["users", isSearchActive ? "search" : "list"],
    queryFn: ({ pageParam }: { pageParam: string | undefined }) => {
      if (isSearchActive) {
        if (pageParam) {
          return Promise.resolve({ items: [], nextToken: undefined });
        }
        return fetchUsersAll();
      }
      return fetchUsersPage({ nextToken: pageParam });
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage: { items: User[]; nextToken: string | undefined }) =>
      lastPage.nextToken ?? undefined,
    placeholderData: (previous) => previous,
  });
  const users = useMemo(() => data?.pages.flatMap((page) => page.items) ?? [], [data]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const unauthorized = isUnauthorizedError(error);

  useEffect(() => {
    setSelectedId(null);
  }, [query]);

  useEffect(() => {
    if (!selectedId && users.length > 0) {
      setSelectedId(users[0].id);
    }
  }, [selectedId, users]);

  // useFilteredData 훅으로 필터링
  const filtered = useFilteredData(users, query, ["userName", "displayName", "name", "email"]);

  const rows: UserRow[] = useMemo(() => {
    return filtered.map((user) => ({
      id: user.id,
      affiliate: user.affiliate,
      userName: user.userName ?? user.name ?? "",
      displayName: user.displayName ?? user.name ?? user.userName ?? "",
      email: user.email ?? "",
    }));
  }, [filtered]);

  const selected = users.find((user) => user.id === selectedId) ?? users[0];

  const isInitialLoading = isLoading && users.length === 0;

  return (
    <div className="space-y-6">
      <section className="flex items-start justify-between">
        <div>
          <p className="text-sm text-ink-100/80">{t("users.eyebrow")}</p>
          <h1 className="font-display text-3xl">{t("users.title")}</h1>
          <p className="mt-2 text-sm text-ink-100/80">{t("users.subtitle")}</p>
        </div>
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
          <SearchBar value={query} onChange={setQuery} placeholder={t("users.searchPlaceholder")} />

          <section className="grid gap-6 lg:grid-cols-[1.3fr,1fr]">
            <div>
              {isInitialLoading ? (
                <LoadingState title={t("common.loading")} description={t("common.loadingHint")} />
              ) : (
                <>
                  <DataTable
                    columns={[
                      { key: "userName", label: t("columns.userName") },
                      { key: "displayName", label: t("columns.displayName") },
                      { key: "affiliate", label: t("columns.affiliate") },
                      { key: "email", label: t("columns.email") },
                    ]}
                    rows={rows.map((row): UserTableRow => {
                      const key = row.affiliate?.toLowerCase() ?? "";
                      const styles = affiliateStyles[key] ?? {
                        label: row.affiliate?.toUpperCase() ?? "N/A",
                        className: "bg-ink-700/80 text-ink-100",
                      };
                      return {
                        ...row,
                        affiliate: (
                          <span className={`inline-flex items-center rounded-full px-3 py-1 text-[11px] font-semibold ${styles.className}`}>
                            {styles.label}
                          </span>
                        ),
                      };
                    })}
                    selectedId={selected?.id}
                    onSelect={(row) => setSelectedId(row.id)}
                    emptyMessage={isFetching ? t("common.loading") : t("table.empty")}
                  />
                  {!isSearchActive && hasNextPage ? (
                    <div className="mt-4 flex justify-center">
                      <button
                        onClick={() => fetchNextPage()}
                        disabled={isFetchingNextPage}
                        className="rounded-xl border border-ink-700/70 px-4 py-2 text-xs text-ink-100/80 hover:text-ink-100 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {isFetchingNextPage ? t("common.loading") : t("common.loadMore")}
                      </button>
                    </div>
                  ) : null}
                </>
              )}
            </div>
            {selected ? (
              <DetailPanel
                title={selected.displayName ?? selected.userName ?? selected.email}
                subtitle={selected.userName ?? selected.email}
              >
                <div className="grid gap-4">
                  <div className="rounded-2xl border border-ink-700/60 bg-ink-900/60 p-4">
                    <p className="text-xs uppercase tracking-[0.3em] text-ink-100/80">{t("users.basic")}</p>
                    <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-ink-100/80">{t("users.email")}</p>
                        <p>{selected.email}</p>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-ink-700/60 bg-ink-900/60 p-4">
                    <p className="text-xs uppercase tracking-[0.3em] text-ink-100/80">{t("users.groups")}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {(selected.groups ?? []).map((group) => (
                        <span key={group} className="rounded-full border border-ink-700/70 px-3 py-1 text-xs">
                          {group}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-ink-700/60 bg-ink-900/60 p-4">
                    <p className="text-xs uppercase tracking-[0.3em] text-ink-100/80">{t("users.projects")}</p>
                    <div className="mt-3 space-y-2 text-sm">
                      {(selected.projects ?? []).map((project) => (
                        <div key={project} className="rounded-xl border border-ink-700/70 px-3 py-2">
                          {project}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </DetailPanel>
            ) : null}
          </section>
        </>
      )}
    </div>
  );
}
