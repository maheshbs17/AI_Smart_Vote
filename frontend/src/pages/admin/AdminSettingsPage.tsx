import { Card } from "../../components/ui/Card";
import { LanguageSelector } from "../../components/ui/LanguageSelector";

export function AdminSettingsPage() {
  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-semibold text-dark-olive">
        Administrator Settings
      </h1>
      <Card className="flex items-center justify-between" variant="default">
        <div>
          <h2 className="font-heading text-lg font-bold">Portal Language</h2>
          <p className="text-xs text-dark-olive/70">Select interface language.</p>
        </div>
        <LanguageSelector />
      </Card>
    </div>
  );
}
