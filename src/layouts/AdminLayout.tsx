import { ChevronRight, LogOut, Menu, Moon, Store, Sun, X } from "lucide-react";
import { Suspense, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { GlobalSearch } from "../components/GlobalSearch";
import { NotificationBell } from "../components/NotificationBell";
import { LoadState } from "../components/ui";
import { useResource } from "../hooks/useData";
import { resolveMediaUrl } from "../lib/api";
import { useAuthStore } from "../stores/authStore";
import { useThemeStore } from "../stores/themeStore";
import type { Dashboard } from "../types/platform";
import { NAV_GROUPS } from "./navigation";

const HEADER_BUTTON =
  "flex h-8 items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--color-line)] bg-[var(--color-surface)] px-3 text-xs font-medium shadow-[var(--shadow-xs)] transition-colors hover:bg-[var(--color-fill)]";

function initials(name = ""): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "A"
  );
}

export function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  // The top bar (search, notifications, mode, sign out) belongs to the dashboard only.
  const isDashboard = useLocation().pathname === "/";
  const { user, logout, hasPermission } = useAuthStore();
  const { store, theme, mode, toggleMode } = useThemeStore();

  // Shares its cache with the dashboard, which starts with the same default period.
  const { data: dashboard } = useResource<Dashboard>(
    ["dashboard", ""],
    "/analytics/dashboard",
    hasPermission("analytics:read"),
  );

  // The sidebar is dark, so the logo made for dark backgrounds fits it best.
  const logoUrl = theme?.branding.logoDarkUrl || theme?.branding.logoLightUrl;
  const close = () => setSidebarOpen(false);

  const groups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter(
      (i) => !i.permissions || i.permissions.some(hasPermission),
    ),
  })).filter((group) => group.items.length > 0);

  return (
    <div className="flex min-h-screen text-[var(--color-text)]">
      {sidebarOpen ? (
        <div
          className="animate-fade-in fixed inset-0 z-20 bg-[#0a0e1c]/50 backdrop-blur-sm lg:hidden"
          onClick={close}
        />
      ) : null}

      <aside
        className={`fixed inset-y-0 left-0 z-30 flex w-[232px] flex-col bg-[var(--color-ink)] text-white transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* A soft glow of the brand colour behind the logo. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-48 opacity-60"
          style={{
            background:
              "radial-gradient(120% 80% at 0% 0%, color-mix(in oklab, var(--color-primary) 45%, transparent), transparent 70%)",
          }}
        />
        <div className="relative flex h-14 items-center justify-between px-4">
          <Link
            to="/"
            onClick={close}
            className="flex min-w-0 items-center gap-2.5"
          >
            {logoUrl ? (
              <img
                src={resolveMediaUrl(logoUrl)}
                alt=""
                className="h-8 w-8 rounded-[var(--radius-sm)] bg-white/10 object-contain p-1 ring-1 ring-white/15"
              />
            ) : (
              <span
                style={{ background: "var(--gradient-brand)" }}
                className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] text-white shadow-[var(--shadow-primary)] ring-1 ring-white/20"
              >
                <Store className="h-4 w-4" />
              </span>
            )}
            <span className="min-w-0">
              <span className="block truncate text-sm font-bold tracking-tight">
                {store?.name || "Admin"}
              </span>
              <span className="block truncate text-[10.5px] font-medium text-white/50">
                Admin console
              </span>
            </span>
          </Link>
          <button
            type="button"
            aria-label="Close menu"
            onClick={close}
            className="rounded-[var(--radius-sm)] p-1.5 text-white/60 hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="relative flex-1 space-y-4 overflow-y-auto px-2.5 pt-1 pb-3 [scrollbar-color:rgb(255_255_255/0.15)_transparent]">
          {groups.map((group) => (
            <div key={group.title ?? "main"} className="space-y-0.5">
              {group.title ? (
                <div className="px-2.5 pb-1 text-[10px] font-semibold tracking-[0.12em] text-white/40 uppercase">
                  {group.title}
                </div>
              ) : null}
              {group.items.map(({ to, label, icon: Icon, badge }) => {
                const count =
                  dashboard && badge ? dashboard.attention[badge] : 0;
                return (
                  <NavLink
                    key={to}
                    to={to}
                    end={to === "/"}
                    onClick={close}
                    className={({ isActive }) =>
                      `group relative flex items-center gap-2.5 rounded-[var(--radius-sm)] px-2.5 py-1 text-[13px] font-medium transition-colors ${
                        isActive
                          ? "bg-white/[0.09] text-white"
                          : "text-white/65 hover:bg-white/[0.05] hover:text-white"
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive ? (
                          <span
                            aria-hidden
                            className="absolute top-1.5 bottom-1.5 left-0 w-[3px] rounded-r-full bg-[var(--color-primary)]"
                          />
                        ) : null}
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] transition-colors ${
                            isActive
                              ? "bg-[var(--color-primary)] text-[var(--color-primary-foreground)] shadow-[var(--shadow-primary)]"
                              : "bg-white/[0.06] text-white/70 group-hover:text-white"
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        <span className="flex-1 truncate">{label}</span>
                        {count > 0 ? (
                          <span className="min-w-[18px] rounded-full bg-[var(--color-error)] px-1 text-center text-[10px] leading-[18px] font-semibold text-white">
                            {count > 99 ? "99+" : count}
                          </span>
                        ) : null}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="relative p-2.5">
          <Link
            to="/account"
            title="My account"
            onClick={close}
            className="flex items-center gap-2.5 rounded-[var(--radius-md)] bg-white/[0.06] p-2 ring-1 ring-white/10 transition-colors hover:bg-white/[0.1]"
          >
            <span
              style={{ background: "var(--gradient-brand)" }}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
            >
              {initials(user?.name)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-semibold">
                {user?.name}
              </span>
              <span className="block truncate text-[10.5px] text-white/50">
                {user?.role.name}
              </span>
            </span>
            <ChevronRight className="h-3.5 w-3.5 text-white/40" />
          </Link>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {isDashboard ? (
          <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-3 border-b border-[var(--color-line)] bg-[color-mix(in_oklab,var(--color-canvas)_80%,transparent)] px-4 backdrop-blur-xl lg:px-6">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <button
                type="button"
                aria-label="Open menu"
                onClick={() => setSidebarOpen(true)}
                className={`${HEADER_BUTTON} lg:hidden`}
              >
                <Menu className="h-3.5 w-3.5" />
              </button>
              <GlobalSearch />
            </div>

            <div className="flex items-center gap-2">
              <NotificationBell />
              <button
                type="button"
                onClick={toggleMode}
                aria-label={`Switch to ${mode === "light" ? "dark" : "light"} mode`}
                title={`Switch to ${mode === "light" ? "dark" : "light"} mode`}
                className={HEADER_BUTTON}
              >
                {mode === "light" ? (
                  <Moon className="h-3.5 w-3.5" />
                ) : (
                  <Sun className="h-3.5 w-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => void logout()}
                className={`${HEADER_BUTTON} text-[var(--color-error)]`}
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </div>
          </header>
        ) : (
          <div className="flex h-12 items-center border-b border-[var(--color-line)] px-4 lg:hidden">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setSidebarOpen(true)}
              className={HEADER_BUTTON}
            >
              <Menu className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <main className="mx-auto w-full max-w-[1600px] flex-1 p-4 lg:px-6 lg:py-5">
          <Suspense fallback={<LoadState />}>
            <div className="animate-rise">
              <Outlet />
            </div>
          </Suspense>
        </main>
      </div>
    </div>
  );
}
