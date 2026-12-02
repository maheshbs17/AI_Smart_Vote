import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { CheckCircle2 } from "lucide-react";
import type { VoteReceipt } from "../../types";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";

export function VoteConfirmationPage() {
  const { t } = useTranslation();
  const location = useLocation();
  const receipt = (location.state as { receipt?: VoteReceipt } | null)?.receipt;

  return (
    <div className="mx-auto max-w-xl py-8">
      <Card className="space-y-6 p-8 text-center" variant="default">
        <CheckCircle2 aria-hidden="true" className="mx-auto h-14 w-14 text-olive-deep" />
        <div>
          <h1 className="font-display text-3xl font-semibold text-dark-olive">
            {t("voting.confirmationTitle")}
          </h1>
          <p className="mt-2 text-sm text-dark-olive/75">
            {t("voting.confirmationSubtitle")}
          </p>
        </div>

        {receipt ? (
          <div className="rounded-2xl border border-soft-border bg-ivory-warm/70 p-5 text-left text-sm">
            <div className="flex justify-between py-1">
              <span className="text-dark-olive/65">Election</span>
              <span className="font-semibold text-dark-olive">{receipt.electionTitle}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-dark-olive/65">Generic Receipt ID</span>
              <span className="font-mono text-xs font-bold text-dark-olive">
                {receipt.receiptId}
              </span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-dark-olive/65">Recorded At</span>
              <span className="text-xs text-dark-olive">
                {new Date(receipt.recordedAt).toLocaleString()}
              </span>
            </div>
          </div>
        ) : (
          <p className="text-xs text-dark-olive/70">
            No active receipt in navigation state. Check Voting Status for
            participation confirmation.
          </p>
        )}

        <p className="text-xs text-dark-olive/65">{t("voting.receiptNote")}</p>

        <div className="flex flex-wrap justify-center gap-3">
          <Link to="/voter">
            <Button variant="primary">Return to Dashboard</Button>
          </Link>
          <Link to="/contact">
            <Button variant="outline">Support Information</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
