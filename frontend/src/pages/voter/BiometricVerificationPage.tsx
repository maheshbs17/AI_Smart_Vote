import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AlertCircle, CheckCircle2, ShieldCheck } from "lucide-react";
import { verificationApi, ApiError } from "../../services/api";
import type { VerificationSession } from "../../types";
import { useUiStore } from "../../stores/uiStore";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { StatusBadge } from "../../components/ui/Badge";
import { WebcamPreview } from "../../components/webcam/WebcamPreview";
import { VerificationStepper } from "../../components/verification/VerificationStepper";
import { ChallengeTimer } from "../../components/verification/ChallengeTimer";

type Stage = 1 | 2 | 3 | 4 | 5;

export function BiometricVerificationPage() {
  const { electionId = "" } = useParams();
  const navigate = useNavigate();
  const setDistractionFreeMode = useUiStore((s) => s.setDistractionFreeMode);

  const [session, setSession] = useState<VerificationSession | null>(null);
  const [stage, setStage] = useState<Stage>(1);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const startVerification = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const s = await verificationApi.startSession(electionId);
      setSession(s);
      setStage(1);
    } catch (err) {
      setError(
        err instanceof ApiError && err.isEndpointUnavailable
          ? "Verification session API (/api/v1/verification-sessions) is not yet available on the backend."
          : err instanceof Error
            ? err.message
            : "Could not start verification session.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [electionId]);

  useEffect(() => {
    setDistractionFreeMode(true);
    void startVerification();
    return () => setDistractionFreeMode(false);
  }, [setDistractionFreeMode, startVerification]);

  const handleFaceSubmit = async (imageBase64: string) => {
    if (!session) return;
    setIsSubmitting(true);
    setError(null);
    try {
      const res = await verificationApi.submitFace(session.sessionId, imageBase64);
      setSession(res.session);
      if (res.passed) {
        setStage(2);
      } else {
        setError(res.detail);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Face verification failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLivenessSubmit = async (imageBase64: string) => {
    if (!session) return;
    setIsSubmitting(true);
    setError(null);
    try {
      const res = await verificationApi.submitLiveness(session.sessionId, [imageBase64]);
      setSession(res.session);
      if (res.passed) {
        setStage(3);
      } else {
        setError(res.detail);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Liveness verification failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleIrisSubmit = async (imageBase64: string) => {
    if (!session) return;
    setIsSubmitting(true);
    setError(null);
    try {
      const res = await verificationApi.submitIris(session.sessionId, imageBase64);
      setSession(res.session);
      if (res.passed) {
        setStage(4);
      } else {
        setError(res.detail);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Iris verification failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const stepItems = [
    {
      id: "face",
      label: "Face",
      status:
        session?.faceStatus === "passed"
          ? ("completed" as const)
          : stage === 1
            ? ("active" as const)
            : ("pending" as const),
    },
    {
      id: "liveness",
      label: "Liveness",
      status:
        session?.livenessStatus === "passed"
          ? ("completed" as const)
          : stage === 2
            ? ("active" as const)
            : ("pending" as const),
    },
    {
      id: "iris",
      label: "Iris",
      status:
        session?.irisStatus === "passed"
          ? ("completed" as const)
          : stage === 3
            ? ("active" as const)
            : ("pending" as const),
    },
    {
      id: "multimodal",
      label: "Multimodal",
      status: stage === 4 ? ("active" as const) : stage > 4 ? ("completed" as const) : ("pending" as const),
    },
    {
      id: "eligibility",
      label: "Eligibility",
      status: stage === 5 ? ("active" as const) : ("pending" as const),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-olive-deep">
            Distraction-Free Identity Check
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-dark-olive">
            Multimodal Biometric Verification
          </h1>
        </div>
        <Link to="/voter/elections">
          <Button size="sm" variant="outline">
            Cancel & Return
          </Button>
        </Link>
      </div>

      <VerificationStepper steps={stepItems} />

      {error && (
        <div
          className="flex items-start gap-2.5 rounded-2xl border border-terracotta/40 bg-terracotta-soft p-4 text-xs font-medium text-terracotta-deep"
          role="alert"
        >
          <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="flex-1 space-y-2">
            <p>{error}</p>
            <p className="text-dark-olive/80">
              Biometric failure never automatically disenfranchises an eligible
              citizen. If you cannot complete camera verification, visit your
              assigned polling station or contact a Polling Officer for an
              authorized alternative verification pathway.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={() => void startVerification()}
                size="sm"
                variant="outline"
              >
                Restart Verification Session
              </Button>
              <Link to="/contact">
                <Button size="sm" variant="secondary">
                  Request Polling Officer Assistance
                </Button>
              </Link>
            </div>
          </div>
        </div>
      )}

      {isLoading ? (
        <Card className="p-8 text-center text-sm text-dark-olive/70" variant="default">
          Initializing server-issued verification session...
        </Card>
      ) : !session ? null : (
        <>
          {stage === 1 && (
            <Card className="space-y-4" variant="default">
              <h2 className="font-heading text-xl font-bold">Stage 1: Face Recognition</h2>
              <p className="text-sm text-dark-olive/75">
                Align your face within the oval guide in clear lighting.
              </p>
              <WebcamPreview
                captureLabel="Verify Face"
                isProcessing={isSubmitting}
                onCapture={(img) => void handleFaceSubmit(img)}
                overlay="face"
              />
            </Card>
          )}

          {stage === 2 && (
            <Card className="space-y-4" variant="default">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-heading text-xl font-bold">
                  Stage 2: Randomized Liveness Challenge
                </h2>
                {session.challenge && (
                  <ChallengeTimer
                    expiresAt={session.challenge.expiresAt}
                    onExpire={() =>
                      setError("Liveness challenge expired. Please start a new session.")
                    }
                  />
                )}
              </div>
              <div className="rounded-2xl border border-terracotta/30 bg-terracotta-soft p-4">
                <p className="text-xs font-bold uppercase text-terracotta-deep">
                  Server-Issued Instruction
                </p>
                <p className="mt-1 font-heading text-lg font-bold text-dark-olive">
                  {session.challenge?.instruction ?? "Follow the on-screen liveness prompt"}
                </p>
              </div>
              <WebcamPreview
                captureLabel="Submit Liveness Frame"
                isProcessing={isSubmitting}
                onCapture={(img) => void handleLivenessSubmit(img)}
                overlay="face"
              />
            </Card>
          )}

          {stage === 3 && (
            <Card className="space-y-4" variant="default">
              <h2 className="font-heading text-xl font-bold">Stage 3: Iris Recognition</h2>
              <p className="text-sm text-dark-olive/75">
                Position your eyes inside the alignment circles. Low-quality
                frames are rejected by the backend.
              </p>
              <WebcamPreview
                captureLabel="Verify Iris"
                isProcessing={isSubmitting}
                onCapture={(img) => void handleIrisSubmit(img)}
                overlay="iris"
              />
            </Card>
          )}

          {stage === 4 && (
            <Card className="space-y-5" variant="default">
              <h2 className="font-heading text-xl font-bold">
                Stage 4: Backend Multimodal Outcomes
              </h2>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-soft-border p-4">
                  <p className="text-xs font-semibold text-dark-olive/60">Face</p>
                  <StatusBadge className="mt-2" variant={session.faceStatus === "passed" ? "success" : "error"}>
                    {session.faceStatus}
                  </StatusBadge>
                </div>
                <div className="rounded-2xl border border-soft-border p-4">
                  <p className="text-xs font-semibold text-dark-olive/60">Liveness</p>
                  <StatusBadge className="mt-2" variant={session.livenessStatus === "passed" ? "success" : "error"}>
                    {session.livenessStatus}
                  </StatusBadge>
                </div>
                <div className="rounded-2xl border border-soft-border p-4">
                  <p className="text-xs font-semibold text-dark-olive/60">Iris</p>
                  <StatusBadge className="mt-2" variant={session.irisStatus === "passed" ? "success" : "error"}>
                    {session.irisStatus}
                  </StatusBadge>
                </div>
              </div>
              <Button onClick={() => setStage(5)} variant="primary">
                Check Election Eligibility
              </Button>
            </Card>
          )}

          {stage === 5 && (
            <Card className="space-y-5" variant="default">
              <div className="flex items-center gap-3">
                <ShieldCheck aria-hidden="true" className="h-7 w-7 text-olive-deep" />
                <h2 className="font-heading text-xl font-bold">
                  Stage 5: Eligibility & Ballot Authorization
                </h2>
              </div>
              <p className="text-sm text-dark-olive/80">
                Overall session status:{" "}
                <strong className="uppercase">{session.overallStatus}</strong>
              </p>
              {session.overallStatus === "verified" ? (
                <Button
                  onClick={() =>
                    navigate(
                      `/voter/ballot/${electionId}?session=${encodeURIComponent(
                        session.sessionId,
                      )}`,
                    )
                  }
                  variant="primary"
                >
                  <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
                  Proceed to Digital Ballot
                </Button>
              ) : (
                <p className="text-xs font-medium text-terracotta-deep">
                  Ballot access is only unlocked when the backend confirms
                  overall verification status as &ldquo;verified&rdquo;.
                </p>
              )}
            </Card>
          )}
        </>
      )}
    </div>
  );
}
