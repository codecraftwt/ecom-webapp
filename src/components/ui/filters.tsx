import { Download, Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ListParams } from '../../hooks/useListParams';
import { downloadFile, errorMessage } from '../../lib/api';
import { DATE_PRESETS } from '../../lib/dates';
import { toast } from '../../stores/feedbackStore';
import { Button, type Option } from './controls';

const FILTER_CONTROL =
  'h-8 rounded-[var(--radius-sm)] border border-[var(--color-line)] bg-[var(--color-surface)] px-2.5 text-sm shadow-[var(--shadow-xs)] transition-colors hover:border-[var(--color-border)]';

export type Filter =
  | { type: 'select'; key: string; label: string; options: Option[] }
  | { type: 'toggle'; key: string; label: string }
  | { type: 'range'; minKey: string; maxKey: string; label: string }
  /** Set by a link from another page; shown only while it applies. */
  | { type: 'chip'; key: string; label: string }
  | { type: 'dates' };

/** Waits for a pause in typing before it searches. */
function DebouncedInput({
  value,
  onChange,
  ...rest
}: {
  value: string;
  onChange: (value: string) => void;
  type?: string;
  min?: number;
  placeholder: string;
  className: string;
}) {
  const [draft, setDraft] = useState(value);
  const [committed, setCommitted] = useState(value);
  if (value !== committed) {
    // Changed from outside, for example by "Clear filters".
    setCommitted(value);
    setDraft(value);
  }

  const latest = useRef(onChange);
  useEffect(() => {
    latest.current = onChange;
  });
  useEffect(() => {
    if (draft === committed) return undefined;
    const timer = setTimeout(() => {
      setCommitted(draft.trim());
      latest.current(draft.trim());
    }, 350);
    return () => clearTimeout(timer);
  }, [draft, committed]);

  return (
    <input
      type="text"
      aria-label={rest.placeholder}
      {...rest}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
    />
  );
}

export function DateRange({
  from,
  to,
  onChange,
  allowAll = true,
}: {
  from: string;
  to: string;
  onChange: (range: { from: string; to: string }) => void;
  allowAll?: boolean;
}) {
  const [custom, setCustom] = useState(false);
  const preset = DATE_PRESETS.find((p) => {
    const range = p.range();
    return range.from === from && range.to === to;
  });
  const isCustom = custom || (!preset && Boolean(from || to));

  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        aria-label="Date range"
        value={isCustom ? 'custom' : (preset?.id ?? '')}
        onChange={(e) => {
          setCustom(e.target.value === 'custom');
          if (e.target.value === 'custom') return;
          const next = DATE_PRESETS.find((p) => p.id === e.target.value);
          onChange(next ? next.range() : { from: '', to: '' });
        }}
        className={FILTER_CONTROL}
      >
        {allowAll ? <option value="">Any date</option> : null}
        {DATE_PRESETS.map((p) => (
          <option key={p.id} value={p.id}>
            {p.label}
          </option>
        ))}
        <option value="custom">Custom dates</option>
      </select>
      {isCustom ? (
        <>
          <input
            type="date"
            aria-label="From date"
            value={from}
            max={to || undefined}
            onChange={(e) => (e.target.value || allowAll) && onChange({ from: e.target.value, to })}
            className={FILTER_CONTROL}
          />
          <input
            type="date"
            aria-label="To date"
            value={to}
            min={from || undefined}
            onChange={(e) => (e.target.value || allowAll) && onChange({ from, to: e.target.value })}
            className={FILTER_CONTROL}
          />
        </>
      ) : null}
    </div>
  );
}

export function FilterBar({
  params,
  search,
  filters,
}: {
  params: ListParams;
  /** Placeholder of the search box. */
  search?: string;
  filters: Filter[];
}) {
  const active = [...new URLSearchParams(params.filterQuery).keys()].some((key) => key !== 'sort');

  return (
    <div className="flex flex-wrap items-center gap-2">
      {search ? (
        <div className="relative min-w-72 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 h-3.5 w-3.5 text-[var(--color-text-muted)]" />
          <DebouncedInput
            value={params.get('q')}
            onChange={(q) => params.set({ q })}
            placeholder={search}
            className={`${FILTER_CONTROL} w-full pl-8`}
          />
        </div>
      ) : null}
      {filters.map((f) => {
        if (f.type === 'dates') {
          return (
            <DateRange
              key="dates"
              from={params.get('from')}
              to={params.get('to')}
              onChange={params.set}
            />
          );
        }
        if (f.type === 'chip') {
          return params.get(f.key) ? (
            <Button key={f.key} icon={X} onClick={() => params.set({ [f.key]: '' })}>
              {f.label}
            </Button>
          ) : null;
        }
        if (f.type === 'range') {
          return (
            <div key={f.minKey} className="flex items-center gap-1">
              {[f.minKey, f.maxKey].map((key, i) => (
                <DebouncedInput
                  key={key}
                  type="number"
                  min={0}
                  value={params.get(key)}
                  onChange={(value) => params.set({ [key]: value })}
                  placeholder={`${i === 0 ? 'Min' : 'Max'} ${f.label}`}
                  className={`${FILTER_CONTROL} w-28`}
                />
              ))}
            </div>
          );
        }
        if (f.type === 'toggle') {
          return (
            <label key={f.key} className={`${FILTER_CONTROL} flex cursor-pointer items-center gap-2`}>
              <input
                type="checkbox"
                checked={params.get(f.key) === 'true'}
                onChange={(e) => params.set({ [f.key]: e.target.checked ? 'true' : '' })}
              />
              {f.label}
            </label>
          );
        }
        return (
          <select
            key={f.key}
            aria-label={f.label}
            value={params.get(f.key)}
            onChange={(e) => params.set({ [f.key]: e.target.value })}
            className={`${FILTER_CONTROL} max-w-52`}
          >
            <option value="">{f.label}</option>
            {f.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        );
      })}
      {active ? (
        <Button icon={X} onClick={params.clear}>
          Clear filters
        </Button>
      ) : null}
    </div>
  );
}

export function ExportButton({
  path,
  query,
  filename,
}: {
  path: string;
  query: string;
  filename: string;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <Button
      icon={Download}
      loading={busy}
      title="Downloads everything that matches the current filters"
      onClick={async () => {
        setBusy(true);
        try {
          await downloadFile(`${path}?${query}`, `${filename}.csv`);
        } catch (err) {
          toast.error(errorMessage(err));
        } finally {
          setBusy(false);
        }
      }}
    >
      Export CSV
    </Button>
  );
}
