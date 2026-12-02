import type { ReactNode } from "react";
import { AlertCircle, CheckCircle2, Clock, Info, ShieldAlert } from "lucide-react";
import { cn } from "../../utils/cn";

export type StatusVariant = "success" | "warning" | "error" | "info" | "neutral";

export interface StatusBadgeProps {
  variant?: StatusVariant;
  children: ReactNode;
  className?: string;
}

const variantStyles: Record<StatusVariant, string> = {
  success: "bg-olive/15 text-dark-olive border-olive/35",
  warning: "bg-amber-50 text-amber-900 border-amber-300",
  error: "bg-terracotta-soft text-terracotta-deep border-terracotta/35",
  info: "bg-lavender-grey/70 text-dark-olive border-soft-border",
  neutral: "bg-ivory-warm text-dark-olive border-soft-border",
};

const variantIcons: Record<StatusVariant, typeof CheckCircle2> = {
  success: CheckCircle2,
  warning: Clock,
  error: ShieldAlert,
  info: Info,
  neutral: AlertCircle,
};

export function StatusBadge({
  variant = "neutral",
  children,
  className,
}: StatusBadgeProps) {
  const Icon = variantIcons[variant];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold",
        variantStyles[variant],
        className,
      )}
    >
      <Icon aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
      <span>{children}</span>
    </span>
  );
}
