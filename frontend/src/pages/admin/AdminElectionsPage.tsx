import { useState, type FormEvent } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { adminApi, ApiError } from "../../services/api";
import type { ElectionScope } from "../../types";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { Select } from "../../components/ui/Select";
import { Button } from "../../components/ui/Button";
import { StatusBadge } from "../../components/ui/Badge";
import { EmptyState } from "../../components/ui/EmptyState";
import { Skeleton } from "../../components/ui/Skeleton";
import { useUiStore } from "../../stores/uiStore";

export function AdminElectionsPage() {
  const qc = useQueryClient();
  const addToast = useUiStore((s) => s.addToast);
  const [title, setTitle] = useState("");
  const [scope, setScope] = useState<ElectionScope>("municipal");
  const [description, setDescription] = useState("");
  const [instructions, setInstructions] = useState("Select one candidate and confirm.");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [notaEnabled, setNotaEnabled] = useState(true);

  const query = useQuery({
    queryKey: ["admin-elections"],
    queryFn: () => adminApi.listElections(),
    retry: false,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      adminApi.createElection({
        title,
        scope,
        description,
        instructions,
        startsAt,
        endsAt,
        notaEnabled,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin-elections"] });
      setTitle("");
      setDescription("");
      addToast({ title: "Election created", variant: "success" });
    },
    onError: (err) => {
      addToast({
        title: "Create failed",
        description: err instanceof Error ? err.message : "Could not create election.",
        variant: "error",
      });
    },
  });

  const closeMutation = useMutation({
    mutationFn: (id: string) => adminApi.closeElection(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin-elections"] });
      addToast({ title: "Election closed", variant: "success" });
    },
  });

  const publishMutation = useMutation({
    mutationFn: (id: string) => adminApi.publishResults(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin-elections"] });
      addToast({ title: "Results published", variant: "success" });
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    createMutation.mutate();
  };

  return (
    <div className="space-y-8">
      <h1 className="font-display text-3xl font-semibold text-dark-olive">
        Election Management
      </h1>

      <Card variant="default">
        <h2 className="font-heading text-lg font-bold">Create New Election</h2>
        <form className="mt-4 grid gap-4 sm:grid-cols-2" onSubmit={handleSubmit}>
          <Input
            label="Election Title"
            onChange={(e) => setTitle(e.target.value)}
            required
            value={title}
          />
          <Select
            label="Election Scope"
            onChange={(e) => setScope(e.target.value as ElectionScope)}
            options={[
              { value: "national", label: "National Election" },
              { value: "state", label: "State Election" },
              { value: "municipal", label: "Municipal Election" },
              { value: "local", label: "Local Election" },
            ]}
            value={scope}
          />
          <Input
            label="Ballot Instructions"
            onChange={(e) => setInstructions(e.target.value)}
            required
            value={instructions}
          />
          <label className="flex items-center gap-2 self-end pb-2 text-sm text-dark-olive">
            <input
              checked={notaEnabled}
              className="h-4 w-4 accent-terracotta-deep"
              onChange={(e) => setNotaEnabled(e.target.checked)}
              type="checkbox"
            />
            <span>Enable NOTA (None of the Above)</span>
          </label>
          <Input
            label="Start Date & Time"
            onChange={(e) => setStartsAt(e.target.value)}
            required
            type="datetime-local"
            value={startsAt}
          />
          <Input
            label="End Date & Time"
            onChange={(e) => setEndsAt(e.target.value)}
            required
            type="datetime-local"
            value={endsAt}
          />
          <div className="sm:col-span-2">
            <Input
              label="Description"
              onChange={(e) => setDescription(e.target.value)}
              required
              value={description}
            />
          </div>
          <div className="sm:col-span-2">
            <Button isLoading={createMutation.isPending} type="submit" variant="primary">
              Create Election
            </Button>
          </div>
        </form>
      </Card>

      {query.isLoading ? (
        <Skeleton className="h-48 w-full" />
      ) : query.isError ? (
        <EmptyState
          description={
            query.error instanceof ApiError && query.error.isEndpointUnavailable
              ? "The admin elections endpoint (/api/v1/admin/elections) is not yet available."
              : "Unable to load elections."
          }
          title="Elections Unavailable"
        />
      ) : (
        <div className="space-y-4">
          {(query.data ?? []).map((el) => (
            <Card key={el.id} className="flex flex-wrap items-center justify-between gap-4" variant="default">
              <div>
                <StatusBadge variant={el.status === "open" ? "success" : "info"}>
                  {el.status}
                </StatusBadge>
                <h3 className="mt-2 font-heading text-lg font-bold">{el.title}</h3>
                <p className="text-xs text-dark-olive/70">{el.description}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {el.status === "open" && (
                  <Button
                    onClick={() => closeMutation.mutate(el.id)}
                    size="sm"
                    variant="secondary"
                  >
                    Close Election
                  </Button>
                )}
                {el.status === "closed" && (
                  <Button
                    onClick={() => publishMutation.mutate(el.id)}
                    size="sm"
                    variant="primary"
                  >
                    Authorize Result Publication
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
