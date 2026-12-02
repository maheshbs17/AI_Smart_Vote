import { Globe } from "lucide-react";
import { useTranslation } from "react-i18next";

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "kn", label: "ಕನ್ನಡ" },
  { code: "hi", label: "हिन्दी" },
];

export function LanguageSelector({ className = "" }: { className?: string }) {
  const { i18n, t } = useTranslation();

  return (
    <label className={`inline-flex items-center gap-1.5 text-xs font-medium text-dark-olive ${className}`}>
      <Globe aria-hidden="true" className="h-4 w-4 text-olive-deep" />
      <span className="sr-only">{t("common.language")}</span>
      <select
        aria-label={t("common.language")}
        className="rounded-full border border-soft-border bg-white/90 px-3 py-1.5 text-xs font-medium text-dark-olive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta-deep"
        onChange={(e) => void i18n.changeLanguage(e.target.value)}
        value={i18n.language}
      >
        {LANGUAGES.map((lang) => (
          <option key={lang.code} value={lang.code}>
            {lang.label}
          </option>
        ))}
      </select>
    </label>
  );
}
