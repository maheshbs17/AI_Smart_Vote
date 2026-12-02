import { cn } from "../../utils/cn";

export interface LogoProps {
  variant?: "horizontal" | "compact" | "monochrome" | "mark";
  className?: string;
  showTagline?: boolean;
}

export function Logo({
  variant = "horizontal",
  className,
  showTagline = false,
}: LogoProps) {
  const isMono = variant === "monochrome";
  const boxFill = isMono ? "currentColor" : "#424B35";
  const accentStroke = isMono ? "currentColor" : "#B85E43";
  const ringStroke = isMono ? "currentColor" : "#77835B";
  const outerRing = isMono ? "currentColor" : "#DAD6E2";

  return (
    <span className={cn("inline-flex items-center gap-3 select-none", className)}>
      <svg
        aria-hidden="true"
        className="h-10 w-10 shrink-0"
        fill="none"
        viewBox="0 0 64 64"
      >
        <circle
          cx="32"
          cy="24"
          r="16"
          stroke={outerRing}
          strokeDasharray="4 3"
          strokeOpacity={isMono ? 0.35 : 1}
          strokeWidth="1.5"
        />
        <circle
          cx="32"
          cy="24"
          r="11"
          stroke={ringStroke}
          strokeOpacity={isMono ? 0.45 : 0.65}
          strokeWidth="1.5"
        />
        <path
          d="M13 31C13 29.3431 14.3431 28 16 28H48C49.6569 28 51 29.3431 51 31V50C51 52.2091 49.2091 54 47 54H17C14.7909 54 13 52.2091 13 50V31Z"
          fill={boxFill}
        />
        <rect x="21" y="31.5" width="22" height="3.5" rx="1.75" fill="#F8F5ED" />
        <path
          d="M25 13C25 11.8954 25.8954 11 27 11H37C38.1046 11 39 11.8954 39 13V33H25V13Z"
          fill={isMono ? "#F8F5ED" : "#FFFFFF"}
          stroke={boxFill}
          strokeWidth="2"
        />
        <path
          d="M28.5 22L31 24.5L36 19"
          stroke={accentStroke}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2.5"
        />
        <circle
          cx="32"
          cy="43.5"
          r="3.5"
          fill={isMono ? "#F8F5ED" : "#B85E43"}
        />
      </svg>

      {variant !== "mark" && variant !== "compact" && (
        <span className="flex flex-col leading-none">
          <span className="font-heading text-sm font-extrabold tracking-[0.08em] text-dark-olive">
            AI SMART VOTE
          </span>
          {showTagline && (
            <span className="mt-1 text-[11px] font-medium tracking-wide text-olive-deep">
              Your identity. Your voice. Your vote.
            </span>
          )}
        </span>
      )}

      {variant === "compact" && (
        <span className="font-heading text-xs font-extrabold tracking-[0.08em] text-dark-olive">
          ASV
        </span>
      )}
    </span>
  );
}
