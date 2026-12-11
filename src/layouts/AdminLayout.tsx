import { LogOut, Menu, Moon, ShieldCheck, Store, Sun, X } from 'lucide-react';
import { Suspense, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { GlobalSearch } from '../components/GlobalSearch';
import { NotificationBell } from '../components/NotificationBell';
import { LoadState } from '../components/ui';
import { useResource } from '../hooks/useData';
import { resolveMediaUrl } from '../lib/api';
import { useAuthStore } from '../stores/authStore';
import { useThemeStore } from '../stores/themeStore';
import type { Dashboard } from '../types/platform';
import { NAV_GROUPS } from './navigation';

export function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout, hasPermission } = useAuthStore();
  const { store, theme, mode, toggleMode } = useThemeStore();

  // Shares its cache with the dashboard, which starts with the same default period.
  const { data: dashboard } = useResource<Dashboard>(
    ['dashboard', ''],
    '/analytics/dashboard',
    hasPermission('analytics:read'),
  );

  const logoUrl =
    mode === 'dark'
      ? theme?.branding.logoDarkUrl || theme?.branding.logoLightUrl
      : theme?.branding.logoLightUrl;

  const groups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((i) => !i.permissions || i.permissions.some(hasPermission)),
  })).filter((group) => group.items.length > 0);

  return (
    <div className="flex min-h-screen bg-[var(--color-background)] text-[var(--color-text)]">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/40 backdrop-blur-[1px] lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-[var(--color-border)] bg-[var(--color-surface)] transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-[var(--color-border)] px-5">
          <div className="flex items-center gap-3 overflow-hidden">
            {logoUrl ? (
              <img
                src={resolveMediaUrl(logoUrl)}
                alt={store?.name || 'Store Logo'}
                className="h-9 w-9 rounded-[var(--radius-sm)] border border-[var(--color-border)] object-contain p-0.5"
              />
            ) : (
              <div className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-primary)] text-[var(--color-primary-foreground)] shadow-xs">
                <Store className="h-4 w-4" />
              </div>
            )}
            <div className="min-w-0">
              <div className="truncate text-sm font-bold">{store?.name || 'Admin'}</div>
              <div className="truncate text-[11px] text-[var(--color-text-muted)]">
                Commerce Console
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded p-1 text-[var(--color-text-muted)] hover:bg-[var(--color-background)] lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-4 overflow-y-auto p-3">
          {groups.map((group) => (
            <div key={group.title ?? 'main'} className="space-y-0.5">
              {group.title ? (
                <div className="px-3 pb-1 text-xs font-semibold text-[var(--color-text-muted)]">
                  {group.title}
                </div>
              ) : null}
              {group.items.map(({ to, label, icon: Icon, badge }) => {
                const count = dashboard && badge ? dashboard.attention[badge] : 0;
                return (
                  <NavLink
                    key={to}
                    to={to}
                    end={to === '/'}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-[var(--radius-sm)] px-3 py-2 text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-[var(--color-primary)] text-[var(--color-primary-foreground)]'
                          : 'text-[var(--color-text-muted)] hover:bg-[var(--color-background)] hover:text-[var(--color-text)]'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="flex-1">{label}</span>
                    {count > 0 ? (
                      <span className="rounded-full bg-[var(--color-error)] px-1.5 text-[11px] font-semibold text-white">
                        {count > 99 ? '99+' : count}
                      </span>
                    ) : null}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="border-t border-[var(--color-border)] p-4">
          <Link
            to="/account"
            title="My account"
            onClick={() => setSidebarOpen(false)}
            className="flex items-center gap-3"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)]/15 text-xs font-bold text-[var(--color-primary)]">
              {(user?.name || 'A').charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold">{user?.name}</div>
              <div className="flex items-center gap-1 text-[11px] text-[var(--color-text-muted)]">
                <ShieldCheck className="h-3 w-3 text-[var(--color-success)]" />
                <span className="truncate">{user?.role.name}</span>
              </div>
            </div>
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-surface)]/95 px-4 backdrop-blur-xs lg:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-[var(--radius-sm)] border border-[var(--color-border)] p-2 hover:bg-[var(--color-background)] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <GlobalSearch />
          </div>

          <div className="ml-3 flex items-center gap-2">
            <NotificationBell />

            <button
              type="button"
              onClick={toggleMode}
              title={`Switch to ${mode === 'light' ? 'dark' : 'light'} mode`}
              className="flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--color-border)] px-3 py-2 text-xs font-medium transition-colors hover:bg-[var(--color-background)]"
            >
              {mode === 'light' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
              <span className="hidden capitalize sm:inline">{mode}</span>
            </button>

            <button
              type="button"
              onClick={() => void logout()}
              className="flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--color-border)] px-3 py-2 text-xs font-medium text-[var(--color-error)] transition-colors hover:bg-[var(--color-error)]/10"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 lg:p-8">
          <Suspense fallback={<LoadState />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
