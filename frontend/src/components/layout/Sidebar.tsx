import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { ChevronLeft, ChevronRight, LogOut } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "../../utils/cn";
import { Logo } from "../ui/Logo";
import { useUiStore } from "../../stores/uiStore";

export interface SidebarLink {
  to: string;
  label: string;
  icon: ReactNode;
  end?: boolean;
}

export function Sidebar({
  links,
  roleLabel,
  onLogout,
}: {
  links: SidebarLink[];
  roleLabel: string;
  onLogout: () => void;
}) {
  const { t } = useTranslation();
  const collapsed = useUiStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);

  return (
    <aside
      aria-label={`${roleLabel} navigation`}
      className={cn(
        "hidden shrink-0 flex-col border-r border-soft-border bg-white/90 transition-all duration-200 lg:flex",
        collapsed ? "w-20" : "w-64",
      )}
    >
      <div className="flex items-center justify-between border-b border-soft-border px-4 py-4">
        <Logo variant={collapsed ? "mark" : "horizontal"} />
        <button
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="rounded-lg p-1.5 text-dark-olive/70 hover:bg-ivory"
          onClick={toggleSidebar}
          type="button"
        >
          {collapsed ? (
            <ChevronRight aria-hidden="true" className="h-4 w-4" />
          ) : (
            <ChevronLeft aria-hidden="true" className="h-4 w-4" />
          )}
        </button>
      </div>

      {!collapsed && (
        <div className="px-5 pt-4">
          <span className="inline-block rounded-full bg-lavender-grey/80 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-dark-olive">
            {roleLabel}
          </span>
        </div>
      )}

      <nav className="flex-1 space-y-1 p-3">
        {links.map((link) => (
          <NavLink
            key={link.to}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-terracotta-soft text-terracotta-deep font-semibold"
                  : "text-dark-olive/80 hover:bg-ivory hover:text-dark-olive",
              )
            }
            end={link.end}
            title={collapsed ? link.label : undefined}
            to={link.to}
          >
            <span className="shrink-0">{link.icon}</span>
            {!collapsed && <span className="truncate">{link.label}</span>}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-soft-border p-3">
        <button
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-dark-olive/80 hover:bg-terracotta-soft hover:text-terracotta-deep"
          onClick={onLogout}
          type="button"
        >
          <LogOut aria-hidden="true" className="h-4 w-4 shrink-0" />
          {!collapsed && <span>{t("nav.logout")}</span>}
        </button>
      </div>
    </aside>
  );
}
