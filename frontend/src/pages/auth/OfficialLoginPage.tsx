import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertCircle, ShieldCheck } from "lucide-react";
import { authApi, ApiError } from "../../services/api";
import { useAuthStore } from "../../stores/authStore";
import { useUiStore } from "../../stores/uiStore";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { Button } from "../../components/ui/Button";
import { createDemoProfile, DEMO_PASSWORD, DEMO_ROLES } from "../../services/demoAuth";

const officialSchema = z.object({
  email: z.string().email("Enter an authorized official email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  officialCode: z.string().optional(),
});

type OfficialValues = z.infer<typeof officialSchema>;

export function OfficialLoginPage() {
  const navigate = useNavigate();
  const setUser = useAuthStore((s) => s.setUser);
  const setDemoUser = useAuthStore((s) => s.setDemoUser);
  const addToast = useUiStore((s) => s.addToast);
  const [serverError, setServerError] = useState<string | null>(null);

  const enterDemo = (demoRole: (typeof DEMO_ROLES)[number]) => {
    setServerError(null);
    setDemoUser(createDemoProfile(demoRole));
    addToast({
      title: `Demo ${demoRole.label} session`,
      description: "Development-only session; no privileged backend access is created.",
      variant: "success",
    });
    navigate(demoRole.target, { replace: true });
  };

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<OfficialValues>({ resolver: zodResolver(officialSchema) });

  const onSubmit = async (values: OfficialValues) => {
    setServerError(null);
    try {
      const { user } = await authApi.officialLogin(values);
      setUser(user);
      addToast({ title: `Official session started (${user.role})`, variant: "success" });
      const target =
        user.role === "election_authority" || user.role === "administrator"
          ? "/authority"
          : user.role === "polling_officer"
            ? "/polling-officer"
            : user.role === "candidate"
              ? "/candidate"
              : user.role === "auditor"
                ? "/auditor"
                : user.role === "security_officer"
                  ? "/security-ops"
                  : user.role === "researcher"
                    ? "/research"
                    : "/citizen";
      navigate(target, { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.isEndpointUnavailable) {
        setServerError(
          "Official login endpoint (/api/v1/auth/official-login) is not yet available on the backend.",
        );
      } else {
        setServerError(err instanceof Error ? err.message : "Authentication failed.");
      }
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <Card className="p-8" variant="default">
        <div className="flex items-center gap-2.5 text-olive-deep">
          <ShieldCheck aria-hidden="true" className="h-5 w-5" />
          <span className="text-xs font-bold uppercase tracking-wider">
            Backend-Authorized Roles
          </span>
        </div>
        <h1 className="mt-2 font-display text-3xl font-semibold text-dark-olive">
          Authorized Official Login
        </h1>
        <p className="mt-1.5 text-xs text-dark-olive/75">
          For Election Authorities, Polling Officers, Candidates, Independent
          Auditors, Security Officers, and System Evaluators.
        </p>

        {serverError && (
          <div
            className="mt-4 flex items-start gap-2 rounded-2xl border border-terracotta/40 bg-terracotta-soft p-3 text-xs font-medium text-terracotta-deep"
            role="alert"
          >
            <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{serverError}</span>
          </div>
        )}

        <form className="mt-6 space-y-4" noValidate onSubmit={handleSubmit(onSubmit)}>
          <Input
            error={errors.email?.message}
            label="Official email"
            type="email"
            {...register("email")}
          />
          <Input
            error={errors.password?.message}
            label="Password"
            type="password"
            {...register("password")}
          />
          <Input
            error={errors.officialCode?.message}
            hint="If issued by your election authority."
            label="Official / Station Code (optional)"
            {...register("officialCode")}
          />
          <Button className="w-full" isLoading={isSubmitting} type="submit" variant="secondary">
            Sign in as Official
          </Button>
          <div className="text-center text-xs">
            <Link className="underline" to="/login">
              Citizen Login instead
            </Link>
          </div>
        </form>

        {import.meta.env.DEV && (
          <div className="mt-6 border-t border-dark-olive/10 pt-5">
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-dark-olive/70">
              Demo Role Login
            </p>
            <p className="mb-3 text-xs text-dark-olive/60">
              Password: <code>{DEMO_PASSWORD}</code>
            </p>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ROLES.map((demoRole) => (
                <button
                  className="rounded-xl border border-dark-olive/15 px-3 py-2 text-left text-xs font-semibold text-dark-olive transition-colors hover:border-olive-deep/40 hover:bg-olive-pale/40"
                  key={demoRole.role}
                  type="button"
                  onClick={() => enterDemo(demoRole)}
                >
                  {demoRole.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
