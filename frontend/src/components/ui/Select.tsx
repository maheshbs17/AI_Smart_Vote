import { forwardRef, useId, type SelectHTMLAttributes } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "../../utils/cn";

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: SelectOption[];
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, error, options, id, ...props }, ref) => {
    const generatedId = useId();
    const selectId = id ?? generatedId;

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            className="block text-sm font-medium text-dark-olive"
            htmlFor={selectId}
          >
            {label}
          </label>
        )}
        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            aria-invalid={Boolean(error)}
            className={cn(
              "flex h-11 w-full appearance-none rounded-xl border bg-white px-4 pr-10 text-sm text-dark-olive transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta-deep disabled:cursor-not-allowed disabled:bg-ivory-warm disabled:opacity-60",
              error ? "border-terracotta-deep" : "border-soft-border hover:border-dark-olive/40",
              className,
            )}
            {...props}
          >
            {options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <ChevronDown
            aria-hidden="true"
            className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-dark-olive/60"
          />
        </div>
        {error && (
          <p className="text-xs font-medium text-terracotta-deep" role="alert">
            {error}
          </p>
        )}
      </div>
    );
  },
);
Select.displayName = "Select";
