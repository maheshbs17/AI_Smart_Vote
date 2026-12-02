import { useQuery } from "@tanstack/react-query";
import { adminApi, ApiError } from "../../services/api";
import { DataTable, type Column } from "../../components/ui/DataTable";
import { EmptyState } from "../../components/ui/EmptyState";
import { Skeleton } from "../../components/ui/Skeleton";
import type { Constituency } from "../../types";

export function AdminConstituenciesPage() {
  const query = useQuery({
    queryKey: ["admin-constituencies"],
    queryFn: () => adminApi.listConstituencies(),
    retry: false,
  });

  if (query.isLoading) return <Skeleton className="h-56 w-full" />;

  if (query.isError) {
    return (
      <EmptyState
        description={
          query.error instanceof ApiError && query.error.isEndpointUnavailable
            ? "Constituency management endpoint (/api/v1/admin/constituencies) is not yet available."
            : "Unable to load constituencies."
        }
        title="Constituencies Unavailable"
      />
    );
  }

  const columns: Column<Constituency>[] = [
    { key: "code", header: "Code", render: (c) => c.code },
    { key: "name", header: "Constituency", render: (c) => c.name },
    { key: "state", header: "State", render: (c) => c.state },
    { key: "district", header: "District", render: (c) => c.district },
    { key: "scope", header: "Level", render: (c) => c.scope },
  ];

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-semibold text-dark-olive">
        Constituency & Polling Station Management
      </h1>
      <DataTable
        columns={columns}
        data={query.data ?? []}
        searchFilter={(c, q) =>
          c.name.toLowerCase().includes(q) ||
          c.state.toLowerCase().includes(q) ||
          c.district.toLowerCase().includes(q)
        }
        searchPlaceholder="Filter constituencies..."
      />
    </div>
  );
}
