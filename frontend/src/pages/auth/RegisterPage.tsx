import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AlertCircle, ArrowRight } from "lucide-react";
import { AuthSplitLayout } from "../../components/layout/AuthSplitLayout";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { ApiError, authApi } from "../../services/api";
import { getPortalPath } from "../../utils/authRoutes";
import { useAuthStore } from "../../stores/authStore";
import {
  isLegacyEpicReviewFormat,
  isModernEpic,
  isValidEmail,
  isValidIndianMobile,
  MIN_CITIZEN_PASSWORD_LENGTH,
  normalizeEpic,
  toIndiaE164,
} from "../../utils/authValidation";
import { isAuthRateLimited, isSupabaseSetupError } from "../../utils/authErrors";

export function RegisterPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.isDemo ? null : state.user);
  const [fullName, setFullName] = useState("");
  const [voterId, setVoterId] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [legacyEpicReviewRequested, setLegacyEpicReviewRequested] = useState(false);
  const [confirmedEmail, setConfirmedEmail] = useState<string | null>(null);
  const [waitingForConfirmation, setWaitingForConfirmation] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) navigate(getPortalPath(user.role), { replace: true });
  }, [navigate, user]);

  useEffect(() => {
    let active = true;
    void authApi.getRegistrationSessionEmail()
      .then((sessionEmail) => {
        if (!active || !sessionEmail) return;
        setConfirmedEmail(sessionEmail);
        setEmail(sessionEmail);
      })
      .catch((requestError) => {
        if (active && isSupabaseSetupError(requestError)) {
          setError(requestError.message);
        }
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });
    return () => { active = false; };
  }, []);

  const epicIsModern = isModernEpic(voterId);
  const epicCanBeReviewed = isLegacyEpicReviewFormat(voterId) && !epicIsModern;

  const submitRegistration = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (checkingSession || submitting || user) return;
    setError(null);
    const normalizedName = fullName.trim();
    const normalizedEmail = confirmedEmail ?? email.trim().toLowerCase();
    const parsedDob = dateOfBirth ? new Date(`${dateOfBirth}T00:00:00`) : null;

    if (normalizedName.length < 2) {
      setError(t("auth.fullNameRequired"));
      return;
    }
    if (
      !parsedDob ||
      Number.isNaN(parsedDob.getTime()) ||
      parsedDob.getTime() >= new Date().setHours(0, 0, 0, 0)
    ) {
      setError(t("auth.invalidDateOfBirth"));
      return;
    }
    if (!epicIsModern && !(epicCanBeReviewed && legacyEpicReviewRequested)) {
      setError(t(epicCanBeReviewed ? "auth.legacyEpicReviewRequired" : "auth.invalidEpicFormat"));
      return;
    }
    if (mobile && !isValidIndianMobile(mobile)) {
      setError(t("auth.invalidIndianMobile"));
      return;
    }
    if (!isValidEmail(normalizedEmail)) {
      setError(t("auth.invalidEmail"));
      return;
    }
    if (!confirmedEmail && password.length < MIN_CITIZEN_PASSWORD_LENGTH) {
      setError(t("auth.passwordMinimumLength"));
      return;
    }
    if (!confirmedEmail && password !== confirmPassword) {
      setError(t("auth.passwordsDoNotMatch"));
      return;
    }
    if (!privacyAccepted) {
      setError(t("auth.privacyAcknowledgmentRequired"));
      return;
    }

    const authState = useAuthStore.getState();
    if (authState.isDemo) authState.clearAuth();
    authState.setProfileRegistrationPending(true);
    setSubmitting(true);
    try {
      if (!confirmedEmail) {
        const sessionEmail = await authApi.signUpCitizen(normalizedEmail, password);
        setPassword("");
        setConfirmPassword("");
        if (!sessionEmail) {
          setWaitingForConfirmation(true);
          return;
        }
        if (sessionEmail !== normalizedEmail) {
          setError(t("auth.signOutBeforeRegistration"));
          return;
        }
        setEmail(sessionEmail);
        setConfirmedEmail(sessionEmail);
      }

      const result = await authApi.registerCitizenProfile({
        fullName: normalizedName,
        voterId: normalizeEpic(voterId),
        dateOfBirth,
        email: normalizedEmail,
        ...(mobile ? { mobile: toIndiaE164(mobile) } : {}),
        legacyEpicReviewRequested: !epicIsModern && legacyEpicReviewRequested,
        privacyAccepted: true,
      });
      authState.setUser(result.user);
      navigate(getPortalPath(result.user.role), { replace: true });
    } catch (requestError) {
      const code = (requestError as { code?: string } | null)?.code;
      if (isAuthRateLimited(requestError)) {
        setError(t("auth.authRateLimited"));
      } else if (isSupabaseSetupError(requestError)) {
        setError(requestError.message);
      } else if (code === "email_address_invalid") {
        setError(t("auth.invalidEmail"));
      } else if (code === "weak_password") {
        setError(t("auth.weakPassword"));
      } else if (code === "email_not_confirmed" || code === "EMAIL_VERIFICATION_REQUIRED") {
        setError(t("auth.emailConfirmationRequired"));
      } else if (code === "signup_disabled" || code === "email_provider_disabled") {
        setError(t("auth.emailSignupUnavailable"));
      } else if (
        code === "email_address_not_authorized" ||
        (requestError instanceof Error && /error sending (a )?confirmation email/i.test(requestError.message))
      ) {
        setError(t("auth.emailDeliveryUnavailable"));
      } else if (code === "AUTH_VERIFICATION_UNAVAILABLE") {
        setError(t("auth.emailVerificationUnavailable"));
      } else if (code === "REGISTRATION_CONFLICT") {
        setError(t("auth.registrationConflict"));
      } else if (requestError instanceof ApiError && requestError.status === 422) {
        setError(t("auth.registrationDetailsInvalid"));
      } else {
        setError(t("auth.registrationFailed"));
      }
    } finally {
      authState.setProfileRegistrationPending(false);
      setSubmitting(false);
    }
  };

  return (
    <AuthSplitLayout>
      <Card className="p-6 sm:p-8" variant="default">
        <p className="font-heading text-xs font-bold uppercase tracking-[0.2em] text-terracotta-deep">
          {t("auth.citizenAccess")}
        </p>
        <h1 className="mt-3 font-display text-3xl font-semibold text-dark-olive sm:text-4xl">
          {t("auth.registerTitle")}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-dark-olive/70">
          {t(confirmedEmail ? "auth.completeProfileDescription" : "auth.registerDescription")}
        </p>

        {error && (
          <div
            className="mt-5 flex items-start gap-2.5 rounded-2xl border border-terracotta/40 bg-terracotta-soft p-3.5 text-sm text-terracotta-deep"
            role="alert"
          >
            <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {waitingForConfirmation ? (
          <p className="mt-6 rounded-xl bg-ivory-warm p-4 text-sm text-dark-olive" role="status">
            {t("auth.emailConfirmationInstructions")}
          </p>
        ) : (
          <form
            className="mt-6 space-y-4"
            noValidate
            onSubmit={(event) => void submitRegistration(event)}
          >
            <Input
              autoComplete="name"
              label={t("auth.fullName")}
              maxLength={150}
              onChange={(event) => setFullName(event.target.value)}
              placeholder={t("auth.fullNamePlaceholder")}
              required
              value={fullName}
            />

            <div className="space-y-1.5">
              <Input
                autoCapitalize="characters"
                autoComplete="off"
                hint={t("auth.epicFormatHint")}
                label={t("auth.epicNumber")}
                maxLength={64}
                onChange={(event) => {
                  setVoterId(normalizeEpic(event.target.value));
                  setLegacyEpicReviewRequested(false);
                }}
                placeholder="ABC1234567"
                required
                value={voterId}
              />
              {epicCanBeReviewed && (
                <label className="flex items-start gap-2.5 rounded-xl bg-lavender-grey/25 p-3 text-xs leading-relaxed text-dark-olive/80">
                  <input
                    checked={legacyEpicReviewRequested}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-terracotta-deep"
                    onChange={(event) =>
                      setLegacyEpicReviewRequested(event.target.checked)
                    }
                    type="checkbox"
                  />
                  <span>{t("auth.legacyEpicReviewConsent")}</span>
                </label>
              )}
              {epicIsModern && (
                <p className="text-xs text-olive-deep">
                  {t("auth.modernEpicFormatValid")}
                </p>
              )}
            </div>

            <Input
              autoComplete="bday"
              label={t("auth.dateOfBirth")}
              max={new Date().toISOString().slice(0, 10)}
              onChange={(event) => setDateOfBirth(event.target.value)}
              required
              type="date"
              value={dateOfBirth}
            />

            <div className="space-y-1.5">
              <label
                className="block text-sm font-medium text-dark-olive"
                htmlFor="register-mobile"
              >
                {t("auth.optionalMobile")}
              </label>
              <div className="relative">
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-0 flex h-11 items-center border-r border-soft-border px-4 text-sm font-semibold text-dark-olive"
                >
                  +91
                </span>
                <Input
                  autoComplete="tel-national"
                  className="pl-[4.25rem]"
                  hint={t("auth.optionalMobileHint")}
                  id="register-mobile"
                  inputMode="numeric"
                  maxLength={10}
                  onChange={(event) =>
                    setMobile(event.target.value.replace(/\D/g, "").slice(0, 10))
                  }
                  placeholder="98765 43210"
                  type="tel"
                  value={mobile}
                />
              </div>
            </div>

            <Input
              autoComplete="username"
              label={t("auth.email")}
              maxLength={255}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              readOnly={Boolean(confirmedEmail)}
              required
              type="email"
              value={email}
            />
            {!confirmedEmail && (
              <>
                <Input
                  autoComplete="new-password"
                  hint={t("auth.passwordRegistrationHint")}
                  label={t("auth.password")}
                  minLength={MIN_CITIZEN_PASSWORD_LENGTH}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  type="password"
                  value={password}
                />
                <Input
                  autoComplete="new-password"
                  label={t("auth.confirmPassword")}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  required
                  type="password"
                  value={confirmPassword}
                />
              </>
            )}

            <label className="flex items-start gap-2.5 pt-1 text-sm leading-relaxed text-dark-olive">
              <input
                checked={privacyAccepted}
                className="mt-1 h-4 w-4 shrink-0 accent-terracotta-deep"
                onChange={(event) => setPrivacyAccepted(event.target.checked)}
                type="checkbox"
              />
              <span>
                {t("auth.acknowledge")}{" "}
                <Link className="font-semibold underline underline-offset-2" to="/privacy">
                  {t("auth.privacyPolicy")}
                </Link>{" "}
                {t("auth.and")}{" "}
                <Link className="font-semibold underline underline-offset-2" to="/terms">
                  {t("auth.terms")}
                </Link>
                .
              </span>
            </label>

            <Button
              className="w-full"
              disabled={checkingSession}
              isLoading={submitting}
              type="submit"
              variant="primary"
            >
              {t(confirmedEmail ? "auth.completeProfile" : "auth.createAccount")}
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Button>
          </form>
        )}

        <p className="mt-6 border-t border-soft-border pt-5 text-center text-sm text-dark-olive/70">
          {t("auth.alreadyHaveAccount")}{" "}
          <Link
            className="font-semibold text-terracotta-deep hover:underline"
            to="/login"
            state={{ email: email.trim().toLowerCase() }}
          >
            {t("auth.loginTitle")}
          </Link>
        </p>
      </Card>
    </AuthSplitLayout>
  );
}
