import { BarChart3 } from 'lucide-react';

interface RevenuePoint {
  date: string;
  revenue: number;
  orders: number;
}

export function RevenueChart({
  data,
  currencySymbol,
}: {
  data: RevenuePoint[];
  currencySymbol: string;
}) {
  const maxRevenue = Math.max(...data.map((d) => d.revenue), 1);

  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-xs">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
            <BarChart3 className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold">Revenue Trend</h2>
            <p className="text-xs text-[var(--color-text-muted)]">Last 14 days</p>
          </div>
        </div>
      </div>

      {data.length === 0 ? (
        <div className="flex h-44 items-center justify-center rounded-[var(--radius-sm)] border border-dashed border-[var(--color-border)] text-xs text-[var(--color-text-muted)]">
          No revenue recorded in the last 14 days.
        </div>
      ) : (
        <div className="flex h-44 items-end gap-2 pt-4">
          {data.map((point) => {
            const pct = Math.max(8, Math.round((point.revenue / maxRevenue) * 100));
            return (
              <div
                key={point.date}
                className="group relative flex flex-1 flex-col items-center gap-1.5"
              >
                <div className="pointer-events-none absolute -top-8 z-10 hidden whitespace-nowrap rounded bg-[var(--color-secondary)] px-2 py-0.5 text-[10px] font-medium text-white shadow group-hover:block">
                  {currencySymbol}
                  {point.revenue.toFixed(0)} · {point.orders} ord
                </div>
                <div className="flex h-32 w-full items-end">
                  <div
                    style={{ height: `${pct}%` }}
                    className="w-full rounded-t-[var(--radius-sm)] bg-[var(--color-primary)]/85 transition-all duration-200 group-hover:bg-[var(--color-primary)]"
                  />
                </div>
                <span className="text-[10px] text-[var(--color-text-muted)]">
                  {point.date.slice(5)}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
