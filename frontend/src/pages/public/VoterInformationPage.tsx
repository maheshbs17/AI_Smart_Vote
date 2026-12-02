import { Link } from "react-router-dom";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";

export function VoterInformationPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-14 sm:px-8">
      <h1 className="font-display text-4xl font-semibold text-dark-olive">
        Voter Information & Eligibility
      </h1>
      <div className="grid gap-6 md:grid-cols-2">
        <Card variant="default">
          <h2 className="font-heading text-lg font-bold">Electoral Roll Verification</h2>
          <p className="mt-2 text-sm leading-relaxed text-dark-olive/75">
            Creating a citizen account does not automatically grant voting
            eligibility. Your voter identification number, constituency, and
            electoral roll status must be verified by the backend Election
            Authority.
          </p>
        </Card>
        <Card variant="lavender">
          <h2 className="font-heading text-lg font-bold">Assistance & Alternatives</h2>
          <p className="mt-2 text-sm leading-relaxed text-dark-olive/75">
            If you experience camera, lighting, or biometric capture
            difficulties, you are never automatically disenfranchised. Contact a
            Polling Officer for an authorized alternative verification pathway.
          </p>
        </Card>
      </div>
      <Link to="/register">
        <Button variant="primary">Proceed to Citizen Registration</Button>
      </Link>
    </div>
  );
}
