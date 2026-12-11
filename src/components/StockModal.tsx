import { useState } from 'react';
import { reportBulk, useAction } from '../hooks/useData';
import { apiSend } from '../lib/api';
import type { BulkResult, InventoryReason } from '../types/platform';
import { Field, Input, Modal, Select } from './ui';

export interface StockTarget {
  productId: string;
  sku: string;
  stockQty?: number;
}

const REASONS: Array<{ value: InventoryReason; label: string }> = [
  { value: 'restock', label: 'New stock arrived' },
  { value: 'returned', label: 'Returned by a customer' },
  { value: 'damaged', label: 'Damaged or lost' },
  { value: 'sale', label: 'Sold outside the app' },
  { value: 'adjustment', label: 'Count correction' },
];

/** Changes the stock or the low-stock alert of one or many variants. */
export function StockModal({
  items,
  onClose,
  onDone,
}: {
  items: StockTarget[];
  onClose: () => void;
  onDone?: () => void;
}) {
  const [mode, setMode] = useState('add');
  const [quantity, setQuantity] = useState('');
  const [reason, setReason] = useState<string>('restock');
  const [note, setNote] = useState('');

  const save = useAction({
    run: () =>
      apiSend<BulkResult>('POST', '/inventory/bulk-adjust', {
        items: items.map(({ productId, sku }) => ({ productId, sku })),
        mode: mode === 'remove' ? 'add' : mode,
        quantity: mode === 'remove' ? -Number(quantity) : Number(quantity),
        reason: mode === 'threshold' ? undefined : reason,
        note: note.trim() || undefined,
      }),
    success: (result) => reportBulk(result, 'variant'),
    refresh: ['inventory', 'products', 'dashboard', 'notifications'],
    onDone: () => {
      onDone?.();
      onClose();
    },
  });

  return (
    <Modal
      title={items.length === 1 ? `Stock of ${items[0].sku}` : `Stock of ${items.length} variants`}
      onClose={onClose}
      onSubmit={() => save.mutate()}
      submitting={save.isPending}
    >
      {items.length === 1 && items[0].stockQty !== undefined ? (
        <p className="text-sm">
          In stock now: <strong>{items[0].stockQty}</strong>
        </p>
      ) : null}
      <Field label="Change">
        <Select
          value={mode}
          onChange={(e) => {
            setMode(e.target.value);
            setReason(
              { add: 'restock', remove: 'damaged' }[e.target.value as string] ?? 'adjustment',
            );
          }}
          options={[
            { value: 'add', label: 'Add units' },
            { value: 'remove', label: 'Remove units' },
            { value: 'set', label: 'Set the counted quantity' },
            { value: 'threshold', label: 'Set the low-stock alert level' },
          ]}
        />
      </Field>
      <Field
        label={mode === 'threshold' ? 'Alert when stock is at or below' : 'Units'}
        hint={items.length > 1 ? 'Applies to each chosen variant.' : undefined}
      >
        <Input
          type="number"
          required
          min={mode === 'add' || mode === 'remove' ? 1 : 0}
          step={1}
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
        />
      </Field>
      {mode !== 'threshold' ? (
        <>
          <Field label="Reason">
            <Select value={reason} onChange={(e) => setReason(e.target.value)} options={REASONS} />
          </Field>
          <Field label="Note (optional)">
            <Input maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
        </>
      ) : null}
    </Modal>
  );
}
