import { useState, type FormEvent } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { adminApi, ApiError } from "../../services/api";
import type { UserProfile } from "../../types";
import { DataTable, type Column } from "../../components/ui/DataTable";
import { StatusBadge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/EmptyState";
import { Input } from "../../components/ui/Input";
import { Skeleton } from "../../components/ui/Skeleton";
import { useAuthStore } from "../../stores/authStore";
import { useDemoStore } from "../../stores/demoStore";
import { createDemoProfile, DEMO_ROLES } from "../../services/demoAuth";
import { useUiStore } from "../../stores/uiStore";

export function AdminVotersPage() {
  const isDemo = useAuthStore((state) => state.isDemo);
  return isDemo ? <DemoElectoralRoll /> : <LiveElectoralRoll />;
}

function LiveElectoralRoll() {
  const qc = useQueryClient();
  const addToast = useUiStore((s) => s.addToast);
  const [addingEntry, setAddingEntry] = useState(false);

  const query = useQuery({
    queryKey: ["admin-voters"],
    queryFn: () => adminApi.listVoters(),
    retry: false,
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<UserProfile> }) =>
      adminApi.updateVoter(id, updates),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin-voters"] });
      addToast({ title: "Voter status updated", variant: "success" });
    },
    onError: (err) => {
      addToast({
        title: "Update failed",
        description: err instanceof Error ? err.message : "Could not update voter.",
        variant: "error",
      });
    },
  });

  const addEntry = useMutation({
    mutationFn: adminApi.addRollEntry,
    onSuccess: () => {
      setAddingEntry(false);
      addToast({ title: "Mock electoral-roll entry added", variant: "success" });
    },
  });

  const submitEntry = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    addEntry.mutate({
      fullName: String(fields.get("fullName")),
      voterId: String(fields.get("voterId")),
      dateOfBirth: String(fields.get("dateOfBirth")),
    });
  };

  if (query.isLoading) return <Skeleton className="h-64 w-full" />;

  if (query.isError) {
    return (
      <EmptyState
        description={
          query.error instanceof ApiError && query.error.isEndpointUnavailable
            ? "The voter management endpoint (/api/v1/admin/voters) is not yet available."
            : "Unable to load voters."
        }
        title="Voter Management Unavailable"
      />
    );
  }

  const columns: Column<UserProfile>[] = [
    { key: "name", header: "Name", render: (v) => v.fullName },
    { key: "email", header: "Email", render: (v) => v.email },
    { key: "voterId", header: "Voter ID", render: (v) => v.voterId ?? "—" },
    {
      key: "roll",
      header: "Mock electoral roll",
      render: (v) => (
        <StatusBadge variant={v.electoralRollStatus === "verified" ? "success" : "neutral"}>
          {v.electoralRollStatus === "verified" ? "Verified" : (v.electoralRollStatus ?? "pending").replaceAll("_", " ")}
        </StatusBadge>
      ),
    },
    {
      key: "biometrics",
      header: "Biometrics",
      render: (v) => (
        <StatusBadge variant={v.faceEnrolled ? "success" : "neutral"}>
          {v.faceEnrolled ? "Enrolled" : "Pending"}
        </StatusBadge>
      ),
    },
    {
      key: "status",
      header: "Account",
      render: (v) => (
        <StatusBadge variant={v.isActive ? "success" : "error"}>
          {v.isActive ? "Active" : "Deactivated"}
        </StatusBadge>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (v) => (
        <div className="flex flex-wrap gap-2">
          {v.isActive && v.electoralRollStatus !== "verified" && (
            <Button disabled={toggleMutation.isPending} onClick={() => toggleMutation.mutate({ id: v.id, updates: { electoralRollStatus: "verified" } })} size="sm" variant="primary">
              Verify Roll
            </Button>
          )}
          <Button disabled={toggleMutation.isPending} onClick={() => toggleMutation.mutate({ id: v.id, updates: { isActive: !v.isActive } })} size="sm" variant="outline">
            {v.isActive ? "Deactivate" : "Activate"}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-semibold text-dark-olive">Voter Management</h1>
        {!addingEntry && <Button variant="primary" onClick={() => { addEntry.reset(); setAddingEntry(true); }}>Add Roll Entry</Button>}
      </div>
      {addingEntry && (
        <Card className="space-y-4">
          <h2 className="font-heading text-xl font-bold">Add a citizen to the mock electoral roll</h2>
          <p className="text-sm text-dark-olive/75">Enter details from your institution’s approved mock roll. The citizen creates their own sign-in account.</p>
          <form className="grid gap-4 sm:grid-cols-3" onSubmit={submitEntry}>
            <Input label="Full name" maxLength={150} name="fullName" required />
            <Input autoCapitalize="characters" label="Voter ID" maxLength={64} name="voterId" required />
            <Input label="Date of birth" name="dateOfBirth" required type="date" />
            {addEntry.isError && <p className="text-sm text-terracotta-deep sm:col-span-3" role="alert">{addEntry.error.message}</p>}
            <div className="flex flex-wrap gap-2 sm:col-span-3">
              <Button isLoading={addEntry.isPending} type="submit" variant="primary">Save Roll Entry</Button>
              <Button disabled={addEntry.isPending} onClick={() => setAddingEntry(false)} type="button" variant="outline">Cancel</Button>
            </div>
          </form>
        </Card>
      )}
      <DataTable
        columns={columns}
        data={query.data ?? []}
        searchFilter={(v, q) =>
          v.fullName.toLowerCase().includes(q) ||
          (v.email ?? "").toLowerCase().includes(q) ||
          (v.voterId ?? "").toLowerCase().includes(q)
        }
        searchPlaceholder="Search by name, email, or voter ID..."
      />
    </div>
  );
}

function DemoElectoralRoll() {
  const navigate = useNavigate();
  const role = useAuthStore((state) => state.user?.role ?? "election_authority");
  const citizens = useDemoStore((state) => state.citizens);
  const addCitizen = useDemoStore((state) => state.addCitizen);
  const reviewCitizen = useDemoStore((state) => state.reviewCitizen);
  const openCitizen = (id: string) => {
    useDemoStore.getState().selectCitizen(id);
    useAuthStore.getState().setDemoUser(createDemoProfile(DEMO_ROLES[0]));
    navigate("/citizen");
  };
  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-semibold text-dark-olive">Demo Electoral Roll</h1>
      <Card className="space-y-4">
        <p className="text-sm text-dark-olive/80">Add a sample citizen, review their demo roll status, then open their citizen portal. Records stay in this demo session.</p>
        <Button onClick={() => addCitizen(role)} variant="primary">
          Add Demo Citizen
        </Button>
      </Card>
        <DataTable
          data={citizens}
          columns={[
            { key: "name", header: "Sample citizen", render: (citizen) => citizen.name },
            { key: "roll", header: "Mock roll status", render: (citizen) => (
              <StatusBadge variant={citizen.reviewed ? "success" : "neutral"}>
                {citizen.reviewed ? "Demo Roll Verified" : "Pending Review"}
              </StatusBadge>
            ) },
            { key: "actions", header: "Actions", render: (citizen) => (
              <div className="flex flex-wrap gap-2">
                <Button disabled={citizen.reviewed} onClick={() => reviewCitizen(citizen.id, role)} size="sm" variant="outline">
                  Verify Demo Roll
                </Button>
                <Button onClick={() => openCitizen(citizen.id)} size="sm" variant="outline">
                  Open as Citizen
                </Button>
              </div>
            ) },
          ]}
        />
    </div>
  );
}
