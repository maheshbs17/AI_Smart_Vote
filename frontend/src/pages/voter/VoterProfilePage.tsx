import { useAuthStore } from "../../stores/authStore";
import { Card } from "../../components/ui/Card";
import { StatusBadge } from "../../components/ui/Badge";

export function VoterProfilePage() {
  const user = useAuthStore((s) => s.user);

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-semibold text-dark-olive">
        My Voter Profile
      </h1>

      <Card className="grid gap-6 sm:grid-cols-2" variant="default">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-dark-olive/60">
            Full Name
          </p>
          <p className="mt-1 font-heading text-base font-bold">{user?.fullName}</p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-dark-olive/60">
            Institutional Email
          </p>
          <p className="mt-1 text-sm">{user?.email}</p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-dark-olive/60">
            Voter / Institutional ID
          </p>
          <p className="mt-1 text-sm font-mono">{user?.voterId ?? "—"}</p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-dark-olive/60">
            Registered Constituency
          </p>
          <p className="mt-1 text-sm">{user?.constituency ?? "—"}</p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-dark-olive/60">
            Enrollment Status
          </p>
          <div className="mt-2 flex gap-2">
            <StatusBadge variant={user?.faceEnrolled ? "success" : "neutral"}>
              Face: {user?.faceEnrolled ? "Enrolled" : "Not enrolled"}
            </StatusBadge>
            <StatusBadge variant={user?.irisEnrolled ? "success" : "neutral"}>
              Iris: {user?.irisEnrolled ? "Enrolled" : "Not enrolled"}
            </StatusBadge>
          </div>
        </div>
      </Card>
    </div>
  );
}
