import { Card } from "../../components/ui/Card";

export function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-14 sm:px-8">
      <h1 className="font-display text-4xl font-semibold text-dark-olive">
        Privacy Policy
      </h1>
      <Card className="space-y-4 text-sm leading-relaxed text-dark-olive/80" variant="default">
        <p>
          AI Smart Vote collects only the minimum personal and electoral roll
          information authorized for voter verification and election
          administration.
        </p>
        <p>
          Biometric templates (face embeddings and iris templates) are collected
          only after explicit informed consent, encrypted with externally
          managed keys, and erased upon consent withdrawal.
        </p>
        <p>
          Candidate selections are never stored in browser persistent storage,
          application logs, telemetry, or voter receipts.
        </p>
      </Card>
    </div>
  );
}
