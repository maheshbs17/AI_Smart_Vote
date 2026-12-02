import { Card } from "../../components/ui/Card";
import { StatusBadge } from "../../components/ui/Badge";

export function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-10 px-4 py-14 sm:px-8">
      <div>
        <StatusBadge variant="info">
          Public Election Software · Pending Independent Certification
        </StatusBadge>
        <h1 className="mt-4 font-display text-4xl font-semibold text-dark-olive sm:text-5xl">
          About AI Smart Vote
        </h1>
        <p className="mt-4 max-w-3xl text-lg leading-relaxed text-dark-olive/80">
          AI Smart Vote is an AI-powered electronic election management and
          voting software system designed for national, state, municipal, and
          local public elections—combining electoral roll verification,
          multimodal biometric verification, and strict ballot secrecy.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card variant="default">
          <h2 className="font-heading text-xl font-bold">Core Principles</h2>
          <p className="mt-2 text-sm leading-relaxed text-dark-olive/75">
            Enforce separation of duties across election authorities, polling
            officers, security officers, and independent auditors while keeping
            ballot selections completely separated from voter identity.
          </p>
        </Card>
        <Card variant="lavender">
          <h2 className="font-heading text-xl font-bold">Authorization & Certification</h2>
          <p className="mt-2 text-sm leading-relaxed text-dark-olive/75">
            AI Smart Vote does not claim government approval, official
            certification, or live public-election deployment until independent
            security validation and legal authorization are established.
          </p>
        </Card>
      </div>
    </div>
  );
}
