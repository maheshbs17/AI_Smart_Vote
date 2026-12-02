import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Clock } from "lucide-react";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";

export function SessionExpiredPage() {
  const { t } = useTranslation();

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <Card className="p-8 text-center" variant="default">
        <Clock aria-hidden="true" className="mx-auto h-12 w-12 text-terracotta-deep" />
        <h1 className="mt-4 font-display text-3xl font-semibold text-dark-olive">
          {t("auth.sessionExpiredTitle")}
        </h1>
        <p className="mt-2 text-sm text-dark-olive/75">
          {t("auth.sessionExpiredMessage")}
        </p>
        <Link className="mt-6 inline-block" to="/login">
          <Button variant="primary">Sign in again</Button>
        </Link>
      </Card>
    </div>
  );
}
