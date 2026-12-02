import { useQuery } from "@tanstack/react-query";
import { electionApi, ApiError } from "../../services/api";
import { Card } from "../../components/ui/Card";
import { StatusBadge } from "../../components/ui/Badge";
import { EmptyState } from "../../components/ui/EmptyState";
import { Skeleton } from "../../components/ui/Skeleton";

export function VoterStatusPage() {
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
            ? "Voting status endpoint is not yet available on the backend."
            : "Unable to load voting status."
        }
        title="Status Unavailable"
      />
    );
  }

  const elections = query.data ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold text-dark-olive">
          Voting Completion Status
        </h1>
        <p className="mt-1 text-sm text-dark-olive/75">
          Participation status is stored separately from anonymous ballot records.
        </p>
      </div>

      {elections.length === 0 ? (
        <EmptyState
          description="No election participation records available."
          title="No Records"
        />
      ) : (
        <div className="space-y-3">
          {elections.map((el) => (
            <Card key={el.id} className="flex items-center justify-between gap-4" variant="default">
              <div>
                <h2 className="font-heading text-base font-bold">{el.title}</h2>
                <p className="text-xs text-dark-olive/65">Status: {el.status}</p>
              </div>
              <StatusBadge variant={el.hasVoted ? "success" : "neutral"}>
                {el.hasVoted ? "Vote Recorded" : "Not Voted"}
              </StatusBadge>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
