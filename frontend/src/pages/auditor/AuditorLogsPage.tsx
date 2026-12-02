import { useQuery } from "@tanstack/react-query";
import { auditorApi, ApiError } from "../../services/api";
import type { AuditEvent } from "../../types";
import { DataTable, type Column } from "../../components/ui/DataTable";
import { StatusBadge } from "../../components/ui/Badge";
import { EmptyState } from "../../components/ui/EmptyState";
import { Skeleton } from "../../components/ui/Skeleton";

export function AuditorLogsPage() {
  const query = useQuery({
    queryKey: ["auditor-events"],
    queryFn: () => auditorApi.listEvents(),
    retry: false,
  });

  if (query.isLoading) return <Skeleton className="h-64 w-full" />;

  if (query.isError) {
    return (
      <EmptyState
        description={
          query.error instanceof ApiError && query.error.isEndpointUnavailable
            ? "The audit events endpoint (/api/v1/auditor/events) is not yet available on the backend."
            : "Unable to load audit logs."
        }
        title="Audit Logs Unavailable"
      />
    );
  }

  const columns: Column<AuditEvent>[] = [
    {
      key: "timestamp",
      header: "Timestamp (UTC)",
      render: (e) => new Date(e.timestamp).toISOString(),
    },
    { key: "actor", header: "Actor", render: (e) => `${e.actorRole} (${e.actorIdMasked})` },
    { key: "action", header: "Action", render: (e) => e.action },
    {
      key: "outcome",
      header: "Outcome",
      render: (e) => (
        <StatusBadge
          variant={
            e.outcome === "success"
              ? "success"
              : e.outcome === "warning"
                ? "warning"
                : "error"
          }
        >
          {e.outcome}
        </StatusBadge>
      ),
    },
    { key: "detail", header: "Safe Metadata", render: (e) => e.detail },
  ];

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-semibold text-dark-olive">
        Audit Event Timeline
      </h1>
      <DataTable
        columns={columns}
        data={query.data ?? []}
        searchFilter={(e, q) =>
          e.action.toLowerCase().includes(q) ||
          e.detail.toLowerCase().includes(q) ||
          e.actorRole.toLowerCase().includes(q)
        }
        searchPlaceholder="Filter audit events..."
      />
    </div>
  );
}
