import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";
import { useUiStore } from "../../stores/uiStore";
import { cn } from "../../utils/cn";

export function ToastContainer() {
  const toasts = useUiStore((s) => s.toasts);
  const removeToast = useUiStore((s) => s.removeToast);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.variant === "success"
            ? CheckCircle2
            : toast.variant === "error"
              ? XCircle
              : toast.variant === "warning"
                ? AlertTriangle
                : Info;

        return (
          <div
            key={toast.id}
            className={cn(
              "flex items-start gap-3 rounded-2xl border bg-white p-4 shadow-editorial",
              toast.variant === "error" && "border-terracotta/40 bg-terracotta-soft",
              toast.variant === "success" && "border-olive/40",
              toast.variant === "warning" && "border-amber-300 bg-amber-50",
              toast.variant === "info" && "border-soft-border",
            )}
            role="status"
          >
            <Icon aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-dark-olive" />
            <div className="flex-1 text-sm">
              <p className="font-semibold text-dark-olive">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-dark-olive/75">{toast.description}</p>
              )}
            </div>
            <button
              aria-label="Dismiss notification"
              className="pointer-events-auto rounded-lg p-1 text-dark-olive/60 hover:bg-dark-olive/10"
              onClick={() => removeToast(toast.id)}
              type="button"
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
