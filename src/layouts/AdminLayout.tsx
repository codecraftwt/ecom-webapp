import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  ChevronRight,
  FolderTree,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Package,
  Palette,
  Settings,
  Shield,
  ShieldCheck,
  ShoppingCart,
  Store,
  Sun,
  Tag,
  Users,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { apiFetch, resolveMediaUrl } from '../lib/api';
import { useAuthStore } from '../stores/authStore';
import { useThemeStore } from '../stores/themeStore';

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  permission?: string;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/orders', label: 'Orders', icon: ShoppingCart, permission: 'orders:read' },
  { to: '/products', label: 'Products', icon: Package, permission: 'products:read' },
  { to: '/categories', label: 'Categories', icon: FolderTree, permission: 'categories:read' },
  { to: '/customers', label: 'Customers', icon: Users, permission: 'customers:read' },
  { to: '/coupons', label: 'Coupons', icon: Tag, permission: 'coupons:read' },
  { to: '/theme-studio', label: 'Theme Studio', icon: Palette, permission: 'theme:write' },
  { to: '/staff', label: 'Staff & Roles', icon: Shield, permission: 'users:read' },
  { to: '/audit-logs', label: 'Audit Logs', icon: History, permission: 'audit:read' },
  { to: '/settings', label: 'Settings', icon: Settings, permission: 'settings:write' },
];

export function AdminLayout() {
  const queryClient = useQueryClient();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const { user, logout, hasPermission } = useAuthStore();
  const { store, theme, mode, toggleMode } = useThemeStore();

  const { data: notifData } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const res = await apiFetch<{
        success: boolean;
        data: {
          items: Array<{ _id: string; title: string; body: string; isRead: boolean }>;
          unreadCount: number;
        };
      }>('/notifications');
      return res.data;
    },
  });

  const markAllRead = useMutation({
    mutationFn: () => apiFetch('/notifications/read-all', { method: 'POST' }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const logoUrl =
    mode === 'dark'
      ? theme?.branding.logoDarkUrl || theme?.branding.logoLightUrl
      : theme?.branding.logoLightUrl;

  const visibleNav = NAV_ITEMS.filter((item) => !item.permission || hasPermission(item.permission));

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
        className={`fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-[var(--color-border)] bg-[var(--color-surface)] transition-transform duration-200 lg:static lg:translate-x-0 ${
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

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `group flex items-center justify-between rounded-[var(--radius-sm)] px-3 py-2.5 text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-[var(--color-primary)] text-[var(--color-primary-foreground)] shadow-xs'
                      : 'text-[var(--color-text-muted)] hover:bg-[var(--color-background)] hover:text-[var(--color-text)]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <div className="flex items-center gap-3">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </div>
                    {isActive && <ChevronRight className="h-3.5 w-3.5 opacity-80" />}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-[var(--color-border)] p-4">
          <div className="flex items-center gap-3">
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
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-surface)]/95 px-4 backdrop-blur-xs lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-[var(--radius-sm)] border border-[var(--color-border)] p-2 hover:bg-[var(--color-background)] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="hidden items-center gap-2 lg:flex">
              <span className="rounded-full bg-[var(--color-success)]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--color-success)]">
                Live
              </span>
              <span className="text-xs text-[var(--color-text-muted)]">
                {store?.tagline || 'E-Commerce Admin Platform'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                className="relative rounded-[var(--radius-sm)] border border-[var(--color-border)] p-2 transition-colors hover:bg-[var(--color-background)]"
              >
                <Bell className="h-4 w-4" />
                {(notifData?.unreadCount ?? 0) > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--color-error)] text-[10px] font-bold text-white">
                    {notifData?.unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 z-30 mt-2 w-80 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3 shadow-lg">
                  <div className="mb-2 flex items-center justify-between text-xs font-semibold">
                    <span>Notifications</span>
                    <button
                      type="button"
                      onClick={() => markAllRead.mutate()}
                      className="text-[var(--color-primary)] hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-64 space-y-1.5 overflow-y-auto text-xs">
                    {notifData?.items.length ? (
                      notifData.items.slice(0, 8).map((n) => (
                        <div
                          key={n._id}
                          className={`rounded-[var(--radius-sm)] p-2.5 ${
                            n.isRead
                              ? 'bg-[var(--color-background)]'
                              : 'bg-[var(--color-primary)]/10'
                          }`}
                        >
                          <div className="font-semibold">{n.title}</div>
                          <div className="mt-0.5 text-[var(--color-text-muted)]">{n.body}</div>
                        </div>
                      ))
                    ) : (
                      <div className="py-6 text-center text-[var(--color-text-muted)]">
                        No notifications yet
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={toggleMode}
              title={`Switch to ${mode === 'light' ? 'dark' : 'light'} mode`}
              className="flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--color-border)] px-3 py-2 text-xs font-medium transition-colors hover:bg-[var(--color-background)]"
            >
              {mode === 'light' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
              <span className="capitalize">{mode}</span>
            </button>

            <button
              type="button"
              onClick={() => void logout()}
              className="flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--color-border)] px-3 py-2 text-xs font-medium text-[var(--color-error)] transition-colors hover:bg-[var(--color-error)]/10"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
