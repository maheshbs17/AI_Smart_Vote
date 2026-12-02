import { useState, type ReactNode } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { LogOut, Menu, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Sidebar, type SidebarLink } from "../components/layout/Sidebar";
import { LanguageSelector } from "../components/ui/LanguageSelector";
import { Logo } from "../components/ui/Logo";
import { authApi } from "../services/api";
import { useAuthStore } from "../stores/authStore";
import { useUiStore } from "../stores/uiStore";
import { cn } from "../utils/cn";

export function PortalLayout({
  roleLabel,
  links,
  headerExtra,
}: {
  roleLabel: string;
  links: SidebarLink[];
  headerExtra?: ReactNode;
}) {
  const { t } = useTranslation();
  const [mobileMenu, setMobileMenu] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const isDemo = useAuthStore((s) => s.isDemo);
  const addToast = useUiStore((s) => s.addToast);

  const handleLogout = async () => {
    if (!isDemo) {
      try {
        await authApi.logout();
      } catch {
        // Clear local session state even if backend session already expired
      }
    }
    clearAuth();
    addToast({ title: "Signed out", variant: "info" });
    navigate("/login");
  };

  const segments = location.pathname.split("/").filter(Boolean);

  return (
    <div className="flex min-h-screen bg-ivory text-dark-olive">
      <a
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-terracotta-deep focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        href="#portal-content"
      >
        {t("accessibility.skipToContent")}
      </a>

      <Sidebar links={links} onLogout={() => void handleLogout()} roleLabel={roleLabel} />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-soft-border bg-ivory/90 px-4 py-3 backdrop-blur-md sm:px-8">
          <div className="flex items-center gap-3">
            <button
              aria-label="Toggle portal menu"
              className="rounded-xl border border-soft-border bg-white p-2 lg:hidden"
              onClick={() => setMobileMenu((v) => !v)}
              type="button"
            >
              {mobileMenu ? (
                <X aria-hidden="true" className="h-5 w-5" />
              ) : (
                <Menu aria-hidden="true" className="h-5 w-5" />
              )}
            </button>
            <div className="lg:hidden">
              <Logo variant="compact" />
            </div>

            <nav aria-label="Breadcrumb" className="hidden items-center gap-1.5 text-xs sm:flex">
              <Link className="text-dark-olive/65 hover:text-dark-olive" to="/">
                Home
              </Link>
              {segments.map((seg, idx) => (
                <span key={`${seg}-${idx}`} className="flex items-center gap-1.5">
                  <span aria-hidden="true" className="text-dark-olive/40">/</span>
                  <span className="capitalize font-medium text-dark-olive">{seg}</span>
                </span>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            {headerExtra}
            <LanguageSelector />
            {user && (
              <div className="hidden text-right sm:block">
                <p className="text-xs font-semibold text-dark-olive">{user.fullName}</p>
                <p className="text-[11px] capitalize text-olive-deep">{user.role}</p>
              </div>
            )}
          </div>
        </header>

        {mobileMenu && (
          <div className="border-b border-soft-border bg-white px-4 py-3 lg:hidden">
            <nav className="space-y-1">
              {links.map((link) => (
                <NavLink
                  key={link.to}
                  className={({ isActive }) =>
                    cn(
                      "flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium",
                      isActive
                        ? "bg-terracotta-soft text-terracotta-deep font-semibold"
                        : "text-dark-olive hover:bg-ivory",
                    )
                  }
                  end={link.end}
                  onClick={() => setMobileMenu(false)}
                  to={link.to}
                >
                  {link.icon}
                  <span>{link.label}</span>
                </NavLink>
              ))}
              <button
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-terracotta-deep hover:bg-terracotta-soft"
                onClick={() => void handleLogout()}
                type="button"
              >
                <LogOut aria-hidden="true" className="h-4 w-4" />
                <span>{t("nav.logout")}</span>
              </button>
            </nav>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-8" id="portal-content">
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
