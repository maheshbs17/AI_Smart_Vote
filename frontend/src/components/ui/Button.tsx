import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { cn } from "../../utils/cn";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-full font-heading text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta-deep focus-visible:ring-offset-2 focus-visible:ring-offset-ivory disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        primary:
          "bg-terracotta-deep text-white hover:bg-terracotta shadow-sm active:scale-[0.98]",
        secondary:
          "bg-dark-olive text-white hover:bg-olive-deep shadow-sm active:scale-[0.98]",
        olive:
          "bg-olive-deep text-white hover:bg-olive shadow-sm active:scale-[0.98]",
        outline:
          "border border-soft-border bg-white/80 text-dark-olive hover:border-dark-olive/40 hover:bg-white",
        lavender:
          "bg-lavender-grey text-dark-olive hover:bg-lavender-grey/80",
        ghost:
          "text-dark-olive hover:bg-dark-olive/5",
        danger:
          "bg-terracotta-deep text-white hover:bg-red-800",
      },
      size: {
        sm: "h-9 px-4 text-xs",
        md: "h-11 px-6 text-sm",
        lg: "h-12 px-8 text-base",
        icon: "h-10 w-10 p-0",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  },
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  isLoading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, isLoading, children, disabled, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(buttonVariants({ variant, size }), className)}
        disabled={disabled || isLoading}
        {...props}
      >
        {isLoading && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
        {children}
      </button>
    );
  },
);
Button.displayName = "Button";
