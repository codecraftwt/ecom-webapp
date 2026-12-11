import { Plus, Trash2, Wand2 } from 'lucide-react';
import { useState } from 'react';
import { combineOptions, newVariantRow, type VariantRow } from '../lib/variants';
import { ImageField } from './ImageField';
import type { StockTarget } from './StockModal';
import { Button, Checkbox, Field, IconButton, Input, Modal } from './ui';

export function VariantEditor({
  rows,
  onChange,
  productId,
  productTitle,
  onAdjustStock,
}: {
  rows: VariantRow[];
  onChange: (rows: VariantRow[]) => void;
  productId?: string;
  productTitle: string;
  onAdjustStock: (target: StockTarget) => void;
}) {
  const [generating, setGenerating] = useState(false);
  const single = rows.length === 1;

  return (
    <div className="space-y-4">
      {rows.map((row) => {
        const set = (change: Partial<VariantRow>) =>
          onChange(rows.map((r) => (r.key === row.key ? { ...r, ...change } : r)));
        const number = (
          label: string,
          key: 'price' | 'compareAtPrice' | 'costPrice' | 'lowStockThreshold' | 'stockQty',
          options: { required?: boolean; whole?: boolean; hint?: string } = {},
        ) => (
          <Field label={label} hint={options.hint}>
            <Input
              type="number"
              min={0}
              step={options.whole ? 1 : '0.01'}
              required={options.required}
              value={row[key]}
              onChange={(e) => set({ [key]: e.target.value })}
            />
          </Field>
        );
        return (
          <div
            key={row.key}
            className={
              single
                ? ''
                : 'rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-fill)] p-4'
            }
          >
            {single ? null : (
              <div className="mb-3 flex items-center justify-between gap-3">
                <span className="text-sm font-semibold">
                  {row.title || 'Variant'}
                  <span className="ml-2 text-xs font-normal text-[var(--color-text-muted)]">
                    {Object.entries(row.options)
                      .map(([name, value]) => `${name}: ${value}`)
                      .join(', ')}
                  </span>
                </span>
                <IconButton
                  icon={Trash2}
                  label={`Remove ${row.title}`}
                  danger
                  onClick={() => onChange(rows.filter((r) => r.key !== row.key))}
                />
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {single ? null : (
                <Field label="Variant name">
                  <Input
                    required
                    maxLength={120}
                    value={row.title}
                    onChange={(e) => set({ title: e.target.value })}
                  />
                </Field>
              )}
              <Field label="SKU">
                <Input
                  required
                  maxLength={64}
                  value={row.sku}
                  onChange={(e) => set({ sku: e.target.value.toUpperCase() })}
                />
              </Field>
              {number('Price', 'price', { required: true })}
              {number('Original price', 'compareAtPrice', { hint: 'Crossed out when higher' })}
              {number('Cost price', 'costPrice', { hint: 'Only staff see this' })}
              {row.savedSku === undefined ? (
                number('Opening stock', 'stockQty', { required: true, whole: true })
              ) : (
                <div>
                  <span className="mb-1 block text-sm font-medium">In stock</span>
                  <div className="flex items-center gap-3 py-1.5 text-sm">
                    <strong>{row.savedStock}</strong>
                    <Button
                      small
                      onClick={() =>
                        onAdjustStock({
                          productId: productId!,
                          sku: row.savedSku!,
                          stockQty: row.savedStock,
                        })
                      }
                    >
                      Adjust
                    </Button>
                  </div>
                </div>
              )}
              {number('Low-stock alert at', 'lowStockThreshold', { required: true, whole: true })}
              <Field label="Barcode">
                <Input
                  maxLength={64}
                  value={row.barcode}
                  onChange={(e) => set({ barcode: e.target.value })}
                />
              </Field>
            </div>
            {single ? null : (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <ImageField
                  images={row.imageUrl ? [row.imageUrl] : []}
                  onChange={([imageUrl]) => set({ imageUrl })}
                />
                <Checkbox
                  label="Available to buy"
                  checked={row.isActive}
                  onChange={(isActive) => set({ isActive })}
                />
              </div>
            )}
          </div>
        );
      })}
      <div className="flex flex-wrap gap-2">
        <Button
          small
          icon={Plus}
          onClick={() =>
            onChange([...rows, newVariantRow({ title: '', price: rows[0]?.price ?? '' })])
          }
        >
          Add variant
        </Button>
        <Button small icon={Wand2} onClick={() => setGenerating(true)}>
          Create from options (size, colour)
        </Button>
      </div>
      {generating ? (
        <OptionsModal
          rows={rows}
          onClose={() => setGenerating(false)}
          onApply={(options) => {
            onChange(combineOptions(options, rows, productTitle));
            setGenerating(false);
          }}
        />
      ) : null}
    </div>
  );
}

function OptionsModal({
  rows,
  onApply,
  onClose,
}: {
  rows: VariantRow[];
  onApply: (options: Array<{ name: string; values: string }>) => void;
  onClose: () => void;
}) {
  const [options, setOptions] = useState(() => {
    const names = [...new Set(rows.flatMap((r) => Object.keys(r.options)))];
    return names.length
      ? names.map((name) => ({
          name,
          values: [...new Set(rows.map((r) => r.options[name]).filter(Boolean))].join(', '),
        }))
      : [
          { name: 'Size', values: '' },
          { name: 'Colour', values: '' },
        ];
  });
  return (
    <Modal
      title="Create variants from options"
      onClose={onClose}
      onSubmit={() => onApply(options)}
      submitLabel="Create variants"
    >
      <p className="text-sm text-[var(--color-text-muted)]">
        Adds one variant for every combination. Variants you already have stay as they are.
      </p>
      {options.map((option, i) => {
        const set = (change: Partial<typeof option>) =>
          setOptions(options.map((o, j) => (j === i ? { ...o, ...change } : o)));
        return (
          <div key={i} className="grid grid-cols-3 gap-2">
            <Field label="Option">
              <Input value={option.name} onChange={(e) => set({ name: e.target.value })} />
            </Field>
            <Field label="Values, separated by commas" className="col-span-2">
              <Input
                placeholder="S, M, L"
                value={option.values}
                onChange={(e) => set({ values: e.target.value })}
              />
            </Field>
          </div>
        );
      })}
      {options.length < 3 ? (
        <Button small icon={Plus} onClick={() => setOptions([...options, { name: '', values: '' }])}>
          Add option
        </Button>
      ) : null}
    </Modal>
  );
}
