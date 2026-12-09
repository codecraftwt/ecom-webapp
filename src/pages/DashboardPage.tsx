import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  DollarSign,
  Palette,
  ShoppingCart,
  TrendingUp,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../lib/api';
import { useAuthStore } from '../stores/authStore';
import { useThemeStore } from '../stores/themeStore';
import type { AnalyticsOverview } from '../types/platform';

export function DashboardPage() {
  const { user, hasPermission } = useAuthStore();
  const { store } = useThemeStore();
  const currency = store?.currencySymbol || '$';

  const { data: analytics } = useQuery({
    queryKey: ['analytics-overview'],
    enabled: hasPermission('analytics:read'),
    queryFn: async () => {
      const res = await apiFetch<{ success: boolean; data: AnalyticsOverview }>(
        '/analytics/overview',
      );
      return res.data;
    },
  });

  const kpis = analytics?.kpis;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Welcome back, {user?.name}</h1>
          <p className="text-sm text-[var(--color-text-muted)]">
            {store?.name || 'Store'} · Live business overview
          </p>
        </div>

        {hasPermission('theme:write') && (
          <Link
            to="/theme-studio"
            className="inline-flex items-center gap-2 rounded-[var(--radius-sm)] bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-[var(--color-primary-foreground)]"
          >
            <Palette className="h-4 w-4" />
            <span>Open Theme Studio</span>
          </Link>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
          <div className="flex items-center justify-between text-sm text-[var(--color-text-muted)]">
            <span>Total Revenue</span>
            <DollarSign className="h-4 w-4 text-[var(--color-success)]" />
          </div>
          <div className="mt-2 text-2xl font-bold">
            {currency}
            {(kpis?.totalRevenue ?? 0).toFixed(2)}
          </div>
          <div className="mt-1 text-xs text-[var(--color-text-muted)]">
            AOV: {currency}
            {(kpis?.averageOrderValue ?? 0).toFixed(2)}
          </div>
        </div>

        <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
          <div className="flex items-center justify-between text-sm text-[var(--color-text-muted)]">
            <span>Total Orders</span>
            <ShoppingCart className="h-4 w-4 text-[var(--color-primary)]" />
          </div>
          <div className="mt-2 text-2xl font-bold">{kpis?.totalOrders ?? 0}</div>
          <div className="mt-1 text-xs text-[var(--color-text-muted)]">Excludes cancelled/refunded</div>
        </div>

        <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
          <div className="flex items-center justify-between text-sm text-[var(--color-text-muted)]">
            <span>Customers</span>
            <Users className="h-4 w-4 text-[var(--color-accent)]" />
          </div>
          <div className="mt-2 text-2xl font-bold">{kpis?.totalCustomers ?? 0}</div>
          <div className="mt-1 text-xs text-[var(--color-text-muted)]">
            {kpis?.totalProducts ?? 0} products in catalog
          </div>
        </div>

        <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
          <div className="flex items-center justify-between text-sm text-[var(--color-text-muted)]">
            <span>Low Stock Alerts</span>
            <AlertTriangle className="h-4 w-4 text-[var(--color-warning)]" />
          </div>
          <div className="mt-2 text-2xl font-bold">{kpis?.lowStockProducts ?? 0}</div>
          <div className="mt-1 text-xs text-[var(--color-text-muted)]">Products needing restock</div>
        </div>
      </div>

      {/* Top Products & Status Breakdown */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
          <div className="mb-3 flex items-center gap-2 text-base font-semibold">
            <TrendingUp className="h-4 w-4 text-[var(--color-primary)]" />
            <span>Top Selling Products</span>
          </div>
          {analytics?.topProducts.length ? (
            <div className="space-y-2 text-sm">
              {analytics.topProducts.map((p) => (
                <div
                  key={p.sku}
                  className="flex items-center justify-between rounded-[var(--radius-sm)] bg-[var(--color-background)] px-3 py-2"
                >
                  <div>
                    <div className="font-medium">{p.title}</div>
                    <div className="text-xs text-[var(--color-text-muted)]">
                      {p.sku} · {p.unitsSold} sold
                    </div>
                  </div>
                  <span className="font-semibold">
                    {currency}
                    {p.revenue.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[var(--color-text-muted)]">No sales data yet.</p>
          )}
        </div>

        <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
          <h2 className="mb-3 text-base font-semibold">Orders by Status</h2>
          {analytics?.ordersByStatus.length ? (
            <div className="grid grid-cols-2 gap-2 text-sm">
              {analytics.ordersByStatus.map((row) => (
                <div
                  key={row.status}
                  className="flex items-center justify-between rounded-[var(--radius-sm)] bg-[var(--color-background)] px-3 py-2"
                >
                  <span className="capitalize text-[var(--color-text-muted)]">{row.status}</span>
                  <span className="font-bold">{row.count}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[var(--color-text-muted)]">No orders recorded yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}
