import { Eye, Lock, ScanFace, ShieldAlert, Sparkles, Vote } from "lucide-react";
import { Card } from "../../components/ui/Card";

const FEATURES = [
  {
    icon: ScanFace,
    title: "ArcFace-Compatible Face Matching",
    desc: "Extracts facial embeddings and compares cosine similarity against encrypted templates with strict quality thresholds.",
  },
  {
    icon: Sparkles,
    title: "Randomized Liveness Challenges",
    desc: "Server-issued, time-bounded blink and head-movement prompts validated temporally on the backend.",
  },
  {
    icon: Eye,
    title: "Segmented Iris Verification",
    desc: "Masked Hamming-distance comparison on segmented iris templates; rejects low-resolution webcam captures.",
  },
  {
    icon: Vote,
    title: "Distraction-Free Digital Ballot",
    desc: "Equal-prominence candidate cards, review step, atomic submission, and anonymous confirmation receipt.",
  },
  {
    icon: Lock,
    title: "Consent & Template Deletion",
    desc: "Policy-versioned informed consent with one-click withdrawal and cryptographic/database template deletion.",
  },
  {
    icon: ShieldAlert,
    title: "Read-Only Audit & Research",
    desc: "Privacy-preserving audit logs, integrity parity checks, and empirical FAR/FRR/APCER/BPCER reporting.",
  },
];

export function FeaturesPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-14 sm:px-8">
      <div>
        <p className="font-heading text-xs font-bold uppercase tracking-[0.2em] text-terracotta-deep">
          Capabilities
        </p>
        <h1 className="mt-3 font-display text-4xl font-semibold text-dark-olive sm:text-5xl">
          Engineered for clarity, privacy, and rigor.
        </h1>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((f) => (
          <Card key={f.title} variant="default">
            <f.icon aria-hidden="true" className="h-6 w-6 text-terracotta-deep" />
            <h2 className="mt-4 font-heading text-lg font-bold">{f.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-dark-olive/75">{f.desc}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
