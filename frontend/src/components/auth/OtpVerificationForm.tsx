import { useEffect, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { ArrowRight, RefreshCw } from "lucide-react";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";

interface OtpVerificationFormProps {
  channelLabel: string;
  initialCooldownSeconds: number;
  onVerify: (code: string) => Promise<void>;
  onResend: () => Promise<number | null>;
  onChangeIdentifier?: () => void;
  isLoading?: boolean;
}

export function OtpVerificationForm({
  channelLabel,
  initialCooldownSeconds,
  onVerify,
  onResend,
  onChangeIdentifier,
  isLoading = false,
}: OtpVerificationFormProps) {
  const { t } = useTranslation();
  const [code, setCode] = useState("");
  const [cooldownSeconds, setCooldownSeconds] = useState(initialCooldownSeconds);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = window.setTimeout(
      () => setCooldownSeconds((seconds) => Math.max(0, seconds - 1)),
      1000,
    );
    return () => window.clearTimeout(timer);
  }, [cooldownSeconds]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(code)) return;
    setSubmitting(true);
    try {
      await onVerify(code);
    } finally {
      setSubmitting(false);
    }
  };

  const resend = async () => {
    setResending(true);
    try {
      const seconds = await onResend();
      if (seconds !== null) setCooldownSeconds(seconds);
    } finally {
      setResending(false);
    }
  };

  return (
    <form className="mt-6 space-y-5" noValidate onSubmit={submit}>
      <p className="text-sm leading-relaxed text-dark-olive/70">
        {t("auth.otpSentTo", { channel: channelLabel })}
      </p>
      <Input
        autoComplete="one-time-code"
        autoFocus
        inputMode="numeric"
        label={t("auth.otpCode")}
        maxLength={6}
        onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
        pattern="[0-9]{6}"
        required
        value={code}
      />
      <Button
        className="w-full"
        disabled={isLoading || submitting || code.length !== 6}
        isLoading={isLoading || submitting}
        type="submit"
        variant="primary"
      >
        {t("auth.verifyCode")}
        <ArrowRight aria-hidden="true" className="h-4 w-4" />
      </Button>
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <button
          className="inline-flex items-center gap-1.5 font-medium text-dark-olive/75 underline decoration-dark-olive/25 underline-offset-4 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={cooldownSeconds > 0 || isLoading || resending}
          onClick={() => void resend()}
          type="button"
        >
          <RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
          {cooldownSeconds > 0
            ? t("auth.resendCountdown", { seconds: cooldownSeconds })
            : t("auth.resendCode")}
        </button>
        {onChangeIdentifier && (
          <button
            className="font-medium text-terracotta-deep hover:underline"
            disabled={isLoading || resending}
            onClick={onChangeIdentifier}
            type="button"
          >
            {t("auth.changeContact")}
          </button>
        )}
      </div>
    </form>
  );
}
