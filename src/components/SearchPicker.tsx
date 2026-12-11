import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useDeferredValue, useState } from 'react';
import { apiGet } from '../lib/api';
import type { Paginated } from '../types/platform';
import { Input } from './ui';

/** Finds one record by typing part of its name. Works for any list that accepts `q`. */
export function SearchPicker<T extends { _id: string }>({
  path,
  placeholder,
  label,
  detail,
  onPick,
}: {
  path: string;
  placeholder: string;
  label: (item: T) => string;
  detail?: (item: T) => string;
  onPick: (item: T) => void;
}) {
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const q = useDeferredValue(text.trim());
  const { data, isLoading } = useQuery({
    queryKey: ['picker', path, q],
    enabled: open,
    placeholderData: keepPreviousData,
    queryFn: () =>
      apiGet<Paginated<T>>(
        `${path}${path.includes('?') ? '&' : '?'}${new URLSearchParams({ limit: '8', q })}`,
      ),
  });

  return (
    <div className="relative" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <Input
        value={text}
        placeholder={placeholder}
        aria-label={placeholder}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setText(e.target.value);
          setOpen(true);
        }}
      />
      {open ? (
        <div className="animate-pop-in absolute inset-x-0 z-10 mt-1.5 max-h-64 overflow-y-auto rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-surface)] p-1 shadow-[var(--shadow-pop)]">
          {data?.items.map((item) => (
            <button
              key={item._id}
              type="button"
              onClick={() => {
                onPick(item);
                setText('');
                setOpen(false);
              }}
              className="block w-full rounded-[var(--radius-sm)] px-3 py-2 text-left text-sm hover:bg-[var(--color-fill)]"
            >
              {label(item)}
              {detail ? (
                <span className="block text-xs text-[var(--color-text-muted)]">{detail(item)}</span>
              ) : null}
            </button>
          ))}
          {!data?.items.length ? (
            <div className="px-3 py-2 text-sm text-[var(--color-text-muted)]">
              {isLoading ? 'Searching...' : 'Nothing found'}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
