import { useState, type FormEvent } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { adminApi, ApiError } from "../../services/api";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { Select } from "../../components/ui/Select";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { useUiStore } from "../../stores/uiStore";

export function AdminCandidatesPage() {
  const addToast = useUiStore((s) => s.addToast);
  const [electionId, setElectionId] = useState("");
  const [name, setName] = useState("");
  const [affiliation, setAffiliation] = useState("");
  const [bio, setBio] = useState("");

  const electionsQuery = useQuery({
    queryKey: ["admin-elections"],
    queryFn: () => adminApi.listElections(),
    retry: false,
  });

  const addMutation = useMutation({
    mutationFn: () =>
      adminApi.addCandidate(electionId || electionsQuery.data?.[0]?.id || "", {
        name,
        partyOrAffiliation: affiliation,
        bio,
      }),
    onSuccess: () => {
      setName("");
      setAffiliation("");
      setBio("");
      addToast({ title: "Candidate added", variant: "success" });
    },
    onError: (err) => {
      addToast({
        title: "Failed to add candidate",
        description: err instanceof Error ? err.message : "Backend error.",
        variant: "error",
      });
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    addMutation.mutate();
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-semibold text-dark-olive">
        Candidate Management
      </h1>

      {electionsQuery.isError ? (
        <EmptyState
          description={
            electionsQuery.error instanceof ApiError &&
            electionsQuery.error.isEndpointUnavailable
              ? "Admin elections endpoint is not yet available on the backend."
              : "Unable to load elections for candidate assignment."
          }
          title="Candidate Management Unavailable"
        />
      ) : (
        <Card variant="default">
          <h2 className="font-heading text-lg font-bold">Add Candidate to Election</h2>
          <form className="mt-4 space-y-4" onSubmit={handleSubmit}>
            <Select
              label="Election"
              onChange={(e) => setElectionId(e.target.value)}
              options={(electionsQuery.data ?? []).map((el) => ({
                value: el.id,
                label: el.title,
              }))}
              value={electionId || electionsQuery.data?.[0]?.id || ""}
            />
            <Input
              label="Candidate Name"
              onChange={(e) => setName(e.target.value)}
              required
              value={name}
            />
            <Input
              label="Affiliation / Department"
              onChange={(e) => setAffiliation(e.target.value)}
              required
              value={affiliation}
            />
            <Input
              label="Short Biography"
              onChange={(e) => setBio(e.target.value)}
              required
              value={bio}
            />
            <Button isLoading={addMutation.isPending} type="submit" variant="primary">
              Add Candidate
            </Button>
          </form>
        </Card>
      )}
    </div>
  );
}
