import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import DataTable from "../components/DataTable";
import DetailPanel from "../components/DetailPanel";
import SearchBar from "../components/SearchBar";
import { fetchProjects } from "../api";
import { startLogin } from "../auth";
import ErrorState from "../components/ErrorState";
import { isUnauthorizedError } from "../api/client";
import LoadingState from "../components/LoadingState";

type ProjectRow = {
  id: string;
  name: string;
  projectId: string;
  affiliate: string;
  members: number;
};

export default function ProjectDirectory() {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const {
    data: projects = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["projects"],
    queryFn: fetchProjects,
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const unauthorized = isUnauthorizedError(error);

  useEffect(() => {
    if (!selectedId && projects.length > 0) {
      setSelectedId(projects[0].id);
    }
  }, [projects, selectedId]);

  const rows: ProjectRow[] = useMemo(() => {
    return projects
      .filter((project) =>
        [project.name, project.projectId, project.affiliate].some((value) =>
          value.toLowerCase().includes(query.toLowerCase())
        )
      )
      .map((project) => ({
        id: project.id,
        name: project.name,
        projectId: project.projectId,
        affiliate: project.affiliate.toUpperCase(),
        members: project.members,
      }));
  }, [query, projects]);

  const selected = projects.find((project) => project.id === selectedId) ?? projects[0];

  if (isLoading) {
    return (
      <div className="space-y-6">
        <section className="flex items-start justify-between">
          <div>
            <p className="text-sm text-ink-100/80">{t("projects.eyebrow")}</p>
            <h1 className="font-display text-3xl">{t("projects.title")}</h1>
            <p className="mt-2 text-sm text-ink-100/80">{t("projects.subtitle")}</p>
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
          <p className="text-sm text-ink-100/80">{t("projects.eyebrow")}</p>
          <h1 className="font-display text-3xl">{t("projects.title")}</h1>
          <p className="mt-2 text-sm text-ink-100/80">{t("projects.subtitle")}</p>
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
          <SearchBar value={query} onChange={setQuery} placeholder={t("projects.searchPlaceholder")} />

          <section className="grid gap-6 lg:grid-cols-[1.3fr,1fr]">
            <div>
              <DataTable
                columns={[
                  { key: "name", label: t("columns.project") },
                  { key: "projectId", label: t("columns.projectId") },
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
              <DetailPanel title={selected.name} subtitle={selected.projectId}>
                <div className="rounded-2xl border border-ink-700/60 bg-ink-900/60 p-4">
                  <p className="text-xs uppercase tracking-[0.3em] text-ink-100/80">{t("projects.overview")}</p>
                  <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-ink-100/80">{t("users.affiliate")}</p>
                      <p>{selected.affiliate.toUpperCase()}</p>
                    </div>
                    <div>
                      <p className="text-ink-100/80">{t("projects.members")}</p>
                      <p>{selected.members}</p>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-ink-700/60 bg-ink-900/60 p-4">
                  <p className="text-xs uppercase tracking-[0.3em] text-ink-100/80">{t("projects.accessGroups")}</p>
                  <div className="mt-3 space-y-2 text-sm">
                    {selected.groups.map((group) => (
                      <div key={group} className="rounded-xl border border-ink-700/70 px-3 py-2">
                        {group}
                      </div>
                    ))}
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
