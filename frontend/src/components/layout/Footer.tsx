import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Logo } from "../ui/Logo";

export function Footer() {
  const { t } = useTranslation();

  return (
    <footer className="border-t border-soft-border bg-ivory-warm/80 text-dark-olive">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-8 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo showTagline variant="horizontal" />
          <p className="mt-4 max-w-md text-sm leading-relaxed text-dark-olive/75">
            AI Smart Vote is an AI-powered electronic election management and
            voting software system built for national, state, municipal, and
            local elections.
          </p>
        </div>

        <div>
          <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-olive-deep">
            Elections & Citizens
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link className="hover:text-terracotta-deep" to="/about">{t("nav.about")}</Link></li>
            <li><Link className="hover:text-terracotta-deep" to="/upcoming-elections">Upcoming Elections</Link></li>
            <li><Link className="hover:text-terracotta-deep" to="/schedule">Election Schedule</Link></li>
            <li><Link className="hover:text-terracotta-deep" to="/constituencies">Constituencies</Link></li>
            <li><Link className="hover:text-terracotta-deep" to="/voter-information">Voter Information</Link></li>
            <li><Link className="hover:text-terracotta-deep" to="/candidates">Candidate Information</Link></li>
            <li><Link className="hover:text-terracotta-deep" to="/results">{t("nav.results")}</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-olive-deep">
            Governance & Compliance
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link className="hover:text-terracotta-deep" to="/how-to-vote">How to Vote</Link></li>
            <li><Link className="hover:text-terracotta-deep" to="/ai-verification">AI Verification</Link></li>
            <li><Link className="hover:text-terracotta-deep" to="/security">{t("nav.security")}</Link></li>
            <li><Link className="hover:text-terracotta-deep" to="/transparency">Election Transparency</Link></li>
            <li><Link className="hover:text-terracotta-deep" to="/accessibility">{t("nav.accessibility")}</Link></li>
            <li><Link className="hover:text-terracotta-deep" to="/faq">{t("nav.faq")}</Link></li>
            <li><Link className="hover:text-terracotta-deep" to="/contact">Contact & Support</Link></li>
            <li><Link className="hover:text-terracotta-deep" to="/terms">Terms & Conditions</Link></li>
            <li><Link className="hover:text-terracotta-deep" to="/privacy">Privacy Policy</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-soft-border/70 px-4 py-5 text-center text-xs text-dark-olive/70 sm:px-8">
        © {new Date().getFullYear()} AI Smart Vote
      </div>
    </footer>
  );
}
