import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import DataTable from "../components/DataTable";
import SearchBar from "../components/SearchBar";
import { fetchDataZoneProjects } from "../api";
import { startLogin } from "../auth";
import ErrorState from "../components/ErrorState";
import { isUnauthorizedError } from "../api/client";
import LoadingState from "../components/LoadingState";
import { useFilteredData } from "../hooks/useFilteredData";

type DataZoneProjectRow = {
  id: string;
  name: string;
  description: string;
  domainId: string;
  createdBy: string;
  createdAt: string;
};

export default function DataZoneProjects() {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");

  const {
    data: projects = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["datazone-projects"],
    queryFn: () => fetchDataZoneProjects(),
  });

  const unauthorized = isUnauthorizedError(error);

  // useFilteredData 훅으로 필터링
  const filtered = useFilteredData(projects, query, ["name", "id", "description"]);

  const rows: DataZoneProjectRow[] = filtered.map((project) => ({
    id: project.id,
    name: project.name,
    description: project.description,
    domainId: project.domainId,
    createdBy: project.createdBy,
    createdAt: project.createdAt,
  }));

  if (isLoading) {
    return (
      <div className="space-y-6">
        <section className="flex items-start justify-between">
          <div>
            <p className="text-sm text-ink-100/80">DataZone</p>
            <h1 className="font-display text-3xl">DataZone 프로젝트</h1>
            <p className="mt-2 text-sm text-ink-100/80">DataZone 도메인의 프로젝트 목록을 조회합니다</p>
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
          <p className="text-sm text-ink-100/80">DataZone</p>
          <h1 className="font-display text-3xl">DataZone 프로젝트</h1>
          <p className="mt-2 text-sm text-ink-100/80">DataZone 도메인의 프로젝트 목록을 조회합니다</p>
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
          <SearchBar value={query} onChange={setQuery} placeholder="프로젝트 이름, ID, 설명으로 검색" />

          <section>
            <DataTable
              columns={[
                { key: "name", label: "프로젝트 이름", sortable: true },
                { key: "id", label: "프로젝트 ID", sortable: true },
                { key: "description", label: "설명", sortable: false },
                { key: "createdBy", label: "생성자", sortable: true },
                { key: "createdAt", label: "생성일", sortable: true },
              ]}
              rows={rows}
            />
          </section>
        </>
      )}
    </div>
  );
}
