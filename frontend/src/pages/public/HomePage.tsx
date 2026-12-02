import { lazy, Suspense, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Eye,
  FileCheck2,
  Lock,
  MapPin,
  ScanFace,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { MagneticWrapper } from "../../components/animations/MagneticWrapper";
import { RevealBlock } from "../../components/animations/RevealBlock";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { StatusBadge } from "../../components/ui/Badge";
import { Skeleton } from "../../components/ui/Skeleton";

const BallotBox3D = lazy(() =>
  import("../../components/three/BallotBox3D").then((m) => ({
    default: m.BallotBox3D,
  })),
);

const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Citizen Registration & Electoral Roll Verification",
    summary:
      "Eligible citizens register with authorized voter identification, constituency details, and explicit biometric consent. Official electoral roll verification is enforced by the backend.",
  },
  {
    step: "02",
    title: "Quality-Checked Biometric Enrollment",
    summary:
      "Face and iris templates are extracted and encrypted only when quality and model checks pass, with authorized alternative assistance pathways if capture is not possible.",
  },
  {
    step: "03",
    title: "Multimodal AI Verification & Liveness",
    summary:
      "Before ballot access, the backend issues a randomized, time-bounded blink or head-movement challenge alongside face and iris matching.",
  },
  {
    step: "04",
    title: "Secret Atomic Ballot & Privacy-Preserving Receipt",
    summary:
      "The ballot is persisted without any voter foreign key, eligibility is consumed in one database transaction, and a generic receipt confirms participation without revealing your choice.",
  },
];

export function HomePage() {
  const [activeStep, setActiveStep] = useState(0);

  return (
    <div>
      {/* 1. Hero Section — Warm Terracotta Gradient + 3D Ballot Box */}
      <section className="relative overflow-hidden bg-gradient-to-br from-ivory via-terracotta-soft/45 to-lavender-grey/50 pb-20 pt-12 sm:pt-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 top-16 h-72 w-72 rounded-full bg-terracotta/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-olive/15 blur-3xl"
        />

        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-8 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <h1 className="mt-6 font-display text-5xl font-semibold leading-[1.05] tracking-tight text-dark-olive sm:text-6xl lg:text-7xl">
              Your Identity.{" "}
              <span className="italic text-terracotta-deep">Your Voice.</span>{" "}
              Your Vote.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-dark-olive/80">
              An AI-powered electronic election management and voting system
              engineered for national, state, municipal, and local elections—uniting
              electoral roll verification, multimodal biometrics, and secret
              ballot architecture.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <MagneticWrapper>
                <Link to="/register">
                  <Button size="lg" variant="primary">
                    Citizen Registration
                    <ArrowRight aria-hidden="true" className="h-4 w-4" />
                  </Button>
                </Link>
              </MagneticWrapper>
              <Link to="/login">
                <Button size="lg" variant="outline">
                  Citizen Login
                </Button>
              </Link>
              <Link to="/official-login">
                <Button size="lg" variant="ghost">
                  Official Login
                </Button>
              </Link>
            </div>
          </div>

          <Suspense fallback={<Skeleton className="h-[340px] w-full rounded-4xl sm:h-[430px]" />}>
            <BallotBox3D className="h-[340px] w-full sm:h-[430px]" />
          </Suspense>
        </div>
      </section>

      {/* 2. Election Discovery & Eligibility Overview */}
      <section className="border-y border-soft-border bg-white py-20">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-8 lg:grid-cols-12 lg:items-center">
          <RevealBlock className="lg:col-span-5">
            <p className="font-heading text-xs font-bold uppercase tracking-[0.2em] text-olive-deep">
              Public Election Coverage
            </p>
            <h2 className="mt-3 font-display text-4xl font-semibold leading-tight text-dark-olive">
              Built for national, state, municipal, and local elections.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-dark-olive/75">
              Explore upcoming elections, constituency boundaries, official
              schedules, and voter eligibility rules verified against the
              backend electoral roll.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/upcoming-elections">
                <Button size="sm" variant="secondary">Upcoming Elections</Button>
              </Link>
              <Link to="/schedule">
                <Button size="sm" variant="outline">Election Schedule</Button>
              </Link>
            </div>
          </RevealBlock>

          <RevealBlock className="grid gap-5 sm:grid-cols-2 lg:col-span-7" delay={0.1}>
            <Card variant="ivory">
              <Calendar aria-hidden="true" className="h-6 w-6 text-terracotta-deep" />
              <h3 className="mt-4 font-heading text-lg font-bold">
                Schedules & Constituencies
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-dark-olive/75">
                View state, district, and constituency schedules with polling
                station assignments and official nomination windows.
              </p>
            </Card>
            <Card variant="lavender">
              <MapPin aria-hidden="true" className="h-6 w-6 text-dark-olive" />
              <h3 className="mt-4 font-heading text-lg font-bold">
                Electoral Roll Verification
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-dark-olive/75">
                Account registration never grants automatic eligibility. Voter
                eligibility and constituency mapping are verified by the backend.
              </p>
            </Card>
          </RevealBlock>
        </div>
      </section>

      {/* 3. Biometric Verification Pillars — Face, Liveness, Iris */}
      <section className="bg-ivory py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <RevealBlock className="max-w-2xl">
            <p className="font-heading text-xs font-bold uppercase tracking-[0.2em] text-terracotta-deep">
              AI Identity Verification
            </p>
            <h2 className="mt-3 font-display text-4xl font-semibold text-dark-olive">
              Three biometric layers with human-centered fallback pathways.
            </h2>
          </RevealBlock>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            <RevealBlock delay={0.05}>
              <Card className="h-full" variant="default">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-terracotta-soft text-terracotta-deep">
                  <ScanFace aria-hidden="true" className="h-6 w-6" />
                </span>
                <h3 className="mt-5 font-heading text-xl font-bold">
                  Face Recognition
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-dark-olive/75">
                  ArcFace-compatible embedding extraction and cosine similarity
                  matching against encrypted enrollment templates, with strict
                  image-quality checks.
                </p>
              </Card>
            </RevealBlock>

            <RevealBlock delay={0.1}>
              <Card className="h-full" variant="default">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-olive/15 text-olive-deep">
                  <Sparkles aria-hidden="true" className="h-6 w-6" />
                </span>
                <h3 className="mt-5 font-heading text-xl font-bold">
                  Liveness Detection
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-dark-olive/75">
                  Server-issued, randomized, time-bounded challenges combining
                  eye-blink detection and head-movement tracking.
                </p>
              </Card>
            </RevealBlock>

            <RevealBlock delay={0.15}>
              <Card className="h-full" variant="default">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-lavender-grey text-dark-olive">
                  <Eye aria-hidden="true" className="h-6 w-6" />
                </span>
                <h3 className="mt-5 font-heading text-xl font-bold">
                  Iris Recognition
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-dark-olive/75">
                  Segmented iris template matching with masked Hamming distance.
                  Citizens unable to complete biometric capture are routed to
                  authorized polling officer assistance.
                </p>
              </Card>
            </RevealBlock>
          </div>
        </div>
      </section>

      {/* 4. Interactive How It Works Section */}
      <section className="border-y border-soft-border bg-lavender-grey/40 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <p className="font-heading text-xs font-bold uppercase tracking-[0.2em] text-olive-deep">
                Electronic Voting Workflow
              </p>
              <h2 className="mt-3 font-display text-4xl font-semibold text-dark-olive">
                From electoral roll verification to secret ballot.
              </h2>
              <div className="mt-8 space-y-3">
                {HOW_IT_WORKS_STEPS.map((item, index) => (
                  <button
                    key={item.step}
                    className={`w-full rounded-2xl border p-4 text-left transition ${
                      activeStep === index
                        ? "border-terracotta bg-white shadow-card"
                        : "border-soft-border/80 bg-white/50 hover:bg-white"
                    }`}
                    onClick={() => setActiveStep(index)}
                    type="button"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-heading text-xs font-extrabold text-terracotta-deep">
                        {item.step}
                      </span>
                      <span className="font-heading text-sm font-bold text-dark-olive">
                        {item.title}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7">
              <Card className="p-8 sm:p-10" variant="default">
                <StatusBadge variant="success">
                  Step {HOW_IT_WORKS_STEPS[activeStep].step}
                </StatusBadge>
                <h3 className="mt-5 font-display text-3xl font-semibold text-dark-olive">
                  {HOW_IT_WORKS_STEPS[activeStep].title}
                </h3>
                <p className="mt-4 text-base leading-relaxed text-dark-olive/80">
                  {HOW_IT_WORKS_STEPS[activeStep].summary}
                </p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link to="/how-to-vote">
                    <Button variant="secondary">Complete Voting Guide</Button>
                  </Link>
                  <Link to="/transparency">
                    <Button variant="outline">Election Transparency</Button>
                  </Link>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Role-Based Portals */}
      <section className="bg-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <RevealBlock className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-heading text-xs font-bold uppercase tracking-[0.2em] text-olive-deep">
                Role-Separated Portals
              </p>
              <h2 className="mt-3 font-display text-4xl font-semibold text-dark-olive">
                Dedicated interfaces for every election stakeholder.
              </h2>
            </div>
            <Link to="/official-login">
              <Button variant="outline">Authorized Official Login</Button>
            </Link>
          </RevealBlock>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { title: "Citizen & Voter Portal", desc: "Electoral roll status, biometric enrollment, neutral candidate discovery, and secret ballot.", icon: CheckCircle2 },
              { title: "Election Authority Portal", desc: "Constituencies, polling stations, electoral roll review, election lifecycle, and result publication.", icon: Users },
              { title: "Polling Officer Portal", desc: "Station operations, voter lookup, and authorized biometric failure assistance pathways.", icon: ShieldCheck },
              { title: "Candidate Portal", desc: "Nomination submission, party/independent disclosures, and constituency assignment.", icon: Users },
              { title: "Independent Auditor Portal", desc: "Read-only audit logs, integrity parity checks, and recount/audit evidence.", icon: FileCheck2 },
              { title: "Security Operations Portal", desc: "Anomaly indicators, duplicate-attempt monitoring, and incident review.", icon: ShieldAlert },
              { title: "Election Results Portal", desc: "State, district, and constituency results with certification status.", icon: Lock },
              { title: "Research & Evaluation", desc: "Measured FAR/FRR/APCER/BPCER, latency, and accessibility metrics.", icon: Sparkles },
            ].map((portal) => (
              <Card key={portal.title} variant="ivory">
                <portal.icon aria-hidden="true" className="h-5 w-5 text-terracotta-deep" />
                <h3 className="mt-3 font-heading text-base font-bold">{portal.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-dark-olive/75">
                  {portal.desc}
                </p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Transparency & Citizen Support */}
      <section className="bg-ivory py-20">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-8 lg:grid-cols-2">
          <div>
            <h2 className="mt-3 font-display text-3xl font-semibold text-dark-olive">
              Public transparency & citizen safeguards.
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-dark-olive/75">
              Review how voter eligibility is handled separately from ballot
              choices and how independent oversight supports transparent,
              privacy-conscious election processes.
            </p>
            <div className="mt-6">
              <Link to="/transparency">
                <Button variant="outline">
                  Election Transparency
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>

          <Card className="flex flex-col justify-between p-8 sm:p-10" variant="terracotta">
            <div>
              <p className="font-heading text-xs font-bold uppercase tracking-[0.2em] text-terracotta-deep">
                Citizen Support & Accessibility
              </p>
              <h2 className="mt-3 font-display text-3xl font-semibold text-dark-olive">
                Need assistance with registration, accessibility, or verification?
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-dark-olive/80">
                Review our WCAG 2.2 AA accessibility commitments, multilingual
                support (English, Kannada, Hindi), or contact citizen support.
              </p>
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/contact">
                <Button variant="primary">Citizen Support</Button>
              </Link>
              <Link to="/accessibility">
                <Button variant="outline">Accessibility Guide</Button>
              </Link>
            </div>
          </Card>
        </div>
      </section>
    </div>
  );
}
