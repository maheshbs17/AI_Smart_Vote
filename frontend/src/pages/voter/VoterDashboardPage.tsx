import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Calendar, CheckCircle2, Fingerprint, ShieldCheck, Vote } from "lucide-react";
import { useAuthStore } from "../../stores/authStore";
import { electionApi, ApiError } from "../../services/api";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { StatusBadge } from "../../components/ui/Badge";
import { Skeleton } from "../../components/ui/Skeleton";
import { EmptyState } from "../../components/ui/EmptyState";

export function VoterDashboardPage() {
  const user = useAuthStore((s) => s.user);
  const electionsQuery = useQuery({
    queryKey: ["voter-elections"],
    queryFn: ({ signal }) => electionApi.list(signal),
    retry: false,
  });

  const elections = electionsQuery.data ?? [];
  const openElections = elections.filter((e) => e.status === "open");
  const upcomingElections = elections.filter((e) => e.status === "upcoming");

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-olive-deep">
            Voter Portal
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-dark-olive sm:text-4xl">
            Welcome, {user?.fullName ?? "Voter"}
          </h1>
        </div>
        <Link to="/voter/enrollment">
          <Button variant="primary">
            <Fingerprint aria-hidden="true" className="h-4 w-4" />
            Manage Biometric Enrollment
          </Button>
        </Link>
      </div>

      {/* Status Cards */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <Card variant="default">
          <p className="text-xs font-semibold uppercase tracking-wider text-dark-olive/60">
            Biometric Consent
          </p>
          <div className="mt-3">
            <StatusBadge variant={user?.consentGranted ? "success" : "warning"}>
              {user?.consentGranted ? "Consent Granted" : "Consent Pending"}
            </StatusBadge>
          </div>
          <p className="mt-3 text-xs text-dark-olive/70">
            {user?.consentPolicyVersion
              ? `Policy ${user.consentPolicyVersion}`
              : "Review consent before biometric enrollment."}
          </p>
        </Card>

        <Card variant="lavender">
          <p className="text-xs font-semibold uppercase tracking-wider text-dark-olive/60">
            Template Enrollment
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <StatusBadge variant={user?.faceEnrolled ? "success" : "neutral"}>
              Face: {user?.faceEnrolled ? "Enrolled" : "Pending"}
            </StatusBadge>
            <StatusBadge variant={user?.irisEnrolled ? "success" : "neutral"}>
              Iris: {user?.irisEnrolled ? "Enrolled" : "Pending"}
            </StatusBadge>
          </div>
        </Card>

        <Card variant="ivory">
          <p className="text-xs font-semibold uppercase tracking-wider text-dark-olive/60">
            Electoral Roll & Constituency
          </p>
          <div className="mt-3">
            <StatusBadge
              variant={
                user?.electoralRollStatus === "verified"
                  ? "success"
                  : user?.electoralRollStatus === "suspended"
                    ? "error"
                    : "warning"
              }
            >
              {user?.electoralRollStatus === "verified"
                ? "Roll Verified"
                : user?.electoralRollStatus ?? "Pending Verification"}
            </StatusBadge>
          </div>
          <p className="mt-3 text-xs text-dark-olive/75">
            ID: {user?.voterId ?? "Pending"} · {user?.constituency ?? "Constituency unassigned"}
          </p>
          {user?.pollingStation && (
            <p className="mt-1 text-xs text-olive-deep">
              Station: {user.pollingStation}
            </p>
          )}
        </Card>
      </div>

      {/* Available Elections */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-xl font-bold text-dark-olive">
            Available Elections
          </h2>
          <Link className="text-xs font-semibold text-terracotta-deep hover:underline" to="/voter/elections">
            View all elections
          </Link>
        </div>

        {electionsQuery.isLoading ? (
          <Skeleton className="h-40 w-full" />
        ) : electionsQuery.isError ? (
          <EmptyState
            description={
              electionsQuery.error instanceof ApiError &&
              electionsQuery.error.isEndpointUnavailable
                ? "The elections API (/api/v1/elections) is not yet available on the backend."
                : "Could not retrieve elections."
            }
            title="Elections Unavailable"
          />
        ) : openElections.length === 0 ? (
          <EmptyState
            description="There are no open elections assigned to your eligibility right now."
            title="No Open Elections"
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {openElections.map((el) => (
              <Card key={el.id} className="flex flex-col justify-between" variant="default">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <StatusBadge variant={el.hasVoted ? "info" : "success"}>
                      {el.hasVoted ? "Vote Recorded" : "Open for Voting"}
                    </StatusBadge>
                    <span className="inline-flex items-center gap-1 text-xs text-dark-olive/65">
                      <Calendar aria-hidden="true" className="h-3.5 w-3.5" />
                      Closes {new Date(el.endsAt).toLocaleDateString()}
                    </span>
                  </div>
                  <h3 className="mt-4 font-heading text-lg font-bold">{el.title}</h3>
                  <p className="mt-1.5 text-sm text-dark-olive/75">{el.description}</p>
                </div>

                <div className="mt-6">
                  {el.hasVoted ? (
                    <Button className="w-full" disabled variant="outline">
                      <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
                      Already Voted
                    </Button>
                  ) : (
                    <Link to={`/voter/verify/${el.id}`}>
                      <Button className="w-full" variant="primary">
                        <Vote aria-hidden="true" className="h-4 w-4" />
                        Verify Identity & Vote
                      </Button>
                    </Link>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {upcomingElections.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-heading text-lg font-bold text-dark-olive">
            Upcoming Elections
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {upcomingElections.map((el) => (
              <Card key={el.id} variant="ivory">
                <StatusBadge variant="neutral">Upcoming</StatusBadge>
                <h3 className="mt-3 font-heading text-base font-bold">{el.title}</h3>
                <p className="mt-1 text-xs text-dark-olive/70">
                  Opens {new Date(el.startsAt).toLocaleString()}
                </p>
              </Card>
            ))}
          </div>
        </section>
      )}

      <Card className="flex flex-wrap items-center justify-between gap-4" variant="terracotta">
        <div className="flex items-center gap-3">
          <ShieldCheck aria-hidden="true" className="h-6 w-6 text-terracotta-deep" />
          <p className="text-sm font-medium text-dark-olive">
            Live candidate standings are hidden during active elections to protect ballot neutrality.
          </p>
        </div>
        <Link to="/voter/results">
          <Button size="sm" variant="outline">
            View Published Results
          </Button>
        </Link>
      </Card>
    </div>
  );
}
