import { CheckCircle2 } from "lucide-react";
import type { ElectionCandidate } from "../../types";
import { cn } from "../../utils/cn";

export interface CandidateCardProps {
  candidate: ElectionCandidate;
  selected: boolean;
  onSelect: (candidateId: string) => void;
}

export function CandidateCard({ candidate, selected, onSelect }: CandidateCardProps) {
  return (
    <button
      aria-pressed={selected}
      className={cn(
        "flex h-full flex-col justify-between rounded-3xl border p-6 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta-deep",
        selected
          ? "border-terracotta-deep bg-terracotta-soft/60 shadow-card"
          : "border-soft-border bg-white hover:border-dark-olive/40",
      )}
      onClick={() => onSelect(candidate.id)}
      type="button"
    >
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            {candidate.photoUrl ? (
              <img
                alt={candidate.name}
                className="h-14 w-14 rounded-2xl border border-soft-border object-cover"
                src={candidate.photoUrl}
              />
            ) : (
              <div
                aria-hidden="true"
                className="grid h-14 w-14 place-items-center rounded-2xl bg-lavender-grey font-heading text-lg font-bold text-dark-olive"
              >
                {candidate.name.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div>
              <h3 className="font-heading text-lg font-bold text-dark-olive">
                {candidate.name}
              </h3>
              <p className="text-xs font-medium text-olive-deep">
                {candidate.partyOrAffiliation}
              </p>
            </div>
          </div>
          {selected && (
            <CheckCircle2
              aria-hidden="true"
              className="h-6 w-6 shrink-0 text-terracotta-deep"
            />
          )}
        </div>

        <p className="text-sm leading-relaxed text-dark-olive/80">
          {candidate.bio}
        </p>
      </div>

      <div className="mt-6 border-t border-soft-border/70 pt-3 text-xs font-semibold text-dark-olive">
        {selected ? "Selected on ballot" : "Select candidate"}
      </div>
    </button>
  );
}
