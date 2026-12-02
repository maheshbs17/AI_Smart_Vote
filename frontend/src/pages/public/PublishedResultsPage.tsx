import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { electionApi, ApiError } from "../../services/api";
import { Card } from "../../components/ui/Card";
import { StatusBadge } from "../../components/ui/Badge";
import { EmptyState } from "../../components/ui/EmptyState";
import { Skeleton } from "../../components/ui/Skeleton";

export function PublishedResultsPage() {
  const [selectedElectionId, setSelectedElectionId] = useState<string>("");

  const electionsQuery = useQuery({
    queryKey: ["public-elections"],
    queryFn: ({ signal }) => electionApi.list(signal),
    retry: false,
  });

  const publishedElections = (electionsQuery.data ?? []).filter(
    (e) => e.status === "published",
  );
  const activeId = selectedElectionId || publishedElections[0]?.id || "";

  const resultsQuery = useQuery({
    queryKey: ["election-results", activeId],
    queryFn: () => electionApi.getResults(activeId),
    enabled: Boolean(activeId),
    retry: false,
  });

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-14 sm:px-8">
      <div>
        <StatusBadge variant="info">Authorized Publication Only</StatusBadge>
        <h1 className="mt-3 font-display text-4xl font-semibold text-dark-olive">
          Published Election Results
        </h1>
        <p className="mt-2 text-sm text-dark-olive/75">
          Results are displayed strictly after election closure and authorized
          administrator publication. Live standings are never shown.
        </p>
      </div>

      {electionsQuery.isLoading ? (
        <Skeleton className="h-48 w-full" />
      ) : electionsQuery.isError ? (
        <EmptyState
          description={
            electionsQuery.error instanceof ApiError && electionsQuery.error.isEndpointUnavailable
              ? "The election results API endpoint is currently unavailable or not yet implemented on the backend."
              : "Unable to load published elections at this time."
          }
          title="Results Service Unavailable"
        />
      ) : publishedElections.length === 0 ? (
        <EmptyState
          description="No closed elections have been authorized for public result publication yet."
          title="No Published Results"
        />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            {publishedElections.map((el) => (
              <button
                key={el.id}
                className={`rounded-full border px-4 py-2 text-xs font-semibold transition ${
                  activeId === el.id
                    ? "border-terracotta-deep bg-terracotta-deep text-white"
                    : "border-soft-border bg-white text-dark-olive hover:bg-ivory-warm"
                }`}
                onClick={() => setSelectedElectionId(el.id)}
                type="button"
              >
                {el.title}
              </button>
            ))}
          </div>

          {resultsQuery.isLoading ? (
            <Skeleton className="h-72 w-full" />
          ) : resultsQuery.data ? (
            <Card className="space-y-6" variant="default">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-soft-border pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-heading text-2xl font-bold text-dark-olive">
                      {resultsQuery.data.electionTitle}
                    </h2>
                    <StatusBadge variant="success">
                      {resultsQuery.data.certificationStatus ?? "published"}
                    </StatusBadge>
                  </div>
                  <p className="mt-1 text-xs text-dark-olive/65">
                    {resultsQuery.data.state ? `${resultsQuery.data.state} · ` : ""}
                    {resultsQuery.data.district ? `${resultsQuery.data.district} · ` : ""}
                    {resultsQuery.data.constituency ? `${resultsQuery.data.constituency} · ` : ""}
                    Published {new Date(resultsQuery.data.publishedAt).toLocaleString()}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-semibold uppercase tracking-wider text-olive-deep">
                    Total Valid Votes
                  </p>
                  <p className="font-heading text-2xl font-extrabold text-dark-olive">
                    {resultsQuery.data.totalValidVotes.toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="h-72 w-full">
                <ResponsiveContainer height="100%" width="100%">
                  <BarChart data={resultsQuery.data.results}>
                    <CartesianGrid stroke="#D7D3CA" strokeDasharray="3 3" />
                    <XAxis dataKey="candidateName" stroke="#424B35" tick={{ fontSize: 12 }} />
                    <YAxis stroke="#424B35" tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="voteCount" fill="#77835B" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {resultsQuery.data.results.map((cand) => (
                  <div
                    key={cand.candidateId}
                    className="flex items-center justify-between rounded-2xl border border-soft-border bg-ivory-warm/50 px-4 py-3"
                  >
                    <div>
                      <p className="font-heading text-sm font-bold text-dark-olive">
                        {cand.candidateName}
                      </p>
                      <p className="text-xs text-dark-olive/65">{cand.affiliation}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-heading text-sm font-bold text-dark-olive">
                        {cand.voteCount.toLocaleString()} votes
                      </p>
                      <p className="text-xs text-olive-deep">{cand.percentage.toFixed(1)}%</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          ) : null}
        </div>
      )}
    </div>
  );
}
