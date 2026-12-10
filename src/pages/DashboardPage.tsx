import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowUpRight,
  DollarSign,
  Palette,
  ShoppingCart,
  TrendingUp,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { RevenueChart } from '../components/RevenueChart';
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
  const totalStatusCount =
    analytics?.ordersByStatus.reduce((sum, item) => sum + item.count, 0) || 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Welcome back, {user?.name}</h1>
          <p className="mt-0.5 text-sm text-[var(--color-text-muted)]">
            {store?.name || 'Store'} · Real-time revenue, orders, and inventory insights
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {hasPermission('orders:read') && (
            <Link
              to="/orders"
              className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2 text-xs font-semibold transition-colors hover:bg-[var(--color-background)]"
            >
              <span>View Orders</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          )}
          {hasPermission('theme:write') && (
            <Link
              to="/theme-studio"
              className="inline-flex items-center gap-2 rounded-[var(--radius-sm)] bg-[var(--color-primary)] px-4 py-2 text-xs font-semibold text-[var(--color-primary-foreground)] shadow-xs transition-opacity hover:opacity-95"
            >
              <Palette className="h-3.5 w-3.5" />
              <span>Theme Studio</span>
            </Link>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: 'Total Revenue',
            value: `${currency}${(kpis?.totalRevenue ?? 0).toFixed(2)}`,
            sub: `Avg Order: ${currency}${(kpis?.averageOrderValue ?? 0).toFixed(2)}`,
            icon: DollarSign,
            toneClass: 'bg-[var(--color-success)]/12 text-[var(--color-success)]',
          },
          {
            label: 'Total Orders',
            value: String(kpis?.totalOrders ?? 0),
            sub: 'Active non-cancelled orders',
            icon: ShoppingCart,
            toneClass: 'bg-[var(--color-primary)]/12 text-[var(--color-primary)]',
          },
          {
            label: 'Customers',
            value: String(kpis?.totalCustomers ?? 0),
            sub: `${kpis?.totalProducts ?? 0} active catalog products`,
            icon: Users,
            toneClass: 'bg-[var(--color-accent)]/12 text-[var(--color-accent)]',
          },
          {
            label: 'Low Stock Alerts',
            value: String(kpis?.lowStockProducts ?? 0),
            sub: 'Products below threshold',
            icon: AlertTriangle,
            toneClass: 'bg-[var(--color-warning)]/12 text-[var(--color-warning)]',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-xs transition-shadow hover:shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--color-text-muted)]">
                  {card.label}
                </span>
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] ${card.toneClass}`}
                >
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3 text-2xl font-bold tracking-tight">{card.value}</div>
              <div className="mt-1 text-xs text-[var(--color-text-muted)]">{card.sub}</div>
            </div>
          );
        })}
      </div>

      {/* Charts + Status Breakdown */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <RevenueChart data={analytics?.revenueByDay ?? []} currencySymbol={currency} />
        </div>

        <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-xs">
          <h2 className="mb-4 text-sm font-semibold">Orders by Status</h2>
          {analytics?.ordersByStatus.length ? (
            <div className="space-y-3">
              {analytics.ordersByStatus.map((row) => {
                const pct = Math.round((row.count / totalStatusCount) * 100);
                return (
                  <div key={row.status} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium capitalize">{row.status}</span>
                      <span className="text-[var(--color-text-muted)]">
                        {row.count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-[var(--color-background)]">
                      <div
                        style={{ width: `${pct}%` }}
                        className="h-full rounded-full bg-[var(--color-primary)]"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex h-40 items-center justify-center rounded-[var(--radius-sm)] border border-dashed border-[var(--color-border)] text-xs text-[var(--color-text-muted)]">
              No orders recorded yet.
            </div>
          )}
        </div>
      </div>

      {/* Top Selling Products */}
      <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-xs">
        <div className="mb-4 flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-accent)]/12 text-[var(--color-accent)]">
            <TrendingUp className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold">Top Selling Products</h2>
            <p className="text-xs text-[var(--color-text-muted)]">Ranked by total revenue</p>
          </div>
        </div>

        {analytics?.topProducts.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--color-border)] text-xs uppercase text-[var(--color-text-muted)]">
                <tr>
                  <th className="py-2.5 pr-4">Product</th>
                  <th className="py-2.5 pr-4">SKU</th>
                  <th className="py-2.5 pr-4">Units Sold</th>
                  <th className="py-2.5 text-right">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {analytics.topProducts.map((p) => (
                  <tr key={p.sku} className="hover:bg-[var(--color-background)]/50">
                    <td className="py-3 pr-4 font-medium">{p.title}</td>
                    <td className="py-3 pr-4 font-mono text-xs text-[var(--color-text-muted)]">
                      {p.sku}
                    </td>
                    <td className="py-3 pr-4">{p.unitsSold}</td>
                    <td className="py-3 text-right font-semibold">
                      {currency}
                      {p.revenue.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-8 text-center text-xs text-[var(--color-text-muted)]">
            No sales data yet.
          </div>
        )}
      </div>
    </div>
  );
}
