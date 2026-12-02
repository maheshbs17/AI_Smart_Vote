import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { authApi, ApiError } from "../../services/api";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { Button } from "../../components/ui/Button";

export function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      setStatus("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const res = await authApi.resetPassword({ password });
      setStatus(res.message);
    } catch (err) {
      if (err instanceof ApiError && err.isEndpointUnavailable) {
        setStatus("Password reset endpoint is not yet implemented on the backend.");
      } else {
        setStatus(err instanceof Error ? err.message : "Reset failed.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <Card className="p-8" variant="default">
        <h1 className="font-display text-3xl font-semibold text-dark-olive">
          Reset Password
        </h1>
        <form className="mt-6 space-y-4" onSubmit={onSubmit}>
          <Input
            label="New password"
            minLength={10}
            onChange={(e) => setPassword(e.target.value)}
            required
            type="password"
            value={password}
          />
          <Input
            label="Confirm new password"
            minLength={10}
            onChange={(e) => setConfirm(e.target.value)}
            required
            type="password"
            value={confirm}
          />
          {status && (
            <p className="rounded-xl bg-ivory-warm p-3 text-xs text-dark-olive" role="status">
              {status}
            </p>
          )}
          <Button className="w-full" isLoading={loading} type="submit">
            Update Password
          </Button>
          <div className="text-center text-xs">
            <Link className="underline" to="/login">
              Return to Login
            </Link>
          </div>
        </form>
      </Card>
    </div>
  );
}
