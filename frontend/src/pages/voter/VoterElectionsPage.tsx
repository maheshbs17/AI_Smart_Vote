import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { electionApi, ApiError } from "../../services/api";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { StatusBadge } from "../../components/ui/Badge";
import { EmptyState } from "../../components/ui/EmptyState";
import { Skeleton } from "../../components/ui/Skeleton";

export function VoterElectionsPage() {
  const query = useQuery({
    queryKey: ["voter-elections"],
    queryFn: ({ signal }) => electionApi.list(signal),
    retry: false,
  });

  if (query.isLoading) return <Skeleton className="h-48 w-full" />;

  if (query.isError) {
    return (
      <EmptyState
        description={
          query.error instanceof ApiError && query.error.isEndpointUnavailable
            ? "The elections endpoint (/api/v1/elections) is not yet implemented on the backend."
            : "Unable to load elections."
        }
        title="Elections Unavailable"
      />
    );
  }

  const elections = query.data ?? [];

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-semibold text-dark-olive">
        My Eligible Elections
      </h1>
      {elections.length === 0 ? (
        <EmptyState
          description="No elections are currently assigned to your voter account."
          title="No Elections Found"
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {elections.map((el) => (
            <Card key={el.id} className="space-y-4" variant="default">
              <div className="flex items-center justify-between">
                <StatusBadge
                  variant={
                    el.status === "open"
                      ? "success"
                      : el.status === "published"
                        ? "info"
                        : "neutral"
                  }
                >
                  {el.status}
                </StatusBadge>
                <span className="text-xs text-dark-olive/65">
                  {new Date(el.startsAt).toLocaleDateString()} –{" "}
                  {new Date(el.endsAt).toLocaleDateString()}
                </span>
              </div>
              <div>
                <h2 className="font-heading text-lg font-bold">{el.title}</h2>
                <p className="mt-1 text-sm text-dark-olive/75">{el.description}</p>
              </div>
              {el.status === "open" && !el.hasVoted && (
                <Link to={`/voter/verify/${el.id}`}>
                  <Button className="w-full" variant="primary">
                    Start Verification & Vote
                  </Button>
                </Link>
              )}
              {el.status === "published" && (
                <Link to="/voter/results">
                  <Button className="w-full" variant="outline">
                    View Published Results
                  </Button>
                </Link>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
