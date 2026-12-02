import { ShieldAlert } from "lucide-react";
import { Card } from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/EmptyState";

export function AdminSecurityPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold text-dark-olive">
          Security & Anomaly Indicators
        </h1>
        <p className="mt-1 text-sm text-dark-olive/75">
          Anomaly alerts are operational indicators requiring human review, not
          confirmed fraud determinations.
        </p>
      </div>

      <Card variant="terracotta">
        <div className="flex items-start gap-3">
          <ShieldAlert aria-hidden="true" className="mt-0.5 h-5 w-5 text-terracotta-deep" />
          <p className="text-xs leading-relaxed text-dark-olive">
            Authentication alerts, biometric verification failures, and duplicate
            submission attempts are streamed from backend security audit endpoints
            once enabled.
          </p>
        </div>
      </Card>

      <EmptyState
        description="No live security alert stream is available until backend audit & security endpoints are implemented."
        title="Security Alert Feed Pending"
      />
    </div>
  );
}
