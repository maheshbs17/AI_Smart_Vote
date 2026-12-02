import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ShieldAlert } from "lucide-react";
import { securityOpsApi, ApiError } from "../../services/api";
import type { SecurityIncident } from "../../types";
import { Card } from "../../components/ui/Card";
import { StatusBadge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { Skeleton } from "../../components/ui/Skeleton";

export function SecurityOpsDashboardPage() {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ["security-incidents"],
    queryFn: () => securityOpsApi.listIncidents(),
    retry: false,
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: SecurityIncident["status"] }) =>
      securityOpsApi.updateIncident(id, status),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["security-incidents"] });
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-terracotta-deep">
          Security Operations Center
        </p>
        <h1 className="mt-1 font-display text-3xl font-semibold text-dark-olive">
          Anomaly Detection & Incident Review
        </h1>
      </div>

      <Card variant="terracotta">
        <div className="flex items-start gap-3">
          <ShieldAlert aria-hidden="true" className="mt-0.5 h-5 w-5 text-terracotta-deep" />
          <p className="text-xs leading-relaxed text-dark-olive">
            AI-generated anomaly alerts are operational indicators requiring
            authorized human investigation—never confirmed fraud. Citizens are
            never automatically blocked solely due to an anomaly score.
          </p>
        </div>
      </Card>

      {query.isLoading ? (
        <Skeleton className="h-56 w-full" />
      ) : query.isError ? (
        <EmptyState
          description={
            query.error instanceof ApiError && query.error.isEndpointUnavailable
              ? "Security operations endpoint (/api/v1/security/incidents) is not yet available on the backend."
              : "Unable to load security incidents."
          }
          title="Security Feed Pending"
        />
      ) : (query.data ?? []).length === 0 ? (
        <EmptyState
          description="No active security incidents reported."
          title="No Open Incidents"
        />
      ) : (
        <div className="space-y-3">
          {(query.data ?? []).map((inc) => (
            <Card key={inc.id} className="flex flex-wrap items-center justify-between gap-4" variant="default">
              <div>
                <div className="flex items-center gap-2">
                  <StatusBadge variant={inc.severity === "critical" || inc.severity === "high" ? "error" : "warning"}>
                    {inc.severity} · {inc.category}
                  </StatusBadge>
                  <span className="text-xs text-dark-olive/60">
                    {new Date(inc.timestamp).toLocaleString()}
                  </span>
                </div>
                <p className="mt-2 text-sm font-medium text-dark-olive">{inc.summary}</p>
              </div>
              <div className="flex gap-2">
                {inc.status === "open" && (
                  <Button
                    onClick={() =>
                      updateMutation.mutate({ id: inc.id, status: "investigating" })
                    }
                    size="sm"
                    variant="outline"
                  >
                    Investigate
                  </Button>
                )}
                {inc.status !== "resolved" && (
                  <Button
                    onClick={() =>
                      updateMutation.mutate({ id: inc.id, status: "resolved" })
                    }
                    size="sm"
                    variant="secondary"
                  >
                    Mark Resolved
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
