import {
  Banknote,
  BadgePercent,
  Boxes,
  ChevronRight,
  CircleAlert,
  CreditCard,
  Headset,
  type LucideIcon,
  Package,
  PackageX,
  Plus,
  ReceiptText,
  ShoppingCart,
  Sparkles,
  Star,
  TrendingUp,
  Truck,
  UserPlus,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart } from '../components/BarChart';
import { OrderBadge, Thumb } from '../components/StatusBadges';
import {
  Card,
  DateRange,
  LinkButton,
  LoadState,
  StatCard,
  type Tone,
  type Trend,
} from '../components/ui';
import { useResource } from '../hooks/useData';
import { useListParams } from '../hooks/useListParams';
import { errorMessage } from '../lib/api';
import { addDays, storeToday } from '../lib/dates';
import { formatDateTime, formatMoney, formatNumber, humanize, plural } from '../lib/format';
import { useAuthStore } from '../stores/authStore';
import { useThemeStore } from '../stores/themeStore';
import type { Dashboard } from '../types/platform';

const ATTENTION: Array<{
  key: keyof Dashboard['attention'];
  label: string;
  to: string;
  permission: string;
  icon: LucideIcon;
  tone: Tone;
}> = [
  {
    key: 'toConfirm',
    label: 'Orders to confirm',
    to: '/orders?status=pending',
    permission: 'orders:read',
    icon: ShoppingCart,
    tone: 'warning',
  },
  {
    key: 'toShip',
    label: 'Orders to ship',
    to: '/orders?status=confirmed,processing',
    permission: 'orders:read',
    icon: Truck,
    tone: 'primary',
  },
  {
    key: 'paymentsDue',
    label: 'Payments due',
    to: '/payments?paymentStatus=pending',
    permission: 'orders:read',
    icon: CreditCard,
    tone: 'accent',
  },
  {
    key: 'outOfStock',
    label: 'Out of stock',
    to: '/inventory?status=active&stock=out',
    permission: 'products:read',
    icon: PackageX,
    tone: 'error',
  },
  {
    key: 'lowStock',
    label: 'Running low',
    to: '/inventory?status=active&stock=low',
    permission: 'products:read',
    icon: Boxes,
    tone: 'warning',
  },
  {
    key: 'pendingReviews',
    label: 'Reviews to approve',
    to: '/reviews?status=pending',
    permission: 'reviews:read',
    icon: Star,
    tone: 'accent',
  },
  {
    key: 'openTickets',
    label: 'Support requests to answer',
    to: '/support?status=open,in_progress',
    permission: 'support:read',
    icon: Headset,
    tone: 'warning',
  },
  {
    key: 'expiringCoupons',
    label: 'Coupons ending soon',
    to: '/coupons?state=live',
    permission: 'coupons:read',
    icon: BadgePercent,
    tone: 'primary',
  },
];

const TONE_VAR: Record<Tone, string> = {
  primary: 'var(--color-primary)',
  success: 'var(--color-success)',
  warning: 'var(--color-warning)',
  error: 'var(--color-error)',
  accent: 'var(--color-accent)',
  neutral: 'var(--color-text-muted)',
};

function trend(current: number, previous: number): Trend | undefined {
  if (previous === 0) return current === 0 ? { text: '0%', direction: 'flat' } : undefined;
  const percent = Math.round(((current - previous) / previous) * 100);
  if (percent === 0) return { text: '0%', direction: 'flat' };
  return { text: `${Math.abs(percent)}%`, direction: percent > 0 ? 'up' : 'down' };
}

function shortDay(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
}

function greeting(now: Date): string {
  const hour = now.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function DashboardPage() {
  const { user, hasPermission } = useAuthStore();
  const store = useThemeStore((s) => s.store);
  const canSeeNumbers = hasPermission('analytics:read');
  const params = useListParams();
  // Read once, so the greeting doesn't change on every render.
  const [now] = useState(() => new Date());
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
  const firstName = user?.name.trim().split(/\s+/)[0];
  const todayLabel = now.toLocaleDateString(store?.locale || undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: store?.timezone,
  });

  return (
    <div className="space-y-4">
      <section
        style={{ background: 'var(--gradient-brand)' }}
        className="relative overflow-hidden rounded-[min(var(--radius-lg),12px)] px-5 py-4 text-white shadow-[var(--shadow-primary)]"
      >
        <div
          aria-hidden
          className="pointer-events-none absolute -top-24 -right-16 h-72 w-72 rounded-full bg-white/10 blur-2xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-28 left-1/3 h-56 w-56 rounded-full bg-white/10 blur-2xl"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-medium ring-1 ring-white/20">
              <Sparkles className="h-3 w-3" /> {todayLabel}
            </div>
            <h1 className="mt-1.5 text-xl leading-tight font-bold tracking-tight">
              {greeting(now)}
              {firstName ? `, ${firstName}` : ''}
            </h1>
            <p className="mt-0.5 text-xs text-white/80">
              {data && attention.length > 0
                ? `${plural(attention.length, 'thing needs', 'things need')} your attention today.`
                : `Here's how ${store?.name || 'your store'} is doing.`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[var(--color-text)]">
            {canSeeNumbers ? (
              <DateRange from={from} to={to} onChange={params.set} allowAll={false} />
            ) : null}
            {hasPermission('orders:write') ? (
              <Link
                to="/orders/new"
                className="inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-sm)] bg-white px-3 text-sm font-semibold text-[var(--color-primary)] shadow-[var(--shadow-xs)] transition hover:bg-white/90"
              >
                <Plus className="h-3.5 w-3.5" /> New order
              </Link>
            ) : null}
            {hasPermission('products:write') ? (
              <Link
                to="/products/new"
                className="inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-sm)] bg-white/15 px-3 text-sm font-semibold text-white ring-1 ring-white/25 transition hover:bg-white/25"
              >
                <Package className="h-3.5 w-3.5" /> New product
              </Link>
            ) : null}
          </div>
        </div>
      </section>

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
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <StatCard
              label="Revenue"
              icon={Banknote}
              tone="success"
              value={formatMoney(data.current.revenue)}
              trend={trend(data.current.revenue, data.previous.revenue)}
              to={`/reports?type=sales&${period}`}
            />
            <StatCard
              label="Orders"
              icon={ShoppingCart}
              value={formatNumber(data.current.orders)}
              trend={trend(data.current.orders, data.previous.orders)}
              to={hasPermission('orders:read') ? `/orders?${period}` : undefined}
            />
            <StatCard
              label="Average order"
              icon={ReceiptText}
              tone="accent"
              value={formatMoney(data.current.averageOrderValue)}
              trend={trend(data.current.averageOrderValue, data.previous.averageOrderValue)}
            />
            <StatCard
              label="Units sold"
              icon={TrendingUp}
              tone="warning"
              value={formatNumber(data.current.units)}
              trend={trend(data.current.units, data.previous.units)}
              to={`/reports?type=products&${period}`}
            />
            <StatCard
              label="New customers"
              icon={UserPlus}
              tone="primary"
              value={formatNumber(data.current.newCustomers)}
              trend={trend(data.current.newCustomers, data.previous.newCustomers)}
              to={hasPermission('customers:read') ? `/customers?${period}` : undefined}
            />
          </div>

          {attention.length > 0 ? (
            <Card
              title={
                <span className="inline-flex items-center gap-2">
                  <CircleAlert className="h-3.5 w-3.5 text-[var(--color-warning)]" /> Needs attention
                </span>
              }
            >
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {attention.map(({ key, label, to: link, icon: Icon, tone }) => (
                  <Link
                    key={key}
                    to={link}
                    className="group flex items-center gap-2.5 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-fill)] px-2.5 py-2 transition-all hover:border-[color-mix(in_oklab,var(--color-primary)_35%,var(--color-line))] hover:bg-[var(--color-surface)] hover:shadow-[var(--shadow-card)]"
                  >
                    <span
                      style={{
                        color: TONE_VAR[tone],
                        backgroundColor: `color-mix(in oklab, ${TONE_VAR[tone]} 14%, transparent)`,
                      }}
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)]"
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-base leading-tight font-bold tabular-nums">
                        {formatNumber(data.attention[key])}
                      </span>
                      <span className="block truncate text-xs text-[var(--color-text-muted)]">
                        {label}
                      </span>
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 text-[var(--color-text-muted)] transition-transform group-hover:translate-x-0.5" />
                  </Link>
                ))}
              </div>
            </Card>
          ) : null}

          <div className="grid gap-3 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <BarChart
                title={metric === 'revenue' ? 'Revenue per day' : 'Orders per day'}
                points={data.revenueByDay.map((d) => ({ label: shortDay(d.date), value: d[metric] }))}
                format={metric === 'revenue' ? formatMoney : formatNumber}
                action={
                  <div className="inline-flex rounded-[var(--radius-sm)] bg-[var(--color-fill)] p-0.5 ring-1 ring-[var(--color-line)]">
                    {(['revenue', 'orders'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        aria-pressed={metric === m}
                        onClick={() => setMetric(m)}
                        className={`rounded-[6px] px-2.5 py-1 text-xs font-medium capitalize transition-colors ${
                          metric === m
                            ? 'bg-[var(--color-surface)] text-[var(--color-text)] shadow-[var(--shadow-xs)]'
                            : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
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

          <div className="grid gap-3 lg:grid-cols-3">
            <Card
              title="Recent orders"
              className="lg:col-span-2"
              action={
                hasPermission('orders:read') ? (
                  <LinkButton small to="/orders">
                    View all
                  </LinkButton>
                ) : null
              }
            >
              <div className="-mx-2 space-y-0.5">
                {data.recentOrders.map((o) => (
                  <Link
                    key={o._id}
                    to={`/orders/${o._id}`}
                    className="flex items-center justify-between gap-3 rounded-[var(--radius-md)] px-2 py-1.5 text-sm transition-colors hover:bg-[var(--color-fill)]"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--color-fill-strong)] text-[11px] font-bold text-[var(--color-primary)]">
                        {(o.customer?.name ?? o.shippingAddress?.name ?? '?').charAt(0).toUpperCase()}
                      </span>
                      <span className="min-w-0">
                        <span className="block font-semibold">{o.orderNumber}</span>
                        <span className="block truncate text-xs text-[var(--color-text-muted)]">
                          {o.customer?.name ?? o.shippingAddress?.name ?? 'Deleted customer'} ·{' '}
                          {formatDateTime(o.createdAt)}
                        </span>
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-3">
                      <OrderBadge status={o.status} />
                      <span className="w-24 text-right font-semibold tabular-nums">
                        {formatMoney(o.pricing.grandTotal)}
                      </span>
                    </span>
                  </Link>
                ))}
                {data.recentOrders.length === 0 ? (
                  <p className="py-8 text-center text-sm text-[var(--color-text-muted)]">
                    No orders yet.
                  </p>
                ) : null}
              </div>
            </Card>
            <Card title="Best sellers">
              <div className="space-y-1">
                {data.topProducts.map((p, i) => (
                  <Link
                    key={p._id}
                    to={`/products/${p._id}`}
                    className="-mx-2 flex items-center gap-3 rounded-[var(--radius-md)] px-2 py-1.5 text-sm transition-colors hover:bg-[var(--color-fill)]"
                  >
                    <span className="w-4 text-center text-xs font-bold text-[var(--color-text-muted)]">
                      {i + 1}
                    </span>
                    <Thumb url={p.imageUrl} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{p.title}</span>
                      <span className="text-xs text-[var(--color-text-muted)]">
                        {plural(p.unitsSold, 'unit')} sold
                      </span>
                    </span>
                    <span className="font-semibold tabular-nums">{formatMoney(p.revenue)}</span>
                  </Link>
                ))}
                {data.topProducts.length === 0 ? (
                  <p className="py-8 text-center text-sm text-[var(--color-text-muted)]">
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
