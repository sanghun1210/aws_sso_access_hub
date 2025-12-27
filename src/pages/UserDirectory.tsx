import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import DataTable from "../components/DataTable";
import DetailPanel from "../components/DetailPanel";
import SearchBar from "../components/SearchBar";
import { fetchUsers } from "../api";
import { startLogin } from "../auth";
import ErrorState from "../components/ErrorState";
import { isUnauthorizedError } from "../api/client";
import LoadingState from "../components/LoadingState";

type UserRow = {
  id: string;
  userName: string;
  displayName: string;
  email: string;
  status: string;
};

export default function UserDirectory() {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const {
    data: users = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["users"],
    queryFn: fetchUsers,
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const unauthorized = isUnauthorizedError(error);

  useEffect(() => {
    if (!selectedId && users.length > 0) {
      setSelectedId(users[0].id);
    }
  }, [selectedId, users]);

  const rows: UserRow[] = useMemo(() => {
    return users
      .filter((user) =>
        [user.userName ?? user.name ?? "", user.displayName ?? user.name ?? "", user.email].some((value) =>
          value.toLowerCase().includes(query.toLowerCase())
        )
      )
      .map((user) => ({
        id: user.id,
        userName: user.userName ?? user.name ?? "",
        displayName: user.displayName ?? user.name ?? user.userName ?? "",
        email: user.email,
        status: user.status,
      }));
  }, [query, users]);

  const selected = users.find((user) => user.id === selectedId) ?? users[0];

  if (isLoading) {
    return (
      <div className="space-y-6">
        <section className="flex items-start justify-between">
          <div>
            <p className="text-sm text-ink-200">{t("users.eyebrow")}</p>
            <h1 className="font-display text-3xl">{t("users.title")}</h1>
            <p className="mt-2 text-sm text-ink-200">{t("users.subtitle")}</p>
          </div>
        </section>
        <LoadingState title={t("common.loading")} description={t("common.loadingHint")} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="flex items-start justify-between">
        <div>
          <p className="text-sm text-ink-200">{t("users.eyebrow")}</p>
          <h1 className="font-display text-3xl">{t("users.title")}</h1>
          <p className="mt-2 text-sm text-ink-200">{t("users.subtitle")}</p>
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
              <DataTable
                columns={[
                  { key: "userName", label: t("columns.userName") },
                  { key: "displayName", label: t("columns.displayName") },
                  { key: "email", label: t("columns.email") },
                  { key: "status", label: t("columns.status") },
                ]}
                rows={rows}
                selectedId={selected?.id}
                onSelect={(row) => setSelectedId(row.id)}
                emptyMessage={t("table.empty")}
              />
            </div>
            {selected ? (
              <DetailPanel title={selected.displayName} subtitle={selected.userName}>
                <div className="grid gap-4">
                  <div className="rounded-2xl border border-ink-700/60 bg-ink-900/60 p-4">
                    <p className="text-xs uppercase tracking-[0.3em] text-ink-200">{t("users.basic")}</p>
                    <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-ink-200">{t("users.status")}</p>
                        <p>{selected.status}</p>
                      </div>
                      <div>
                        <p className="text-ink-200">{t("users.email")}</p>
                        <p>{selected.email}</p>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-ink-700/60 bg-ink-900/60 p-4">
                    <p className="text-xs uppercase tracking-[0.3em] text-ink-200">{t("users.groups")}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {selected.groups.map((group) => (
                        <span key={group} className="rounded-full border border-ink-700/70 px-3 py-1 text-xs">
                          {group}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-ink-700/60 bg-ink-900/60 p-4">
                    <p className="text-xs uppercase tracking-[0.3em] text-ink-200">{t("users.projects")}</p>
                    <div className="mt-3 space-y-2 text-sm">
                      {selected.projects.map((project) => (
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
