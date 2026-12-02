import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { AlertCircle, ShieldCheck } from "lucide-react";
import { electionApi, ApiError } from "../../services/api";
import { useUiStore } from "../../stores/uiStore";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { Dialog } from "../../components/ui/Dialog";
import { Skeleton } from "../../components/ui/Skeleton";
import { EmptyState } from "../../components/ui/EmptyState";
import { CandidateCard } from "../../components/voting/CandidateCard";

export function DigitalBallotPage() {
  const { t } = useTranslation();
  const { electionId = "" } = useParams();
  const [searchParams] = useSearchParams();
  const verificationSessionId = searchParams.get("session") ?? "";
  const navigate = useNavigate();
  const setDistractionFreeMode = useUiStore((s) => s.setDistractionFreeMode);

  // Ephemeral React state only — never persisted to localStorage or logs
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    setDistractionFreeMode(true);
    return () => setDistractionFreeMode(false);
  }, [setDistractionFreeMode]);

  const electionQuery = useQuery({
    queryKey: ["ballot-election", electionId],
    queryFn: ({ signal }) => electionApi.get(electionId, signal),
    enabled: Boolean(electionId),
    retry: false,
  });

  if (electionQuery.isLoading) {
    return <Skeleton className="h-80 w-full" />;
  }

  if (electionQuery.isError || !electionQuery.data) {
    return (
      <EmptyState
        description={
          electionQuery.error instanceof ApiError &&
          electionQuery.error.isEndpointUnavailable
            ? "The ballot endpoint (/api/v1/elections/{id}) is not yet available on the backend."
            : "Unable to load ballot."
        }
        title="Ballot Unavailable"
      />
    );
  }

  const election = electionQuery.data;
  const candidates = election.candidates ?? [];
  const selectedCandidate = candidates.find((c) => c.id === selectedCandidateId);

  const handleConfirmSubmit = async () => {
    if (!selectedCandidateId || isSubmitting) return;
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const receipt = await electionApi.castBallot(electionId, {
        candidateId: selectedCandidateId,
        verificationSessionId,
      });
      // Clear selection immediately and pass only the generic receipt
      setSelectedCandidateId(null);
      setReviewOpen(false);
      navigate("/voter/confirmation", { state: { receipt }, replace: true });
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Ballot submission failed. Your vote was not recorded.",
      );
      setReviewOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="flex flex-wrap items-center justify-between gap-4" variant="ivory">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-olive-deep">
            {t("voting.ballotTitle")}
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-dark-olive">
            {election.title}
          </h1>
          <p className="mt-1 text-sm text-dark-olive/75">{election.instructions}</p>
        </div>
        <div className="flex items-center gap-2 text-xs font-medium text-olive-deep">
          <ShieldCheck aria-hidden="true" className="h-4 w-4" />
          <span>{t("voting.ballotNotice")}</span>
        </div>
      </Card>

      {submitError && (
        <div
          className="flex items-start gap-2.5 rounded-2xl border border-terracotta/40 bg-terracotta-soft p-4 text-xs font-medium text-terracotta-deep"
          role="alert"
        >
          <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{submitError}</span>
        </div>
      )}

      {candidates.length === 0 ? (
        <EmptyState
          description="No candidates are configured for this election."
          title="Empty Ballot"
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {candidates.map((cand) => (
            <CandidateCard
              key={cand.id}
              candidate={cand}
              onSelect={setSelectedCandidateId}
              selected={selectedCandidateId === cand.id}
            />
          ))}
          {election.notaEnabled && (
            <CandidateCard
              candidate={{
                id: "NOTA",
                electionId: election.id,
                name: "None of the Above (NOTA)",
                partyOrAffiliation: "Official Ballot Option",
                bio: "Exercise your right to abstain from selecting any listed candidate.",
              }}
              onSelect={setSelectedCandidateId}
              selected={selectedCandidateId === "NOTA"}
            />
          )}
        </div>
      )}

      <div className="flex justify-end border-t border-soft-border pt-6">
        <Button
          disabled={!selectedCandidateId || isSubmitting}
          onClick={() => setReviewOpen(true)}
          size="lg"
          variant="primary"
        >
          {t("voting.reviewSelection")}
        </Button>
      </div>

      <Dialog
        description="Please review your choice carefully. Once submitted, your ballot cannot be changed or traced."
        onClose={() => !isSubmitting && setReviewOpen(false)}
        open={reviewOpen}
        title="Confirm Your Selection"
      >
        {selectedCandidate && (
          <div className="space-y-5">
            <div className="rounded-2xl border border-soft-border bg-ivory-warm p-4">
              <p className="text-xs font-semibold uppercase text-dark-olive/60">
                Selected Candidate
              </p>
              <p className="mt-1 font-heading text-lg font-bold text-dark-olive">
                {selectedCandidate.name}
              </p>
              <p className="text-xs text-olive-deep">
                {selectedCandidate.partyOrAffiliation}
              </p>
            </div>
            <div className="flex justify-end gap-3">
              <Button
                disabled={isSubmitting}
                onClick={() => setReviewOpen(false)}
                variant="outline"
              >
                Change Selection
              </Button>
              <Button
                isLoading={isSubmitting}
                onClick={() => void handleConfirmSubmit()}
                variant="primary"
              >
                {isSubmitting ? t("voting.submitting") : t("voting.confirmVote")}
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
