import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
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
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-[var(--color-border)] bg-[var(--color-surface)] transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-[var(--color-border)] px-5">
          <div className="flex items-center gap-2.5 overflow-hidden">
            {logoUrl ? (
              <img
                src={resolveMediaUrl(logoUrl)}
                alt={store?.name || 'Store Logo'}
                className="h-8 w-8 rounded-[var(--radius-sm)] object-contain"
              />
            ) : (
              <div className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-primary)] text-[var(--color-primary-foreground)]">
                <Store className="h-4 w-4" />
              </div>
            )}
            <span className="truncate font-semibold">{store?.name || 'Admin'}</span>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded p-1 text-[var(--color-text-muted)] lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-[var(--radius-sm)] px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[var(--color-primary)] text-[var(--color-primary-foreground)]'
                      : 'text-[var(--color-text-muted)] hover:bg-[var(--color-background)] hover:text-[var(--color-text)]'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-[var(--color-border)] p-4">
          <div className="flex items-center gap-2 text-xs text-[var(--color-text-muted)]">
            <ShieldCheck className="h-4 w-4 text-[var(--color-success)]" />
            <span className="truncate">{user?.role.name}</span>
          </div>
          <div className="mt-1 truncate text-sm font-medium">{user?.name}</div>
          <div className="truncate text-xs text-[var(--color-text-muted)]">{user?.email}</div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-surface)] px-4 lg:px-6">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="rounded-[var(--radius-sm)] border border-[var(--color-border)] p-2 lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="hidden text-sm text-[var(--color-text-muted)] lg:block">
            {store?.tagline || 'E-Commerce Admin Platform'}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                className="relative rounded-[var(--radius-sm)] border border-[var(--color-border)] p-2 hover:bg-[var(--color-background)]"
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
                      className="text-[var(--color-primary)]"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-64 space-y-1.5 overflow-y-auto text-xs">
                    {notifData?.items.length ? (
                      notifData.items.slice(0, 8).map((n) => (
                        <div
                          key={n._id}
                          className={`rounded p-2 ${
                            n.isRead ? 'bg-[var(--color-background)]' : 'bg-[var(--color-primary)]/10'
                          }`}
                        >
                          <div className="font-semibold">{n.title}</div>
                          <div className="text-[var(--color-text-muted)]">{n.body}</div>
                        </div>
                      ))
                    ) : (
                      <div className="py-4 text-center text-[var(--color-text-muted)]">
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
              className="flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--color-border)] px-3 py-1.5 text-sm hover:bg-[var(--color-background)]"
            >
              {mode === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
              <span className="capitalize">{mode}</span>
            </button>

            <button
              type="button"
              onClick={() => void logout()}
              className="flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--color-border)] px-3 py-1.5 text-sm text-[var(--color-error)] hover:bg-[var(--color-background)]"
            >
              <LogOut className="h-4 w-4" />
              <span>Logout</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
