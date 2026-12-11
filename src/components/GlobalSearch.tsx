import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiGet } from '../lib/api';
import { formatMoney, humanize } from '../lib/format';

interface SearchResults {
  orders: Array<{
    _id: string;
    orderNumber: string;
    status: string;
    pricing: { grandTotal: number };
    shippingAddress: { name: string };
  }>;
  products: Array<{ _id: string; title: string; status: string; variants: Array<{ sku: string }> }>;
  customers: Array<{ _id: string; name: string; email: string; phone?: string }>;
}

export function GlobalSearch() {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState('');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setQ(text.trim()), 250);
    return () => clearTimeout(timer);
  }, [text]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const { data, isPlaceholderData } = useQuery({
    queryKey: ['search', q],
    queryFn: () => apiGet<SearchResults>(`/search?q=${encodeURIComponent(q)}`),
    enabled: q.length >= 2,
    placeholderData: keepPreviousData,
  });

  const groups = [
    {
      title: 'Orders',
      items: (data?.orders ?? []).map((o) => ({
        to: `/orders/${o._id}`,
        label: o.orderNumber,
        detail: `${o.shippingAddress.name} · ${formatMoney(o.pricing.grandTotal)} · ${humanize(o.status)}`,
      })),
    },
    {
      title: 'Products',
      items: (data?.products ?? []).map((p) => ({
        to: `/products/${p._id}`,
        label: p.title,
        detail: `${p.variants[0]?.sku ?? ''} · ${humanize(p.status)}`,
      })),
    },
    {
      title: 'Customers',
      items: (data?.customers ?? []).map((c) => ({
        to: `/customers/${c._id}`,
        label: c.name,
        detail: c.phone ? `${c.email} · ${c.phone}` : c.email,
      })),
    },
  ].filter((g) => g.items.length > 0);

  function go(to: string) {
    setOpen(false);
    setText('');
    inputRef.current?.blur();
    navigate(to);
  }

  return (
    <div
      className="relative w-full max-w-md"
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
    >
      <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[var(--color-text-muted)]" />
      <input
        ref={inputRef}
        type="text"
        value={text}
        aria-label="Search orders, products and customers"
        placeholder="Search orders, products, customers (Ctrl K)"
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setText(e.target.value);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false);
          if (e.key === 'Enter' && text.trim() === q && !isPlaceholderData && groups[0]) {
            go(groups[0].items[0].to);
          }
        }}
        className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-background)] py-2 pr-3 pl-9 text-sm"
      />
      {open && q.length >= 2 && data ? (
        <div className="absolute inset-x-0 z-30 mt-1 max-h-96 overflow-y-auto rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-2 shadow-lg">
          {groups.map((group) => (
            <div key={group.title}>
              <div className="px-2 py-1 text-xs font-semibold text-[var(--color-text-muted)]">
                {group.title}
              </div>
              {group.items.map((item) => (
                <button
                  key={item.to}
                  type="button"
                  onClick={() => go(item.to)}
                  className="block w-full rounded-[var(--radius-sm)] px-2 py-1.5 text-left text-sm hover:bg-[var(--color-background)]"
                >
                  <span className="block truncate font-medium">{item.label}</span>
                  <span className="block truncate text-xs text-[var(--color-text-muted)]">
                    {item.detail}
                  </span>
                </button>
              ))}
            </div>
          ))}
          {groups.length === 0 ? (
            <div className="p-3 text-center text-sm text-[var(--color-text-muted)]">
              Nothing found for “{q}”
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
