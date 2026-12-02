import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { candidatePortalApi, ApiError } from "../../services/api";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { Button } from "../../components/ui/Button";
import { StatusBadge } from "../../components/ui/Badge";
import { EmptyState } from "../../components/ui/EmptyState";
import { useUiStore } from "../../stores/uiStore";

export function CandidatePortalPage() {
  const qc = useQueryClient();
  const addToast = useUiStore((s) => s.addToast);
  const [electionId, setElectionId] = useState("");
  const [name, setName] = useState("");
  const [partyOrAffiliation, setPartyOrAffiliation] = useState("");
  const [constituencyName, setConstituencyName] = useState("");
  const [bio, setBio] = useState("");

  const nominationsQuery = useQuery({
    queryKey: ["candidate-nominations"],
    queryFn: () => candidatePortalApi.getMyNominations(),
    retry: false,
  });

  const submitMutation = useMutation({
    mutationFn: () =>
      candidatePortalApi.submitNomination({
        electionId,
        name,
        partyOrAffiliation,
        constituencyName,
        bio,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["candidate-nominations"] });
      addToast({ title: "Nomination submitted for review", variant: "success" });
    },
    onError: (err) => {
      addToast({
        title: "Submission failed",
        description: err instanceof Error ? err.message : "Backend unavailable.",
        variant: "error",
      });
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    submitMutation.mutate();
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-olive-deep">
          Nomination & Disclosure Portal
        </p>
        <h1 className="mt-1 font-display text-3xl font-semibold text-dark-olive">
          Candidate Management Portal
        </h1>
        <p className="mt-1 text-xs text-dark-olive/75">
          All nominations require Election Authority review. Candidates cannot
          modify official ballot entries after approval.
        </p>
      </div>

      <Card variant="default">
        <h2 className="font-heading text-lg font-bold">Submit Election Nomination</h2>
        <form className="mt-4 grid gap-4 sm:grid-cols-2" onSubmit={handleSubmit}>
          <Input
            label="Election ID"
            onChange={(e) => setElectionId(e.target.value)}
            required
            value={electionId}
          />
          <Input
            label="Candidate Full Name"
            onChange={(e) => setName(e.target.value)}
            required
            value={name}
          />
          <Input
            label="Political Party or Independent"
            onChange={(e) => setPartyOrAffiliation(e.target.value)}
            required
            value={partyOrAffiliation}
          />
          <Input
            label="Constituency"
            onChange={(e) => setConstituencyName(e.target.value)}
            required
            value={constituencyName}
          />
          <div className="sm:col-span-2">
            <Input
              label="Candidate Profile & Public Disclosure"
              onChange={(e) => setBio(e.target.value)}
              required
              value={bio}
            />
          </div>
          <div className="sm:col-span-2">
            <Button isLoading={submitMutation.isPending} type="submit" variant="primary">
              Submit Nomination for Review
            </Button>
          </div>
        </form>
      </Card>

      {nominationsQuery.isError ? (
        <EmptyState
          description={
            nominationsQuery.error instanceof ApiError &&
            nominationsQuery.error.isEndpointUnavailable
              ? "Candidate nominations endpoint (/api/v1/candidate/nominations) is not yet available."
              : "Unable to load nominations."
          }
          title="Nominations Unavailable"
        />
      ) : (
        <div className="space-y-3">
          {(nominationsQuery.data ?? []).map((nom) => (
            <Card key={nom.id} className="flex items-center justify-between gap-4" variant="default">
              <div>
                <h3 className="font-heading text-base font-bold">{nom.name}</h3>
                <p className="text-xs text-dark-olive/70">
                  {nom.partyOrAffiliation} · {nom.constituencyName ?? "Constituency pending"}
                </p>
              </div>
              <StatusBadge variant={nom.nominationStatus === "approved" ? "success" : "info"}>
                {nom.nominationStatus ?? "submitted"}
              </StatusBadge>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
