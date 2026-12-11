import { useQuery } from '@tanstack/react-query';
import { BarChart } from '../components/BarChart';
import {
  Card,
  DateRange,
  ExportButton,
  LoadState,
  PageHeader,
  Select,
  Tabs,
} from '../components/ui';
import { useListParams } from '../hooks/useListParams';
import { apiGet, errorMessage } from '../lib/api';
import { addDays, storeToday } from '../lib/dates';
import { formatDate, formatMoney, formatNumber, humanize } from '../lib/format';
import type { Report, ReportColumn } from '../types/platform';

/** `chart` names the label and value columns drawn above the table. */
const REPORTS = [
  { value: 'sales', label: 'Sales', chart: ['period', 'net'] },
  { value: 'products', label: 'Products', chart: ['title', 'revenue'] },
  { value: 'categories', label: 'Categories', chart: ['category', 'revenue'] },
  { value: 'customers', label: 'Customers', chart: ['name', 'spent'] },
  { value: 'coupons', label: 'Coupons', chart: ['code', 'discount'] },
  { value: 'payments', label: 'Payments', chart: null },
  { value: 'locations', label: 'Locations', chart: ['city', 'revenue'] },
  { value: 'inventory', label: 'Stock', chart: null },
];
const TOP_ROWS = 8;

function formatCell(column: ReportColumn, value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') return '—';
  switch (column.type) {
    case 'money':
      return formatMoney(Number(value));
    case 'number':
      return formatNumber(Number(value));
    case 'percent':
      return `${Number(value).toFixed(1)}%`;
    case 'date':
      return formatDate(String(value));
    default:
      return column.key === 'status' ? humanize(String(value)) : String(value);
  }
}

export function ReportsPage() {
  const today = storeToday();
  const params = useListParams({ from: addDays(today, -29), to: today });
  const report = REPORTS.find((r) => r.value === params.get('type')) ?? REPORTS[0];
  const query = new URLSearchParams({
    from: params.get('from'),
    to: params.get('to'),
    groupBy: params.get('groupBy') || 'day',
  }).toString();

  const { data, error, refetch } = useQuery({
    queryKey: ['reports', report.value, query],
    queryFn: () => apiGet<Report>(`/analytics/reports/${report.value}?${query}`),
  });

  const [labelKey, valueKey] = report.chart ?? [];
  const valueColumn = data?.columns.find((c) => c.key === valueKey);
  const isText = (c: ReportColumn) => c.type === 'text' || c.type === 'date';

  return (
    <div className="space-y-4">
      <PageHeader title="Reports" description="Cancelled orders are left out of sales figures.">
        <DateRange
          from={params.get('from')}
          to={params.get('to')}
          onChange={params.set}
          allowAll={false}
        />
        {report.value === 'sales' ? (
          <Select
            aria-label="Group by"
            value={params.get('groupBy') || 'day'}
            onChange={(e) => params.set({ groupBy: e.target.value })}
            className="w-auto!"
            options={[
              { value: 'day', label: 'By day' },
              { value: 'week', label: 'By week' },
              { value: 'month', label: 'By month' },
            ]}
          />
        ) : null}
        <ExportButton
          path={`/analytics/reports/${report.value}`}
          query={`${query}&format=csv`}
          filename={`${report.value}-report`}
        />
      </PageHeader>

      <Tabs value={report.value} onChange={(type) => params.set({ type })} options={REPORTS} />

      {!data ? (
        <LoadState error={error ? errorMessage(error) : null} onRetry={() => void refetch()} />
      ) : (
        <>
          {labelKey && valueColumn && data.rows.length > 0 ? (
            <BarChart
              title={
                report.value === 'sales'
                  ? valueColumn.label
                  : `${valueColumn.label}, top ${Math.min(TOP_ROWS, data.rows.length)}`
              }
              horizontal={report.value !== 'sales'}
              points={[...data.rows]
                .sort((a, b) =>
                  report.value === 'sales' ? 0 : Number(b[valueColumn.key]) - Number(a[valueColumn.key]),
                )
                .slice(0, report.value === 'sales' ? undefined : TOP_ROWS)
                .map((row) => ({
                  label: String(row[labelKey] ?? '—'),
                  value: Number(row[valueColumn.key]) || 0,
                }))}
              format={formatMoney}
            />
          ) : null}
          <Card className="overflow-x-auto p-0!">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--color-line)] bg-[var(--color-fill)] text-[11px] tracking-wider text-[var(--color-text-muted)] uppercase">
                <tr>
                  {data.columns.map((c) => (
                    <th
                      key={c.key}
                      className={`whitespace-nowrap px-4 py-3 font-semibold ${isText(c) ? '' : 'text-right'}`}
                    >
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-line)]">
                {data.rows.map((row, i) => (
                  <tr key={i} className="transition-colors hover:bg-[var(--color-fill)]">
                    {data.columns.map((c) => (
                      <td
                        key={c.key}
                        className={`px-4 py-3 ${isText(c) ? '' : 'text-right tabular-nums'}`}
                      >
                        {formatCell(c, row[c.key])}
                      </td>
                    ))}
                  </tr>
                ))}
                {data.rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={data.columns.length}
                      className="px-4 py-12 text-center text-[var(--color-text-muted)]"
                    >
                      Nothing recorded in this period.
                    </td>
                  </tr>
                ) : null}
              </tbody>
              {data.rows.length > 0 && data.columns.some((c) => c.total) ? (
                <tfoot className="border-t border-[var(--color-border)] bg-[var(--color-fill)] font-semibold">
                  <tr>
                    {data.columns.map((c, i) => (
                      <td
                        key={c.key}
                        className={`px-4 py-3 ${isText(c) ? '' : 'text-right tabular-nums'}`}
                      >
                        {c.total ? formatCell(c, data.totals[c.key]) : i === 0 ? 'Total' : ''}
                      </td>
                    ))}
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </Card>
        </>
      )}
    </div>
  );
}
