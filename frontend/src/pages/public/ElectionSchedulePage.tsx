import { useQuery } from "@tanstack/react-query";
import { electionApi, ApiError } from "../../services/api";
import { Card } from "../../components/ui/Card";
import { StatusBadge } from "../../components/ui/Badge";
import { EmptyState } from "../../components/ui/EmptyState";
import { Skeleton } from "../../components/ui/Skeleton";

export function ElectionSchedulePage() {
  const query = useQuery({
    queryKey: ["public-elections"],
    queryFn: ({ signal }) => electionApi.list(signal),
    retry: false,
  });

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-14 sm:px-8">
      <div>
        <h1 className="font-display text-4xl font-semibold text-dark-olive">
          Official Election Schedule
        </h1>
        <p className="mt-2 text-sm text-dark-olive/75">
          Authorized polling windows and election lifecycle dates.
        </p>
      </div>

      {query.isLoading ? (
        <Skeleton className="h-48 w-full" />
      ) : query.isError ? (
        <EmptyState
          description={
            query.error instanceof ApiError && query.error.isEndpointUnavailable
              ? "The election schedule API (/api/v1/elections) is not yet available on the backend."
              : "Unable to load election schedules."
          }
          title="Schedule Service Unavailable"
        />
      ) : (query.data ?? []).length === 0 ? (
        <EmptyState description="No election schedules published." title="No Schedules" />
      ) : (
        <div className="space-y-4">
          {(query.data ?? []).map((el) => (
            <Card key={el.id} className="flex flex-wrap items-center justify-between gap-4" variant="default">
              <div>
                <h2 className="font-heading text-lg font-bold">{el.title}</h2>
                <p className="text-xs text-dark-olive/70">
                  {el.constituency ?? "All Constituencies"} ·{" "}
                  {new Date(el.startsAt).toLocaleString()} to{" "}
                  {new Date(el.endsAt).toLocaleString()}
                </p>
              </div>
              <StatusBadge variant={el.status === "open" ? "success" : "info"}>
                {el.status}
              </StatusBadge>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
