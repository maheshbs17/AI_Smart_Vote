import { Check, CircleAlert } from "lucide-react";
import { cn } from "../../utils/cn";

export interface StepItem {
  id: string;
  label: string;
  status: "pending" | "active" | "completed" | "failed";
}

export function VerificationStepper({ steps }: { steps: StepItem[] }) {
  return (
    <ol aria-label="Verification progress" className="grid gap-2 sm:grid-cols-5">
      {steps.map((step, idx) => (
        <li
          key={step.id}
          className={cn(
            "flex items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-xs font-semibold",
            step.status === "completed" && "border-olive/40 bg-olive/10 text-dark-olive",
            step.status === "active" && "border-terracotta-deep bg-terracotta-soft text-terracotta-deep",
            step.status === "failed" && "border-terracotta-deep bg-red-50 text-terracotta-deep",
            step.status === "pending" && "border-soft-border bg-white/60 text-dark-olive/60",
          )}
        >
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white text-[11px] font-bold">
            {step.status === "completed" ? (
              <Check aria-hidden="true" className="h-3.5 w-3.5 text-olive-deep" />
            ) : step.status === "failed" ? (
              <CircleAlert aria-hidden="true" className="h-3.5 w-3.5 text-terracotta-deep" />
            ) : (
              idx + 1
            )}
          </span>
          <span className="truncate">{step.label}</span>
        </li>
      ))}
    </ol>
  );
}
