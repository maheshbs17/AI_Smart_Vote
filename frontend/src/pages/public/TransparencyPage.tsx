import { Card } from "../../components/ui/Card";

export function TransparencyPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-14 sm:px-8">
      <h1 className="font-display text-4xl font-semibold text-dark-olive">
        Election Transparency & Independent Auditability
      </h1>
      <div className="grid gap-6 md:grid-cols-2">
        <Card variant="default">
          <h2 className="font-heading text-lg font-bold">Ballot-Identity Separation</h2>
          <p className="mt-2 text-sm leading-relaxed text-dark-olive/75">
            Ballots record only the election, constituency, and selection.
            Voter eligibility consumption is committed atomically in the same
            transaction without linking voter identity to the ballot.
          </p>
        </Card>
        <Card variant="ivory">
          <h2 className="font-heading text-lg font-bold">Independent Oversight</h2>
          <p className="mt-2 text-sm leading-relaxed text-dark-olive/75">
            Independent auditors have read-only access to election lifecycle
            logs, ballot-eligibility parity checks, and privacy-preserving
            exports without ever seeing individual choices.
          </p>
        </Card>
      </div>
    </div>
  );
}
