import {
  Banknote,
  Package,
  Plus,
  ReceiptText,
  ShoppingCart,
  TrendingUp,
  UserPlus,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart } from '../components/BarChart';
import { OrderBadge, Thumb } from '../components/StatusBadges';
import { Card, DateRange, LinkButton, LoadState, PageHeader, StatCard } from '../components/ui';
import { useResource } from '../hooks/useData';
import { useListParams } from '../hooks/useListParams';
import { errorMessage } from '../lib/api';
import { addDays, storeToday } from '../lib/dates';
import { formatDateTime, formatMoney, formatNumber, humanize, plural } from '../lib/format';
import { useAuthStore } from '../stores/authStore';
import type { Dashboard } from '../types/platform';

const ATTENTION: Array<{
  key: keyof Dashboard['attention'];
  label: string;
  to: string;
  permission: string;
}> = [
  { key: 'toConfirm', label: 'orders to confirm', to: '/orders?status=pending', permission: 'orders:read' },
  {
    key: 'toShip',
    label: 'orders to ship',
    to: '/orders?status=confirmed,processing',
    permission: 'orders:read',
  },
  {
    key: 'paymentsDue',
    label: 'payments due',
    to: '/payments?paymentStatus=pending',
    permission: 'orders:read',
  },
  {
    key: 'outOfStock',
    label: 'variants out of stock',
    to: '/inventory?status=active&stock=out',
    permission: 'products:read',
  },
  {
    key: 'lowStock',
    label: 'variants running low',
    to: '/inventory?status=active&stock=low',
    permission: 'products:read',
  },
  {
    key: 'pendingReviews',
    label: 'reviews to approve',
    to: '/reviews?status=pending',
    permission: 'reviews:read',
  },
  {
    key: 'expiringCoupons',
    label: 'coupons ending soon',
    to: '/coupons?state=live',
    permission: 'coupons:read',
  },
];

function change(current: number, previous: number): string {
  if (previous === 0) return current === 0 ? 'Same as the period before' : 'None in the period before';
  const percent = Math.round(((current - previous) / previous) * 100);
  return percent === 0
    ? 'Same as the period before'
    : `${percent > 0 ? '▲' : '▼'} ${Math.abs(percent)}% on the period before`;
}

function shortDay(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
}

export function DashboardPage() {
  const { user, hasPermission } = useAuthStore();
  const canSeeNumbers = hasPermission('analytics:read');
  const params = useListParams();
  const [metric, setMetric] = useState<'revenue' | 'orders'>('revenue');
  const { data, error, refetch } = useResource<Dashboard>(
    ['dashboard', params.query],
    `/analytics/dashboard${params.query ? `?${params.query}` : ''}`,
    canSeeNumbers,
  );

  const today = storeToday();
  const from = params.get('from') || addDays(today, -29);
  const to = params.get('to') || today;
  const period = `from=${from}&to=${to}`;
  const attention = ATTENTION.filter((a) => hasPermission(a.permission) && data?.attention[a.key]);

  return (
    <div className="space-y-5">
      <PageHeader title="Dashboard" description={`Signed in as ${user?.name}`}>
        {hasPermission('orders:write') ? (
          <LinkButton to="/orders/new" icon={Plus}>
            New order
          </LinkButton>
        ) : null}
        {hasPermission('products:write') ? (
          <LinkButton to="/products/new" icon={Package}>
            New product
          </LinkButton>
        ) : null}
        {canSeeNumbers ? (
          <DateRange from={from} to={to} onChange={params.set} allowAll={false} />
        ) : null}
      </PageHeader>

      {!canSeeNumbers ? (
        <Card>
          <p className="text-sm text-[var(--color-text-muted)]">
            Your role doesn't include sales figures. Use the menu to open the sections you manage.
          </p>
        </Card>
      ) : !data ? (
        <LoadState error={error ? errorMessage(error) : null} onRetry={() => void refetch()} />
      ) : (
        <>
          <Card title="Needs attention">
            {attention.length === 0 ? (
              <p className="text-sm text-[var(--color-text-muted)]">Nothing is waiting for you.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {attention.map((a) => (
                  <Link
                    key={a.key}
                    to={a.to}
                    className="rounded-[var(--radius-sm)] border border-[var(--color-border)] px-3 py-2 text-sm hover:border-[var(--color-primary)]"
                  >
                    <strong>{formatNumber(data.attention[a.key])}</strong> {a.label}
                  </Link>
                ))}
              </div>
            )}
          </Card>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard
              label="Revenue"
              icon={Banknote}
              tone="success"
              value={formatMoney(data.current.revenue)}
              sub={change(data.current.revenue, data.previous.revenue)}
              to={`/reports?type=sales&${period}`}
            />
            <StatCard
              label="Orders"
              icon={ShoppingCart}
              value={formatNumber(data.current.orders)}
              sub={change(data.current.orders, data.previous.orders)}
              to={hasPermission('orders:read') ? `/orders?${period}` : undefined}
            />
            <StatCard
              label="Average order"
              icon={ReceiptText}
              value={formatMoney(data.current.averageOrderValue)}
              sub={change(data.current.averageOrderValue, data.previous.averageOrderValue)}
            />
            <StatCard
              label="Units sold"
              icon={TrendingUp}
              value={formatNumber(data.current.units)}
              sub={change(data.current.units, data.previous.units)}
              to={`/reports?type=products&${period}`}
            />
            <StatCard
              label="New customers"
              icon={UserPlus}
              value={formatNumber(data.current.newCustomers)}
              sub={change(data.current.newCustomers, data.previous.newCustomers)}
              to={hasPermission('customers:read') ? `/customers?${period}` : undefined}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <BarChart
                title={metric === 'revenue' ? 'Revenue per day' : 'Orders per day'}
                points={data.revenueByDay.map((d) => ({ label: shortDay(d.date), value: d[metric] }))}
                format={metric === 'revenue' ? formatMoney : formatNumber}
                action={
                  <select
                    aria-label="Measure"
                    value={metric}
                    onChange={(e) => setMetric(e.target.value as typeof metric)}
                    className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1.5 text-xs"
                  >
                    <option value="revenue">Revenue</option>
                    <option value="orders">Orders</option>
                  </select>
                }
              />
            </div>
            <BarChart
              title="Orders by status"
              horizontal
              points={data.ordersByStatus.map((s) => ({
                label: humanize(s.status),
                value: s.count,
              }))}
              format={formatNumber}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card
              title="Recent orders"
              className="lg:col-span-2"
              action={
                hasPermission('orders:read') ? (
                  <LinkButton small to="/orders">
                    All orders
                  </LinkButton>
                ) : null
              }
            >
              <div className="divide-y divide-[var(--color-border)]">
                {data.recentOrders.map((o) => (
                  <Link
                    key={o._id}
                    to={`/orders/${o._id}`}
                    className="flex items-center justify-between gap-3 py-2.5 text-sm hover:text-[var(--color-primary)]"
                  >
                    <span className="min-w-0">
                      <span className="font-semibold">{o.orderNumber}</span>
                      <span className="block truncate text-xs text-[var(--color-text-muted)]">
                        {o.customer?.name ?? o.shippingAddress?.name ?? 'Deleted customer'} ·{' '}
                        {formatDateTime(o.createdAt)}
                      </span>
                    </span>
                    <span className="flex items-center gap-3">
                      <OrderBadge status={o.status} />
                      <span className="font-semibold">{formatMoney(o.pricing.grandTotal)}</span>
                    </span>
                  </Link>
                ))}
                {data.recentOrders.length === 0 ? (
                  <p className="py-6 text-center text-sm text-[var(--color-text-muted)]">
                    No orders yet.
                  </p>
                ) : null}
              </div>
            </Card>
            <Card title="Best sellers">
              <div className="space-y-3">
                {data.topProducts.map((p) => (
                  <Link
                    key={p._id}
                    to={`/products/${p._id}`}
                    className="flex items-center gap-3 text-sm hover:text-[var(--color-primary)]"
                  >
                    <Thumb url={p.imageUrl} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{p.title}</span>
                      <span className="text-xs text-[var(--color-text-muted)]">
                        {plural(p.unitsSold, 'unit')} sold
                      </span>
                    </span>
                    <span className="font-semibold">{formatMoney(p.revenue)}</span>
                  </Link>
                ))}
                {data.topProducts.length === 0 ? (
                  <p className="py-6 text-center text-sm text-[var(--color-text-muted)]">
                    No sales in this period.
                  </p>
                ) : null}
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
