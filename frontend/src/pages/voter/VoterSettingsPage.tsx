import { useState } from "react";
import { consentApi, ApiError } from "../../services/api";
import { useAuthStore } from "../../stores/authStore";
import { useUiStore } from "../../stores/uiStore";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { Dialog } from "../../components/ui/Dialog";
import { LanguageSelector } from "../../components/ui/LanguageSelector";
import { StatusBadge } from "../../components/ui/Badge";

export function VoterSettingsPage() {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const addToast = useUiStore((s) => s.addToast);
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleWithdraw = async () => {
    setIsDeleting(true);
    try {
      await consentApi.withdrawAndDeleteBiometrics();
      if (user) {
        setUser({
          ...user,
          consentGranted: false,
          faceEnrolled: false,
          irisEnrolled: false,
        });
      }
      addToast({
        title: "Consent withdrawn & templates deleted",
        variant: "success",
      });
      setConfirmWithdraw(false);
    } catch (err) {
      addToast({
        title: "Action failed",
        description:
          err instanceof ApiError && err.isEndpointUnavailable
            ? "Biometric deletion endpoint (/api/v1/biometrics) is not yet available."
            : err instanceof Error
              ? err.message
              : "Could not delete biometric templates.",
        variant: "error",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-semibold text-dark-olive">
        Account & Privacy Settings
      </h1>

      <Card className="flex flex-wrap items-center justify-between gap-4" variant="default">
        <div>
          <h2 className="font-heading text-lg font-bold">Interface Language</h2>
          <p className="text-xs text-dark-olive/70">
            Switch between English, Kannada, and Hindi.
          </p>
        </div>
        <LanguageSelector />
      </Card>

      <Card className="space-y-4" variant="terracotta">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-heading text-lg font-bold">
            Biometric Consent & Template Deletion
          </h2>
          <StatusBadge variant={user?.consentGranted ? "success" : "neutral"}>
            {user?.consentGranted ? "Consent Active" : "No Active Consent"}
          </StatusBadge>
        </div>
        <p className="text-sm text-dark-olive/80">
          Withdrawing consent immediately instructs the backend to delete your
          encrypted face and iris templates. You will not be able to use
          biometric verification unless you re-enroll.
        </p>
        <Button
          onClick={() => setConfirmWithdraw(true)}
          variant="danger"
        >
          Withdraw Consent & Delete Biometric Data
        </Button>
      </Card>

      <Dialog
        description="This will permanently erase your enrolled face and iris templates from the backend."
        onClose={() => setConfirmWithdraw(false)}
        open={confirmWithdraw}
        title="Confirm Biometric Deletion"
      >
        <div className="flex justify-end gap-3">
          <Button onClick={() => setConfirmWithdraw(false)} variant="outline">
            Cancel
          </Button>
          <Button isLoading={isDeleting} onClick={() => void handleWithdraw()} variant="danger">
            Delete Templates
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
