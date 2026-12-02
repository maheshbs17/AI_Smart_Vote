import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { electionApi, ApiError } from "../../services/api";
import type { ElectionScope } from "../../types";
import { Card } from "../../components/ui/Card";
import { StatusBadge } from "../../components/ui/Badge";
import { EmptyState } from "../../components/ui/EmptyState";
import { Skeleton } from "../../components/ui/Skeleton";

export function UpcomingElectionsPage() {
  const [scope, setScope] = useState<ElectionScope | "all">("all");
  const query = useQuery({
    queryKey: ["public-elections"],
    queryFn: ({ signal }) => electionApi.list(signal),
    retry: false,
  });

  const elections = (query.data ?? []).filter(
    (e) => (e.status === "upcoming" || e.status === "open") && (scope === "all" || e.scope === scope),
  );

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-14 sm:px-8">
      <div>
        <h1 className="font-display text-4xl font-semibold text-dark-olive">
          Upcoming & Active Public Elections
        </h1>
        <p className="mt-2 text-sm text-dark-olive/75">
          Filter national, state, municipal, and local elections. Voting access
          is enabled only when backend eligibility is confirmed.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {(["all", "national", "state", "municipal", "local"] as const).map((s) => (
          <button
            key={s}
            className={`rounded-full border px-4 py-1.5 text-xs font-semibold capitalize transition ${
              scope === s
                ? "border-terracotta-deep bg-terracotta-deep text-white"
                : "border-soft-border bg-white text-dark-olive hover:bg-ivory-warm"
            }`}
            onClick={() => setScope(s)}
            type="button"
          >
            {s}
          </button>
        ))}
      </div>

      {query.isLoading ? (
        <Skeleton className="h-48 w-full" />
      ) : query.isError ? (
        <EmptyState
          description={
            query.error instanceof ApiError && query.error.isEndpointUnavailable
              ? "The elections API (/api/v1/elections) is not yet available on the backend."
              : "Unable to load upcoming elections."
          }
          title="Elections Service Unavailable"
        />
      ) : elections.length === 0 ? (
        <EmptyState
          description="No upcoming or active elections match the selected scope."
          title="No Elections Scheduled"
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {elections.map((el) => (
            <Card key={el.id} variant="default">
              <div className="flex items-center justify-between gap-2">
                <StatusBadge variant={el.status === "open" ? "success" : "info"}>
                  {el.status}
                </StatusBadge>
                {el.scope && (
                  <span className="text-xs font-semibold uppercase text-olive-deep">
                    {el.scope}
                  </span>
                )}
              </div>
              <h2 className="mt-3 font-heading text-xl font-bold">{el.title}</h2>
              <p className="mt-1 text-sm text-dark-olive/75">{el.description}</p>
              <p className="mt-4 text-xs text-dark-olive/65">
                {new Date(el.startsAt).toLocaleString()} – {new Date(el.endsAt).toLocaleString()}
              </p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
