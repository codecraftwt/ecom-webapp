import { BarChart3, Table2 } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { Button, Card } from './ui';

interface Point {
  label: string;
  value: number;
}

/** Rounds up to 1, 2, 2.5 or 5 times a power of ten, so the axis has readable numbers. */
function niceMax(value: number): number {
  if (value <= 0) return 1;
  const power = 10 ** Math.floor(Math.log10(value));
  return ([1, 2, 2.5, 5, 10].find((step) => step * power >= value) ?? 10) * power;
}

/** One measure over time (columns) or by group (horizontal bars). */
export function BarChart({
  title,
  points,
  format,
  horizontal,
  action,
  empty = 'Nothing recorded in this period.',
}: {
  title: string;
  points: Point[];
  format: (value: number) => string;
  horizontal?: boolean;
  action?: ReactNode;
  empty?: string;
}) {
  const [asTable, setAsTable] = useState(false);
  const max = niceMax(Math.max(0, ...points.map((p) => p.value)));
  const hasData = points.some((p) => p.value !== 0);
  const labelEvery = Math.ceil(points.length / 8);

  return (
    <Card
      title={title}
      action={
        <div className="flex items-center gap-2">
          {action}
          <Button small icon={asTable ? BarChart3 : Table2} onClick={() => setAsTable(!asTable)}>
            {asTable ? 'Chart' : 'Table'}
          </Button>
        </div>
      }
    >
      {!hasData ? (
        <div className="flex h-44 items-center justify-center text-sm text-[var(--color-text-muted)]">
          {empty}
        </div>
      ) : asTable ? (
        <div className="max-h-64 overflow-y-auto">
          <table className="w-full text-sm">
            <tbody className="divide-y divide-[var(--color-line)]">
              {points.map((p, i) => (
                <tr key={`${p.label}-${i}`}>
                  <td className="py-1.5">{p.label}</td>
                  <td className="py-1.5 text-right tabular-nums">{format(p.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : horizontal ? (
        <div className="space-y-2.5">
          {points.map((p, i) => (
            <div key={`${p.label}-${i}`} title={`${p.label}: ${format(p.value)}`}>
              {/* Track behind the bar shows the full scale. */}
              <div className="mb-1 flex justify-between gap-3 text-xs">
                <span className="truncate">{p.label}</span>
                <span className="font-semibold tabular-nums">{format(p.value)}</span>
              </div>
              <div className="h-2 rounded-full bg-[var(--color-fill-strong)]">
                <div
                  className="h-2 rounded-full bg-[var(--color-primary)]"
                  style={{ width: `${Math.max(0, (p.value / max) * 100)}%`, minWidth: 4 }}
                />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex gap-2">
          <div className="flex h-44 flex-col justify-between pb-6 text-right text-[11px] text-[var(--color-text-muted)] tabular-nums">
            {[max, max / 2, 0].map((tick) => (
              <span key={tick} className="-my-2">
                {format(tick)}
              </span>
            ))}
          </div>
          <div className="relative h-44 min-w-0 flex-1">
            <div className="absolute inset-x-0 top-0 bottom-6 flex flex-col justify-between">
              {[0, 1, 2].map((line) => (
                <div key={line} className={`border-t ${line === 2 ? 'border-[var(--color-border)]' : 'border-dashed border-[var(--color-line)]'}`} />
              ))}
            </div>
            <div className="absolute inset-0 flex">
              {points.map((p, i) => (
                <div
                  key={`${p.label}-${i}`}
                  className="group relative flex min-w-0 flex-1 flex-col px-px"
                >
                  <div className="flex min-h-0 flex-1 items-end justify-center rounded-t-[6px] transition-colors group-hover:bg-[var(--color-fill-strong)]">
                    <div
                      className="w-full max-w-7 rounded-t-[4px] bg-[var(--color-primary)] transition-[filter] group-hover:brightness-110"
                      style={{ height: `${Math.max(0, (p.value / max) * 100)}%` }}
                    />
                  </div>
                  <div className="relative h-6">
                    {i % labelEvery === 0 ? (
                      <span
                        className={`absolute top-1.5 whitespace-nowrap text-[11px] text-[var(--color-text-muted)] ${
                          i === 0 ? 'left-0' : 'left-1/2 -translate-x-1/2'
                        }`}
                      >
                        {p.label}
                      </span>
                    ) : null}
                  </div>
                  <div
                    className={`pointer-events-none absolute top-0 z-[1] hidden whitespace-nowrap rounded-[var(--radius-sm)] border border-[var(--color-line)] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs shadow-[var(--shadow-pop)] group-hover:block ${
                      i < points.length / 2 ? 'left-full' : 'right-full'
                    }`}
                  >
                    <div className="font-semibold">{format(p.value)}</div>
                    <div className="text-[var(--color-text-muted)]">{p.label}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
