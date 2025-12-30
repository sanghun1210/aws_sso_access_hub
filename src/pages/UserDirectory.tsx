import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useInfiniteQuery } from "@tanstack/react-query";
import { User as UserIcon } from "lucide-react";
import DataTable from "../components/DataTable";
import DetailPanel from "../components/DetailPanel";
import SearchBar from "../components/SearchBar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/Tabs";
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
  user: ReactNode;
  affiliate: ReactNode;
  projects: ReactNode;
};

const affiliateStyles: Record<string, { label: string; className: string }> = {
  hds: {
    label: "HDS",
    className: "bg-ink-700/50 text-ink-100/70",
  },
  pap: {
    label: "PAP",
    className: "bg-ink-700/50 text-ink-100/70",
  },
  tec: {
    label: "TEC",
    className: "bg-ink-700/50 text-ink-100/70",
  },
  pns: {
    label: "PNS",
    className: "bg-ink-700/50 text-ink-100/70",
  },
  lgs: {
    label: "LGS",
    className: "bg-ink-700/50 text-ink-100/70",
  },
};

type SortKey = "displayName" | "affiliate" | "projectCount";
type SortDirection = "asc" | "desc" | null;

export default function UserDirectory() {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<SortKey | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>(null);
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

  // 정렬 처리
  const handleSort = (key: string) => {
    const mappedKey = key === "user" ? "displayName" : key === "projects" ? "projectCount" : (key as SortKey);

    if (sortKey === mappedKey) {
      // 같은 컬럼 클릭: asc → desc → null
      if (sortDirection === "asc") {
        setSortDirection("desc");
      } else if (sortDirection === "desc") {
        setSortKey(null);
        setSortDirection(null);
      }
    } else {
      // 다른 컬럼 클릭: 새로 정렬
      setSortKey(mappedKey);
      setSortDirection("asc");
    }
  };

  // 정렬된 데이터
  const sorted = useMemo(() => {
    if (!sortKey || !sortDirection) return filtered;

    return [...filtered].sort((a, b) => {
      let aVal: string | number = "";
      let bVal: string | number = "";

      if (sortKey === "displayName") {
        aVal = (a.displayName ?? a.name ?? a.userName ?? "").toLowerCase();
        bVal = (b.displayName ?? b.name ?? b.userName ?? "").toLowerCase();
      } else if (sortKey === "affiliate") {
        aVal = (a.affiliate ?? "").toLowerCase();
        bVal = (b.affiliate ?? "").toLowerCase();
      } else if (sortKey === "projectCount") {
        aVal = a.projects?.length ?? 0;
        bVal = b.projects?.length ?? 0;
      }

      if (aVal < bVal) return sortDirection === "asc" ? -1 : 1;
      if (aVal > bVal) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });
  }, [filtered, sortKey, sortDirection]);

  const rows: UserRow[] = useMemo(() => {
    return sorted.map((user) => {
      const displayName = user.displayName ?? user.name ?? user.userName ?? "";
      const userName = user.userName ?? user.name ?? "";
      const projectCount = user.projects?.length ?? 0;

      const affiliateKey = user.affiliate?.toLowerCase() ?? "";
      const affiliateStyle = affiliateStyles[affiliateKey] ?? {
        label: user.affiliate?.toUpperCase() ?? "N/A",
        className: "bg-ink-700/50 text-ink-100/70",
      };

      return {
        id: user.id,
        user: (
          <div className="flex items-center gap-3">
            <UserIcon className="h-4 w-4 text-ink-100/40 flex-shrink-0" />
            <div className="min-w-0">
              <div className="text-sm font-medium text-ink-100 truncate">{displayName}</div>
              <div className="text-xs text-ink-100/50 truncate">{userName}</div>
            </div>
          </div>
        ),
        affiliate: (
          <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-medium ${affiliateStyle.className}`}>
            {affiliateStyle.label}
          </span>
        ),
        projects: (
          <div className="text-sm text-ink-100/80 text-center">
            {projectCount > 0 ? `${projectCount}개` : "-"}
          </div>
        ),
      };
    });
  }, [sorted]);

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

          <section className="grid gap-6 lg:grid-cols-[1.5fr,1fr]">
            <div>
              {isInitialLoading ? (
                <LoadingState title={t("common.loading")} description={t("common.loadingHint")} />
              ) : (
                <>
                  <DataTable
                    columns={[
                      { key: "user", label: t("columns.user"), width: "70%", sortable: true },
                      { key: "affiliate", label: t("columns.affiliate"), width: "15%", sortable: true },
                      { key: "projects", label: t("columns.projects"), width: "15%", sortable: true },
                    ]}
                    rows={rows}
                    selectedId={selected?.id}
                    onSelect={(row) => setSelectedId(row.id)}
                    emptyMessage={isFetching ? t("common.loading") : t("table.empty")}
                    sortKey={sortKey === "displayName" ? "user" : sortKey === "projectCount" ? "projects" : sortKey}
                    sortDirection={sortDirection}
                    onSort={handleSort}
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
              <div className="lg:sticky lg:top-6 lg:self-start">
                <DetailPanel
                  title={selected.displayName ?? selected.userName ?? selected.email}
                  subtitle={selected.userName ?? selected.email}
                >
                  <Tabs defaultValue="info" className="space-y-4">
                    <TabsList className="w-full">
                      <TabsTrigger value="info" className="flex-1">
                        {t("users.basic")}
                      </TabsTrigger>
                      <TabsTrigger value="groups" className="flex-1">
                        {t("users.groups")}
                        <span className="ml-1.5 rounded-full bg-ink-700/60 px-2 py-0.5 text-[10px]">
                          {selected.groups?.length ?? 0}
                        </span>
                      </TabsTrigger>
                      <TabsTrigger value="projects" className="flex-1">
                        {t("users.projects")}
                        <span className="ml-1.5 rounded-full bg-ink-700/60 px-2 py-0.5 text-[10px]">
                          {selected.projects?.length ?? 0}
                        </span>
                      </TabsTrigger>
                    </TabsList>

                    <TabsContent value="info">
                      <div className="rounded-2xl border border-ink-700/60 bg-ink-900/60 p-4">
                        <div className="grid grid-cols-2 gap-3 text-sm">
                          <div>
                            <p className="text-ink-100/80">{t("users.email")}</p>
                            <p className="mt-1">{selected.email}</p>
                          </div>
                          <div>
                            <p className="text-ink-100/80">{t("users.status")}</p>
                            <p className="mt-1">
                              {selected.status === "ENABLED" ? (
                                <span className="inline-flex items-center rounded-full bg-emerald-500/20 px-2 py-1 text-xs font-medium text-emerald-400 ring-1 ring-emerald-500/30">
                                  활성
                                </span>
                              ) : (
                                <span className="inline-flex items-center rounded-full bg-red-500/20 px-2 py-1 text-xs font-medium text-red-400 ring-1 ring-red-500/30">
                                  비활성
                                </span>
                              )}
                            </p>
                          </div>
                        </div>
                      </div>
                    </TabsContent>

                    <TabsContent value="groups">
                      <div className="rounded-2xl border border-ink-700/60 bg-ink-900/60 p-4">
                        {(selected.groups ?? []).length > 0 ? (
                          <div className="flex flex-wrap gap-2">
                            {selected.groups?.map((group) => (
                              <span
                                key={group}
                                className="rounded-full border border-ink-700/70 px-3 py-1 text-xs hover:border-indigo-500/50 hover:bg-indigo-500/10"
                              >
                                {group}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm text-ink-100/60">소속된 그룹이 없습니다</p>
                        )}
                      </div>
                    </TabsContent>

                    <TabsContent value="projects">
                      <div className="rounded-2xl border border-ink-700/60 bg-ink-900/60 p-4">
                        {(selected.projects ?? []).length > 0 ? (
                          <div className="space-y-2 text-sm">
                            {selected.projects?.map((project) => (
                              <div
                                key={project}
                                className="rounded-xl border border-ink-700/70 px-3 py-2 hover:border-indigo-500/50 hover:bg-indigo-500/10"
                              >
                                {project}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm text-ink-100/60">참여 중인 프로젝트가 없습니다</p>
                        )}
                      </div>
                    </TabsContent>
                  </Tabs>
                </DetailPanel>
              </div>
            ) : null}
          </section>
        </>
      )}
    </div>
  );
}
