import type { ReactNode } from "react";
import { Inbox } from "lucide-react";

export interface EmptyStateProps {
  title: string;
  description: string;
  icon?: ReactNode;
  action?: ReactNode;
}

export function EmptyState({ title, description, icon, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-soft-border bg-ivory-warm/50 px-6 py-12 text-center">
      <div className="grid h-12 w-12 place-items-center rounded-2xl bg-lavender-grey text-dark-olive">
        {icon ?? <Inbox aria-hidden="true" className="h-6 w-6" />}
      </div>
      <h3 className="mt-4 font-heading text-lg font-bold text-dark-olive">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-dark-olive/75">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
