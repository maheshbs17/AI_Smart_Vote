import { useQuery } from "@tanstack/react-query";
import { electionApi, ApiError } from "../../services/api";
import { DataTable, type Column } from "../../components/ui/DataTable";
import { EmptyState } from "../../components/ui/EmptyState";
import { Skeleton } from "../../components/ui/Skeleton";
import type { Constituency } from "../../types";

export function ConstituenciesPage() {
  const query = useQuery({
    queryKey: ["public-constituencies"],
    queryFn: ({ signal }) => electionApi.listConstituencies(signal),
    retry: false,
  });

  const columns: Column<Constituency>[] = [
    { key: "code", header: "Code", render: (c) => c.code },
    { key: "name", header: "Constituency", render: (c) => c.name },
    { key: "state", header: "State", render: (c) => c.state },
    { key: "district", header: "District", render: (c) => c.district },
    { key: "scope", header: "Election Level", render: (c) => c.scope },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-14 sm:px-8">
      <div>
        <h1 className="font-display text-4xl font-semibold text-dark-olive">
          Constituencies & Electoral Jurisdictions
        </h1>
        <p className="mt-2 text-sm text-dark-olive/75">
          Search states, districts, and constituencies configured by the Election Authority.
        </p>
      </div>

      {query.isLoading ? (
        <Skeleton className="h-56 w-full" />
      ) : query.isError ? (
        <EmptyState
          description={
            query.error instanceof ApiError && query.error.isEndpointUnavailable
              ? "The constituencies service is unavailable. Please try again later."
              : "Unable to load constituencies."
          }
          title="Constituencies Unavailable"
        />
      ) : query.data?.length === 0 ? (
        <EmptyState
          description="No constituency records are configured in this prototype yet. This does not indicate electoral eligibility."
          title="No Constituencies Configured"
        />
      ) : (
        <DataTable
          columns={columns}
          data={query.data ?? []}
          searchFilter={(c, q) =>
            c.name.toLowerCase().includes(q) ||
            c.state.toLowerCase().includes(q) ||
            c.district.toLowerCase().includes(q) ||
            c.code.toLowerCase().includes(q)
          }
          searchPlaceholder="Search by state, district, constituency, or code..."
        />
      )}
    </div>
  );
}
