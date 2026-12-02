import { Link } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";

const STAGES = [
  {
    num: "1",
    title: "Register & Record Consent",
    desc: "Create a voter account with your institutional ID and review the biometric data policy before any capture.",
  },
  {
    num: "2",
    title: "Enroll Face & Iris Templates",
    desc: "Complete guided camera setup and quality-checked enrollment. Templates are encrypted at rest.",
  },
  {
    num: "3",
    title: "Complete Multimodal Verification",
    desc: "Pass face recognition, a randomized time-bounded liveness challenge, and iris matching to receive a short-lived, election-scoped verification session.",
  },
  {
    num: "4",
    title: "Cast Your Anonymous Ballot",
    desc: "Review your neutral ballot, confirm once, and receive a generic participation receipt without candidate linkage.",
  },
];

export function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-10 px-4 py-14 sm:px-8">
      <div>
        <p className="font-heading text-xs font-bold uppercase tracking-[0.2em] text-olive-deep">
          Workflow
        </p>
        <h1 className="mt-3 font-display text-4xl font-semibold text-dark-olive sm:text-5xl">
          How AI Smart Vote works.
        </h1>
      </div>

      <div className="space-y-4">
        {STAGES.map((s) => (
          <Card key={s.num} className="flex flex-col gap-4 sm:flex-row sm:items-center" variant="default">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-terracotta-soft font-heading text-lg font-extrabold text-terracotta-deep">
              {s.num}
            </span>
            <div>
              <h2 className="font-heading text-lg font-bold">{s.title}</h2>
              <p className="mt-1 text-sm text-dark-olive/75">{s.desc}</p>
            </div>
          </Card>
        ))}
      </div>

      <div className="flex gap-3">
        <Link to="/register">
          <Button variant="primary">Get Started</Button>
        </Link>
        <Link to="/security">
          <Button variant="outline">Security Details</Button>
        </Link>
      </div>
    </div>
  );
}
