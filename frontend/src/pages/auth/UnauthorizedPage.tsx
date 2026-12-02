import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ShieldAlert } from "lucide-react";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";

export function UnauthorizedPage() {
  const { t } = useTranslation();

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <Card className="p-8 text-center" variant="default">
        <ShieldAlert aria-hidden="true" className="mx-auto h-12 w-12 text-terracotta-deep" />
        <h1 className="mt-4 font-display text-3xl font-semibold text-dark-olive">
          {t("auth.unauthorizedTitle")}
        </h1>
        <p className="mt-2 text-sm text-dark-olive/75">
          {t("auth.unauthorizedMessage")}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link to="/">
            <Button variant="outline">Go Home</Button>
          </Link>
          <Link to="/login">
            <Button variant="primary">Switch Account</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
