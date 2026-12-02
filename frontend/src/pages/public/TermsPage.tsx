import { Card } from "../../components/ui/Card";

export function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-14 sm:px-8">
      <h1 className="font-display text-4xl font-semibold text-dark-olive">
        Terms of Use
      </h1>
      <Card className="space-y-4 text-sm leading-relaxed text-dark-olive/80" variant="default">
        <p>
          AI Smart Vote is provided strictly as an academic prototype for
          controlled institutional mock elections and biometric research
          evaluation.
        </p>
        <p>
          Participants must not attempt to bypass authentication, replay
          biometric captures, or submit automated ballots outside authorized
          evaluation protocols.
        </p>
        <p>
          Biometric processing requires explicit informed consent and may be
          revoked at any time with corresponding template deletion.
        </p>
      </Card>
    </div>
  );
}
