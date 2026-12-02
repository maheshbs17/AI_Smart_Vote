import { useEffect, useState } from "react";
import { Clock } from "lucide-react";

export function ChallengeTimer({
  expiresAt,
  onExpire,
}: {
  expiresAt: string;
  onExpire: () => void;
}) {
  const [secondsLeft, setSecondsLeft] = useState<number>(() =>
    Math.max(0, Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 1000)),
  );

  useEffect(() => {
    const interval = window.setInterval(() => {
      const remaining = Math.max(
        0,
        Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 1000),
      );
      setSecondsLeft(remaining);
      if (remaining <= 0) {
        window.clearInterval(interval);
        onExpire();
      }
    }, 500);
    return () => window.clearInterval(interval);
  }, [expiresAt, onExpire]);

  return (
    <div
      aria-live="polite"
      className="inline-flex items-center gap-2 rounded-full border border-terracotta/30 bg-terracotta-soft px-3.5 py-1.5 text-xs font-bold text-terracotta-deep"
    >
      <Clock aria-hidden="true" className="h-3.5 w-3.5" />
      <span>{secondsLeft}s remaining</span>
    </div>
  );
}
