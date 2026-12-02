import { useQuery } from "@tanstack/react-query";
import { electionApi, ApiError } from "../../services/api";
import { Card } from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/EmptyState";
import { Skeleton } from "../../components/ui/Skeleton";

export function CandidateInformationPage() {
  const query = useQuery({
    queryKey: ["public-elections"],
    queryFn: ({ signal }) => electionApi.list(signal),
    retry: false,
  });

  const candidates = (query.data ?? []).flatMap((el) =>
    (el.candidates ?? []).map((c) => ({ ...c, electionTitle: el.title })),
  );

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-14 sm:px-8">
      <div>
        <h1 className="font-display text-4xl font-semibold text-dark-olive">
          Neutral Candidate Directory
        </h1>
        <p className="mt-2 text-sm text-dark-olive/75">
          All approved candidates are presented in legally prescribed order with
          equal card size and visual prominence. No AI ranking or political
          persuasion is applied.
        </p>
      </div>

      {query.isLoading ? (
        <Skeleton className="h-56 w-full" />
      ) : query.isError ? (
        <EmptyState
          description={
            query.error instanceof ApiError && query.error.isEndpointUnavailable
              ? "Candidate listings are unavailable until the elections backend API is running."
              : "Unable to load candidate directory."
          }
          title="Candidate Directory Unavailable"
        />
      ) : candidates.length === 0 ? (
        <EmptyState
          description="No approved public candidate nominations are currently published."
          title="No Candidates Published"
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {candidates.map((c) => (
            <Card key={c.id} className="flex flex-col justify-between" variant="default">
              <div>
                <p className="text-xs font-semibold text-olive-deep">{c.electionTitle}</p>
                <h2 className="mt-2 font-heading text-lg font-bold">{c.name}</h2>
                <p className="text-xs text-dark-olive/70">
                  {c.isIndependent ? "Independent" : c.partyOrAffiliation}
                  {c.constituencyName ? ` · ${c.constituencyName}` : ""}
                </p>
                <p className="mt-3 text-sm text-dark-olive/80">{c.bio}</p>
              </div>
              {c.publicDisclosureSummary && (
                <p className="mt-4 border-t border-soft-border pt-3 text-xs text-dark-olive/65">
                  Disclosure: {c.publicDisclosureSummary}
                </p>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
