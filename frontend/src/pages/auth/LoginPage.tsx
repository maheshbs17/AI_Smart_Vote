import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AlertCircle, ArrowRight, LockKeyhole } from "lucide-react";
import { AuthSplitLayout } from "../../components/layout/AuthSplitLayout";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { ApiError, authApi } from "../../services/api";
import { createDemoProfile, DEMO_ROLES } from "../../services/demoAuth";
import { useAuthStore } from "../../stores/authStore";
import { useUiStore } from "../../stores/uiStore";
import { getPortalPath } from "../../utils/authRoutes";
import { isAuthRateLimited, isSupabaseSetupError } from "../../utils/authErrors";
import { isValidEmail } from "../../utils/authValidation";

interface LoginRouteState {
  email?: string;
}

export function LoginPage() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const routeState = location.state as LoginRouteState | null;
  const [email, setEmail] = useState(routeState?.email ?? "");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const setDemoUser = useAuthStore((state) => state.setDemoUser);
  const setUser = useAuthStore((state) => state.setUser);
  const addToast = useUiStore((state) => state.addToast);

  const enterDemo = (demoRole: (typeof DEMO_ROLES)[number]) => {
    setError(null);
    setDemoUser(createDemoProfile(demoRole));
    addToast({
      title: `Demo ${demoRole.label} session`,
      description:
        "Development-only session; no Supabase authentication or election action is performed.",
      variant: "success",
    });
    navigate(demoRole.target, { replace: true });
  };

  const signIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const normalizedEmail = email.trim().toLowerCase();
    if (!isValidEmail(normalizedEmail)) {
      setError(t("auth.invalidEmail"));
      return;
    }
    if (!password) {
      setError(t("auth.passwordRequired"));
      return;
    }

    const authState = useAuthStore.getState();
    if (authState.isDemo) authState.clearAuth();
    authState.setProfileRegistrationPending(true);
    setSubmitting(true);
    try {
      const user = await authApi.authenticateCitizen(normalizedEmail, password);
      setUser(user);
      navigate(getPortalPath(user.role), { replace: true });
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.code === "PROFILE_NOT_PROVISIONED") {
        navigate("/register", { replace: true });
        return;
      }
      const code = (requestError as { code?: string } | null)?.code;
      if (code === "email_not_confirmed") {
        setError(t("auth.emailConfirmationRequired"));
      } else if (isAuthRateLimited(requestError)) {
        setError(t("auth.authRateLimited"));
      } else if (isSupabaseSetupError(requestError)) {
        setError(requestError.message);
      } else {
        setError(t("auth.loginFailed"));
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
          {t("auth.loginTitle")}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-dark-olive/70">
          {t("auth.loginSubtitle")}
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

        <form className="mt-6 space-y-5" noValidate onSubmit={(event) => void signIn(event)}>
          <Input
            autoComplete="username"
            label={t("auth.email")}
            maxLength={255}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            required
            type="email"
            value={email}
          />
          <Input
            autoComplete="current-password"
            label={t("auth.password")}
            onChange={(event) => setPassword(event.target.value)}
            required
            type="password"
            value={password}
          />
          <Link className="block text-sm font-semibold text-terracotta-deep hover:underline" to="/forgot-password">
            {t("auth.forgotPassword")}
          </Link>
          <Button className="w-full" isLoading={submitting} type="submit" variant="primary">
            <LockKeyhole aria-hidden="true" className="h-4 w-4" />
            {t("auth.signIn")}
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </Button>
        </form>

        <p className="mt-6 border-t border-soft-border pt-5 text-center text-sm text-dark-olive/70">
          {t("auth.noAccount")}{" "}
          <Link className="font-semibold text-terracotta-deep hover:underline" to="/register">
            {t("auth.createAccount")}
          </Link>
        </p>
      </Card>

      {import.meta.env.DEV && (
        <Card className="mt-5 border-dashed p-5" variant="default">
          <div className="flex items-center justify-between gap-2">
            <p className="font-heading text-xs font-bold uppercase tracking-wider text-dark-olive/70">
              Demo Role Login
            </p>
            <span className="rounded-full bg-ivory-warm px-2 py-1 text-[10px] text-dark-olive/60">
              Development only
            </span>
          </div>
          <p className="mb-3 mt-2 text-xs text-dark-olive/60">
            Demo-only in-memory sessions; no real authentication is performed.
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {DEMO_ROLES.map((demoRole) => (
              <button
                className="rounded-xl border border-dark-olive/15 px-3 py-2 text-left text-xs font-semibold text-dark-olive transition-colors hover:border-olive-deep/40 hover:bg-olive-pale/40"
                key={demoRole.role}
                onClick={() => enterDemo(demoRole)}
                type="button"
              >
                {demoRole.label}
              </button>
            ))}
          </div>
        </Card>
      )}
    </AuthSplitLayout>
  );
}
