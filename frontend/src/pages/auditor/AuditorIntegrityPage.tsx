import { useQuery } from "@tanstack/react-query";
import { auditorApi, ApiError } from "../../services/api";
import { Card } from "../../components/ui/Card";
import { StatusBadge } from "../../components/ui/Badge";
import { EmptyState } from "../../components/ui/EmptyState";
import { Skeleton } from "../../components/ui/Skeleton";

export function AuditorIntegrityPage() {
  const query = useQuery({
    queryKey: ["auditor-integrity"],
    queryFn: () => auditorApi.getIntegrity(),
    retry: false,
  });

  if (query.isLoading) return <Skeleton className="h-48 w-full" />;

  if (query.isError || !query.data) {
    return (
      <EmptyState
        description={
          query.error instanceof ApiError && query.error.isEndpointUnavailable
            ? "Integrity check endpoint (/api/v1/auditor/integrity) is not yet available."
            : "Unable to load integrity checks."
        }
        title="Integrity Checks Unavailable"
      />
    );
  }

  const d = query.data;

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-semibold text-dark-olive">
        Database & Ballot Integrity Checks
      </h1>
      <div className="grid gap-4 sm:grid-cols-2">
        <Card variant="default">
          <h2 className="font-heading text-base font-bold">
            Ballot-to-Eligibility Parity
          </h2>
          <div className="mt-3">
            <StatusBadge variant={d.ballotEligibilityParity ? "success" : "error"}>
              {d.ballotEligibilityParity ? "Parity Confirmed" : "Parity Discrepancy"}
            </StatusBadge>
          </div>
          <p className="mt-2 text-xs text-dark-olive/70">
            Ballots: {d.totalBallots} · Consumed Eligibilities: {d.totalConsumedEligibilities}
          </p>
        </Card>

        <Card variant="default">
          <h2 className="font-heading text-base font-bold">
            Unlinked Ballot Verification
          </h2>
          <div className="mt-3">
            <StatusBadge variant={d.unlinkedBallotCheckPassed ? "success" : "error"}>
              {d.unlinkedBallotCheckPassed ? "No Voter Linkage" : "Linkage Detected"}
            </StatusBadge>
          </div>
          <p className="mt-2 text-xs text-dark-olive/70">
            Expired Sessions Rejected: {d.expiredSessionsRejected}
          </p>
        </Card>
      </div>
    </div>
  );
}
