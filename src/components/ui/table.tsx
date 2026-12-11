import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { type ReactNode, useEffect } from 'react';
import type { ListParams } from '../../hooks/useListParams';
import { errorMessage } from '../../lib/api';
import { formatNumber } from '../../lib/format';
import type { Pagination as PaginationMeta } from '../../types/platform';
import { Button, IconButton } from './controls';
import { CARD, LoadState } from './layout';

export interface Column<T> {
  key: string;
  label: string;
  /** Name of the API sort field. Without it the column can't be sorted. */
  sort?: string;
  right?: boolean;
  render: (row: T) => ReactNode;
}

export function DataTable<T>({
  columns,
  rows,
  rowId,
  loading,
  error,
  onRetry,
  empty,
  params,
  selection,
  pagination,
}: {
  columns: Array<Column<T> | false>;
  rows: T[] | undefined;
  rowId: (row: T) => string;
  loading?: boolean;
  error?: unknown;
  onRetry?: () => void;
  empty: string;
  params?: ListParams;
  selection?: { ids: string[]; set: (ids: string[]) => void };
  pagination?: PaginationMeta;
}) {
  const visible = columns.filter((c): c is Column<T> => Boolean(c));
  const pageIds = rows?.map(rowId) ?? [];
  const allSelected = pageIds.length > 0 && pageIds.every((id) => selection?.ids.includes(id));

  return (
    <div className={`${CARD} overflow-hidden`}>
      {!rows ? (
        <LoadState error={error ? errorMessage(error) : null} onRetry={onRetry} />
      ) : (
        <div className={`overflow-x-auto ${loading ? 'opacity-60' : ''}`}>
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--color-line)] bg-[var(--color-fill)] text-[10.5px] tracking-wider text-[var(--color-text-muted)] uppercase">
              <tr>
                {selection ? (
                  <th className="w-9 px-3 py-2">
                    <input
                      type="checkbox"
                      aria-label="Select all rows on this page"
                      checked={allSelected}
                      onChange={() => selection.set(allSelected ? [] : pageIds)}
                    />
                  </th>
                ) : null}
                {visible.map((c) => {
                  const active = c.sort && params?.sort.replace('-', '') === c.sort;
                  return (
                    <th
                      key={c.key}
                      aria-sort={
                        active
                          ? params?.sort.startsWith('-')
                            ? 'descending'
                            : 'ascending'
                          : undefined
                      }
                      className={`whitespace-nowrap px-3 py-2 font-semibold ${c.right ? 'text-right' : ''}`}
                    >
                      {c.sort && params ? (
                        <button
                          type="button"
                          onClick={() => params.toggleSort(c.sort!)}
                          className={`inline-flex items-center gap-1 tracking-wider uppercase hover:text-[var(--color-text)] ${
                            active ? 'text-[var(--color-text)]' : ''
                          }`}
                        >
                          {c.label}
                          {active ? (
                            params.sort.startsWith('-') ? (
                              <ArrowDown className="h-3 w-3" />
                            ) : (
                              <ArrowUp className="h-3 w-3" />
                            )
                          ) : null}
                        </button>
                      ) : (
                        c.label
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-line)]">
              {rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={visible.length + (selection ? 1 : 0)}
                    className="px-3 py-12 text-center text-[var(--color-text-muted)]"
                  >
                    {empty}
                  </td>
                </tr>
              ) : (
                rows.map((row) => {
                  const id = rowId(row);
                  const selected = selection?.ids.includes(id);
                  return (
                    <tr
                      key={id}
                      className={
                        selected
                          ? 'bg-[color-mix(in_oklab,var(--color-primary)_7%,transparent)]'
                          : 'transition-colors hover:bg-[var(--color-fill)]'
                      }
                    >
                      {selection ? (
                        <td className="px-3 py-1.5">
                          <input
                            type="checkbox"
                            aria-label="Select row"
                            checked={selected}
                            onChange={() =>
                              selection.set(
                                selected
                                  ? selection.ids.filter((i) => i !== id)
                                  : [...selection.ids, id],
                              )
                            }
                          />
                        </td>
                      ) : null}
                      {visible.map((c) => (
                        <td key={c.key} className={`px-3 py-1.5 align-middle ${c.right ? 'text-right tabular-nums' : ''}`}>
                          {c.render(row)}
                        </td>
                      ))}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}
      {rows && params && pagination ? <Pagination meta={pagination} params={params} /> : null}
    </div>
  );
}

function Pagination({ meta, params }: { meta: PaginationMeta; params: ListParams }) {
  const { page, limit, total, totalPages } = meta;
  const { setPage } = params;

  // Deleting the last rows of the last page leaves it empty.
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  });

  if (total === 0) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-line)] bg-[var(--color-fill)] px-3 py-1.5 text-xs text-[var(--color-text-muted)]">
      <div className="flex items-center gap-3">
        <span>
          {formatNumber((page - 1) * limit + 1)}–{formatNumber(Math.min(page * limit, total))} of{' '}
          {formatNumber(total)}
        </span>
        <select
          aria-label="Rows per page"
          value={limit}
          onChange={(e) => params.set({ limit: e.target.value })}
          className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] px-1 py-0.5"
        >
          {[...new Set([20, 50, 100, limit])]
            .sort((a, b) => a - b)
            .map((n) => (
              <option key={n} value={n}>
                {n} per page
              </option>
            ))}
        </select>
      </div>
      <div className="flex items-center gap-2">
        <IconButton
          icon={ChevronLeft}
          label="Previous page"
          disabled={page <= 1}
          onClick={() => setPage(page - 1)}
        />
        <span>
          Page {page} of {totalPages}
        </span>
        <IconButton
          icon={ChevronRight}
          label="Next page"
          disabled={page >= totalPages}
          onClick={() => setPage(page + 1)}
        />
      </div>
    </div>
  );
}

export function BulkBar({
  count,
  onClear,
  children,
}: {
  count: number;
  onClear: () => void;
  children: ReactNode;
}) {
  if (count === 0) return null;
  return (
    <div className="animate-rise sticky top-3 z-[5] flex flex-wrap items-center gap-2 rounded-[var(--radius-md)] border border-[color-mix(in_oklab,var(--color-primary)_35%,var(--color-line))] bg-[var(--color-surface)]/95 px-3 py-2 shadow-[var(--shadow-pop)] backdrop-blur">
      <span className="mr-1 inline-flex items-center gap-2 text-sm font-semibold">
        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--color-primary)] px-1.5 text-xs text-[var(--color-primary-foreground)]">
          {count}
        </span>
        selected
      </span>
      {children}
      <Button small icon={X} onClick={onClear} className="ml-auto">
        Clear
      </Button>
    </div>
  );
}
