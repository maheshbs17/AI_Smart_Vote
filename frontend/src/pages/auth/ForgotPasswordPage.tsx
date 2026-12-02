import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { authApi, ApiError } from "../../services/api";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { Button } from "../../components/ui/Button";

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatus(null);
    try {
      const res = await authApi.forgotPassword(email);
      setStatus(res.message);
    } catch (err) {
      if (err instanceof ApiError && err.isEndpointUnavailable) {
        setStatus("Password reset endpoint is not yet implemented on the backend.");
      } else {
        setStatus(err instanceof Error ? err.message : "Unable to process request.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <Card className="p-8" variant="default">
        <h1 className="font-display text-3xl font-semibold text-dark-olive">
          Forgot Password
        </h1>
        <p className="mt-2 text-sm text-dark-olive/75">
          Enter your institutional email to request a password reset link.
        </p>
        <form className="mt-6 space-y-4" onSubmit={onSubmit}>
          <Input
            label="Email address"
            onChange={(e) => setEmail(e.target.value)}
            required
            type="email"
            value={email}
          />
          {status && (
            <p className="rounded-xl bg-ivory-warm p-3 text-xs text-dark-olive" role="status">
              {status}
            </p>
          )}
          <Button className="w-full" isLoading={loading} type="submit">
            Request Reset Link
          </Button>
          <div className="text-center text-xs">
            <Link className="underline" to="/login">
              Back to Login
            </Link>
          </div>
        </form>
      </Card>
    </div>
  );
}
