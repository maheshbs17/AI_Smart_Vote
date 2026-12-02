import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, ShieldCheck } from "lucide-react";
import { pollingOfficerApi, ApiError } from "../../services/api";
import type { UserProfile } from "../../types";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { Button } from "../../components/ui/Button";
import { StatusBadge } from "../../components/ui/Badge";
import { EmptyState } from "../../components/ui/EmptyState";
import { useUiStore } from "../../stores/uiStore";

export function PollingOfficerDashboardPage() {
  const addToast = useUiStore((s) => s.addToast);
  const [voterIdQuery, setVoterIdQuery] = useState("");
  const [foundVoter, setFoundVoter] = useState<UserProfile | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [incidentSummary, setIncidentSummary] = useState("");

  const stationQuery = useQuery({
    queryKey: ["polling-station"],
    queryFn: () => pollingOfficerApi.getStation(),
    retry: false,
  });

  const handleLookup = async (e: FormEvent) => {
    e.preventDefault();
    setLookupError(null);
    setFoundVoter(null);
    try {
      const voter = await pollingOfficerApi.lookupVoter(voterIdQuery.trim());
      setFoundVoter(voter);
    } catch (err) {
      setLookupError(
        err instanceof ApiError && err.isEndpointUnavailable
          ? "Voter lookup endpoint (/api/v1/polling-officer/voters/{id}) is not yet available."
          : err instanceof Error
            ? err.message
            : "Voter not found.",
      );
    }
  };

  const handleAssist = async () => {
    if (!foundVoter?.voterId) return;
    try {
      await pollingOfficerApi.recordAssistance({
        voterId: foundVoter.voterId,
        reason: "Biometric capture difficulty",
        pathway: "Authorized in-person polling officer verification",
      });
      addToast({ title: "Assistance pathway recorded", variant: "success" });
    } catch (err) {
      addToast({
        title: "Could not record assistance",
        description: err instanceof Error ? err.message : "Backend unavailable.",
        variant: "error",
      });
    }
  };

  const handleIncident = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await pollingOfficerApi.reportIncident({
        summary: incidentSummary,
        severity: "medium",
      });
      setIncidentSummary("");
      addToast({ title: "Station incident reported", variant: "success" });
    } catch (err) {
      addToast({
        title: "Incident submission failed",
        description: err instanceof Error ? err.message : "Backend unavailable.",
        variant: "error",
      });
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-olive-deep">
          Polling Station Operations
        </p>
        <h1 className="mt-1 font-display text-3xl font-semibold text-dark-olive">
          Polling Officer Portal
        </h1>
      </div>

      <Card variant="lavender">
        <div className="flex items-center gap-3">
          <ShieldCheck aria-hidden="true" className="h-5 w-5 text-dark-olive" />
          <p className="text-xs font-medium text-dark-olive">
            Polling officers verify voter eligibility and provide authorized
            biometric assistance. Individual candidate selections are never
            accessible.
          </p>
        </div>
      </Card>

      {stationQuery.data ? (
        <Card variant="default">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-heading text-xl font-bold">
                {stationQuery.data.name} ({stationQuery.data.code})
              </h2>
              <p className="text-xs text-dark-olive/70">{stationQuery.data.address}</p>
            </div>
            <StatusBadge variant={stationQuery.data.status === "open" ? "success" : "info"}>
              Station: {stationQuery.data.status}
            </StatusBadge>
          </div>
        </Card>
      ) : stationQuery.isError ? (
        <EmptyState
          description="Assigned polling station endpoint (/api/v1/polling-officer/station) is not yet available on the backend."
          title="Station Status Pending"
        />
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-4" variant="default">
          <h2 className="font-heading text-lg font-bold">
            Authorized Voter Lookup & Assistance
          </h2>
          <form className="flex gap-2" onSubmit={handleLookup}>
            <Input
              aria-label="Voter ID"
              onChange={(e) => setVoterIdQuery(e.target.value)}
              placeholder="Enter Authorized Voter ID..."
              required
              value={voterIdQuery}
            />
            <Button type="submit" variant="primary">
              <Search aria-hidden="true" className="h-4 w-4" />
              Lookup
            </Button>
          </form>

          {lookupError && (
            <p className="text-xs font-medium text-terracotta-deep" role="alert">
              {lookupError}
            </p>
          )}

          {foundVoter && (
            <div className="space-y-3 rounded-2xl border border-soft-border bg-ivory-warm p-4 text-sm">
              <p className="font-heading font-bold">{foundVoter.fullName}</p>
              <p className="text-xs text-dark-olive/75">
                Constituency: {foundVoter.constituency ?? "—"} · Roll:{" "}
                {foundVoter.electoralRollStatus ?? "pending"}
              </p>
              <Button onClick={() => void handleAssist()} size="sm" variant="secondary">
                Initiate Authorized Alternative Verification
              </Button>
            </div>
          )}
        </Card>

        <Card className="space-y-4" variant="default">
          <h2 className="font-heading text-lg font-bold">Report Station Incident</h2>
          <form className="space-y-3" onSubmit={handleIncident}>
            <Input
              label="Incident summary"
              onChange={(e) => setIncidentSummary(e.target.value)}
              placeholder="Describe hardware, lighting, or queue issue..."
              required
              value={incidentSummary}
            />
            <Button type="submit" variant="outline">
              Log Station Incident
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
