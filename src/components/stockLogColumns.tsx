import { Link } from 'react-router-dom';
import { formatDateTime, humanize } from '../lib/format';
import type { InventoryLog } from '../types/platform';
import type { Column } from './ui';

export const stockLogColumns: Array<Column<InventoryLog>> = [
  {
    key: 'date',
    label: 'Date',
    render: (l) => <span className="whitespace-nowrap">{formatDateTime(l.createdAt)}</span>,
  },
  {
    key: 'product',
    label: 'Product',
    render: (l) => (
      <>
        {l.product ? (
          <Link
            to={`/products/${l.product._id}`}
            className="font-medium hover:text-[var(--color-primary)]"
          >
            {l.product.title}
          </Link>
        ) : (
          'Deleted product'
        )}
        <div className="text-xs text-[var(--color-text-muted)]">{l.sku}</div>
      </>
    ),
  },
  {
    key: 'reason',
    label: 'Reason',
    render: (l) => (
      <>
        {humanize(l.reason)}
        {l.note ? <div className="text-xs text-[var(--color-text-muted)]">{l.note}</div> : null}
      </>
    ),
  },
  { key: 'actor', label: 'By', render: (l) => l.actor?.name ?? '—' },
  {
    key: 'delta',
    label: 'Change',
    right: true,
    render: (l) => (
      <span className="font-semibold">{l.delta > 0 ? `+${l.delta}` : l.delta}</span>
    ),
  },
  {
    key: 'after',
    label: 'Stock',
    right: true,
    render: (l) => (
      <span className="whitespace-nowrap">
        {l.previousQty} → {l.newQty}
      </span>
    ),
  },
];
