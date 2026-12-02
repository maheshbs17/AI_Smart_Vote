import { Card } from "../../components/ui/Card";

export function SecurityPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-14 sm:px-8">
      <div>
        <p className="font-heading text-xs font-bold uppercase tracking-[0.2em] text-terracotta-deep">
          Security & Privacy
        </p>
        <h1 className="mt-3 font-display text-4xl font-semibold text-dark-olive sm:text-5xl">
          Defense in depth for ballot secrecy.
        </h1>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card variant="default">
          <h2 className="font-heading text-lg font-bold">Ballot-Identity Separation</h2>
          <p className="mt-2 text-sm leading-relaxed text-dark-olive/75">
            Ballots store only the election and candidate selection. Voter
            eligibility (`VotingStatus`) is updated atomically in the same
            database transaction without linking the voter to the ballot.
          </p>
        </Card>
        <Card variant="default">
          <h2 className="font-heading text-lg font-bold">Session & CSRF Protection</h2>
          <p className="mt-2 text-sm leading-relaxed text-dark-olive/75">
            Authentication uses HttpOnly, SameSite session cookies with CSRF
            tokens on state-changing requests, backend role checks, and rate
            limiting.
          </p>
        </Card>
        <Card variant="ivory">
          <h2 className="font-heading text-lg font-bold">Biometric Template Protection</h2>
          <p className="mt-2 text-sm leading-relaxed text-dark-olive/75">
            Raw imagery is not retained for standard voting. Extracted templates
            are encrypted with externally managed keys and erased upon consent
            withdrawal.
          </p>
        </Card>
        <Card variant="lavender">
          <h2 className="font-heading text-lg font-bold">Documented Residual Risks</h2>
          <p className="mt-2 text-sm leading-relaxed text-dark-olive/75">
            This academic prototype cannot prevent physical coercion, device
            malware, or privileged database operator compromise, and is not
            certified for public elections.
          </p>
        </Card>
      </div>
    </div>
  );
}
