import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import DataTable from "../components/DataTable";
import SearchBar from "../components/SearchBar";
import { fetchAuditLogs } from "../api";
import { startLogin } from "../auth";
import ErrorState from "../components/ErrorState";
import { isUnauthorizedError } from "../api/client";
import LoadingState from "../components/LoadingState";

type AuditRow = {
  id: string;
  action: string;
  actor: string;
  resource: string;
  status: string;
  timestamp: string;
};

export default function AuditLog() {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const {
    data: auditLogs = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["auditLogs"],
    queryFn: fetchAuditLogs,
  });
  const unauthorized = isUnauthorizedError(error);

  const rows: AuditRow[] = useMemo(() => {
    return auditLogs.filter((log) =>
      [log.action, log.actor, log.resource, log.status].some((value) =>
        value.toLowerCase().includes(query.toLowerCase())
      )
    );
  }, [query, auditLogs]);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <section className="flex items-start justify-between">
          <div>
            <p className="text-sm text-ink-100/80">{t("audit.eyebrow")}</p>
            <h1 className="font-display text-3xl">{t("audit.title")}</h1>
            <p className="mt-2 text-sm text-ink-100/80">{t("audit.subtitle")}</p>
          </div>
        </section>
        <LoadingState title={t("common.loading")} description={t("common.loadingHint")} variant="table" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="flex items-start justify-between">
        <div>
          <p className="text-sm text-ink-100/80">{t("audit.eyebrow")}</p>
          <h1 className="font-display text-3xl">{t("audit.title")}</h1>
          <p className="mt-2 text-sm text-ink-100/80">{t("audit.subtitle")}</p>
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
          <SearchBar value={query} onChange={setQuery} placeholder={t("audit.searchPlaceholder")} />

          <section>
            <DataTable
              columns={[
                { key: "timestamp", label: t("columns.time"), width: "140px" },
                { key: "action", label: t("columns.action") },
                { key: "actor", label: t("columns.actor") },
                { key: "resource", label: t("columns.resource") },
                { key: "status", label: t("columns.status") },
              ]}
              rows={rows}
              emptyMessage={t("audit.empty")}
            />
          </section>
        </>
      )}
    </div>
  );
}
