import { lazy, Suspense, type ReactNode } from "react";

const BallotBox3D = lazy(() =>
  import("../three/BallotBox3D").then((module) => ({
    default: module.BallotBox3D,
  })),
);

interface AuthSplitLayoutProps {
  children: ReactNode;
}

export function AuthSplitLayout({ children }: AuthSplitLayoutProps) {
  return (
    <div className="relative isolate overflow-hidden px-4 py-8 sm:px-8 lg:py-12">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-8 h-64 w-64 rounded-full bg-lavender-grey/35 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 bottom-0 h-72 w-72 rounded-full bg-terracotta-soft/35 blur-3xl"
      />

      <div className="relative mx-auto grid max-w-7xl items-center gap-10 lg:min-h-[660px] lg:grid-cols-[minmax(0,0.92fr)_minmax(420px,1.08fr)] lg:gap-16">
        <section className="mx-auto w-full max-w-xl">
          {children}
        </section>

        <aside className="relative hidden min-h-[600px] flex-col justify-center lg:flex">
          <div
            aria-hidden="true"
            className="absolute inset-8 rounded-[2.5rem] border border-dark-olive/10 bg-white/35"
          />
          <div className="relative px-8 py-10 xl:px-12">
            <p className="font-heading text-xs font-bold uppercase tracking-[0.24em] text-terracotta-deep">
              Identity stays separate from your choice
            </p>
            <h2 className="mt-4 max-w-lg font-display text-4xl font-semibold leading-tight text-dark-olive xl:text-5xl">
              A clearer, calmer way to take part.
            </h2>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-dark-olive/70">
              Secure account access is only one step. Electoral roll review and
              voting eligibility remain separate, authorized processes.
            </p>
            <div className="mt-8">
              <Suspense
                fallback={
                  <div
                    aria-hidden="true"
                    className="h-[340px] rounded-[2rem] border border-soft-border bg-gradient-to-br from-terracotta-soft/50 via-ivory to-lavender-grey/60"
                  />
                }
              >
                <BallotBox3D className="h-[340px] w-full rounded-[2rem] sm:h-[390px]" />
              </Suspense>
            </div>
            <p className="mt-4 text-xs text-dark-olive/55">
              AI Smart Vote is an academic election prototype.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
