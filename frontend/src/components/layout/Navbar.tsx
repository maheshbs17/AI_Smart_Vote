import { useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Menu, X } from "lucide-react";
import { useAuthStore } from "../../stores/authStore";
import { Logo } from "../ui/Logo";
import { Button } from "../ui/Button";
import { LanguageSelector } from "../ui/LanguageSelector";
import { cn } from "../../utils/cn";

export function Navbar() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const user = useAuthStore((s) => s.user);
  const isHomePage = pathname === "/";

  const navItems = [
    { to: "/", label: t("nav.home") },
    { to: "/upcoming-elections", label: "Elections" },
    { to: "/constituencies", label: "Constituencies" },
    { to: "/how-to-vote", label: "How to Vote" },
    { to: "/ai-verification", label: "AI Verification" },
    { to: "/transparency", label: "Transparency" },
    { to: "/results", label: t("nav.results") },
  ];

  const portalPath =
    user?.role === "election_authority" || user?.role === "administrator"
      ? "/authority"
      : user?.role === "polling_officer"
        ? "/polling-officer"
        : user?.role === "candidate"
          ? "/candidate"
          : user?.role === "auditor"
            ? "/auditor"
            : user?.role === "security_officer"
              ? "/security-ops"
              : user?.role === "researcher"
                ? "/research"
                : "/citizen";

  return (
    <header className="sticky top-0 z-40 border-b border-soft-border/80 bg-ivory/90 backdrop-blur-md">
      {!isHomePage && (
        <div className="bg-dark-olive px-4 py-1.5 text-center text-[11px] font-medium tracking-wide text-ivory">
          {t("brand.statusBanner")}
        </div>
      )}

      <nav
        aria-label="Public navigation"
        className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-8"
      >
        <Link aria-label="AI Smart Vote home" className="shrink-0" to="/">
          <Logo showTagline variant="horizontal" />
        </Link>

        <div className="hidden items-center gap-6 lg:flex">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              className={({ isActive }) =>
                cn(
                  "text-sm font-medium transition-colors hover:text-terracotta-deep",
                  isActive ? "text-terracotta-deep font-semibold" : "text-dark-olive/85",
                )
              }
              end={item.to === "/"}
              to={item.to}
            >
              {item.label}
            </NavLink>
          ))}
        </div>

        <div className="hidden items-center gap-3 lg:flex">
          <LanguageSelector />

          {user ? (
            <Link to={portalPath}>
              <Button size="sm" variant="secondary">
                Portal
              </Button>
            </Link>
          ) : (
            <>
              <Link to="/login">
                <Button size="sm" variant="outline">
                  {t("nav.login")}
                </Button>
              </Link>
              <Link to="/register">
                <Button size="sm" variant="primary">
                  {t("nav.register")}
                </Button>
              </Link>
            </>
          )}
        </div>

        <button
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          className="rounded-xl border border-soft-border bg-white p-2 text-dark-olive lg:hidden"
          onClick={() => setMobileOpen((o) => !o)}
          type="button"
        >
          {mobileOpen ? (
            <X aria-hidden="true" className="h-5 w-5" />
          ) : (
            <Menu aria-hidden="true" className="h-5 w-5" />
          )}
        </button>
      </nav>

      {mobileOpen && (
        <div className="border-t border-soft-border bg-ivory px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-2">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                className={({ isActive }) =>
                  cn(
                    "rounded-xl px-3 py-2 text-sm font-medium",
                    isActive
                      ? "bg-terracotta-soft text-terracotta-deep font-semibold"
                      : "text-dark-olive hover:bg-white",
                  )
                }
                end={item.to === "/"}
                onClick={() => setMobileOpen(false)}
                to={item.to}
              >
                {item.label}
              </NavLink>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-soft-border pt-4">
            <LanguageSelector />
            <Link className="flex-1" onClick={() => setMobileOpen(false)} to="/login">
              <Button className="w-full" size="sm" variant="outline">
                {t("nav.login")}
              </Button>
            </Link>
            <Link className="flex-1" onClick={() => setMobileOpen(false)} to="/register">
              <Button className="w-full" size="sm" variant="primary">
                {t("nav.register")}
              </Button>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
