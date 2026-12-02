import type { HTMLAttributes } from "react";
import { cn } from "../../utils/cn";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "lavender" | "ivory" | "terracotta";
}

export function Card({
  className,
  variant = "default",
  children,
  ...props
}: CardProps) {
  const variantClasses = {
    default: "bg-white border-soft-border shadow-card",
    lavender: "bg-lavender-grey/60 border-soft-border",
    ivory: "bg-ivory-warm border-soft-border",
    terracotta: "bg-terracotta-soft border-terracotta/25",
  }[variant];

  return (
    <div
      className={cn(
        "rounded-3xl border p-6 transition-shadow duration-200",
        variantClasses,
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
