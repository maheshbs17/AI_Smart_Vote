import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "../../utils/cn";

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  className,
}: DialogProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-dark-olive/45 p-4 backdrop-blur-sm"
      role="dialog"
    >
      <div
        className={cn(
          "relative w-full max-w-lg rounded-3xl border border-soft-border bg-white p-6 shadow-editorial sm:p-8",
          className,
        )}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-heading text-xl font-bold text-dark-olive">
              {title}
            </h2>
            {description && (
              <p className="mt-1 text-sm text-dark-olive/75">{description}</p>
            )}
          </div>
          <button
            aria-label="Close dialog"
            className="rounded-full p-2 text-dark-olive/60 hover:bg-ivory hover:text-dark-olive"
            onClick={onClose}
            type="button"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-5">{children}</div>
      </div>
    </div>
  );
}
