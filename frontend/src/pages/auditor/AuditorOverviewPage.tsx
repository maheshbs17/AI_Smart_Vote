import { useQuery } from "@tanstack/react-query";
import { Download, ShieldCheck } from "lucide-react";
import { auditorApi, ApiError } from "../../services/api";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { StatusBadge } from "../../components/ui/Badge";
import { EmptyState } from "../../components/ui/EmptyState";
import { Skeleton } from "../../components/ui/Skeleton";

export function AuditorOverviewPage() {
  const query = useQuery({
    queryKey: ["auditor-integrity"],
    queryFn: () => auditorApi.getIntegrity(),
    retry: false,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-olive-deep">
            Read-Only Audit Portal
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-dark-olive">
            Integrity & Audit Overview
          </h1>
        </div>
        <a href={auditorApi.exportUrl()} rel="noreferrer" target="_blank">
          <Button variant="outline">
            <Download aria-hidden="true" className="h-4 w-4" />
            Export Privacy-Preserving Report
          </Button>
        </a>
      </div>

      <Card variant="lavender">
        <div className="flex items-center gap-3">
          <ShieldCheck aria-hidden="true" className="h-5 w-5 text-dark-olive" />
          <p className="text-xs font-medium text-dark-olive">
            Auditor access is strictly read-only. Biometric templates and
            voter-to-candidate associations are never exposed.
          </p>
        </div>
      </Card>

      {query.isLoading ? (
        <Skeleton className="h-48 w-full" />
      ) : query.isError || !query.data ? (
        <EmptyState
          description={
            query.error instanceof ApiError && query.error.isEndpointUnavailable
              ? "The auditor integrity endpoint (/api/v1/auditor/integrity) is not yet available on the backend."
              : "Unable to load integrity summary."
          }
          title="Integrity Summary Unavailable"
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card variant="default">
            <p className="text-xs font-semibold text-dark-olive/60">Total Ballots</p>
            <p className="mt-2 font-heading text-3xl font-extrabold">
              {query.data.totalBallots}
            </p>
          </Card>
          <Card variant="default">
            <p className="text-xs font-semibold text-dark-olive/60">
              Consumed Eligibilities
            </p>
            <p className="mt-2 font-heading text-3xl font-extrabold">
              {query.data.totalConsumedEligibilities}
            </p>
          </Card>
          <Card variant="default">
            <p className="text-xs font-semibold text-dark-olive/60">
              Ballot-Eligibility Parity
            </p>
            <div className="mt-3">
              <StatusBadge
                variant={query.data.ballotEligibilityParity ? "success" : "error"}
              >
                {query.data.ballotEligibilityParity ? "Verified" : "Mismatch"}
              </StatusBadge>
            </div>
          </Card>
          <Card variant="default">
            <p className="text-xs font-semibold text-dark-olive/60">
              Duplicate Attempts Blocked
            </p>
            <p className="mt-2 font-heading text-3xl font-extrabold">
              {query.data.duplicateAttemptsBlocked}
            </p>
          </Card>
        </div>
      )}
    </div>
  );
}
