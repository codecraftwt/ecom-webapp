import type { ProductVariant } from '../types/platform';
import { optionalNumber, splitTags } from './format';

/** Form rows keep numbers as text, so a box can be empty while someone types. */
export interface VariantRow {
  key: string;
  /** SKU the variant is stored under. Missing on rows that haven't been saved yet. */
  savedSku?: string;
  savedStock: number;
  title: string;
  sku: string;
  options: Record<string, string>;
  price: string;
  compareAtPrice: string;
  costPrice: string;
  stockQty: string;
  lowStockThreshold: string;
  barcode: string;
  imageUrl?: string;
  isActive: boolean;
}

let nextKey = 0;

export function newVariantRow(values: Partial<VariantRow> = {}): VariantRow {
  nextKey += 1;
  return {
    savedStock: 0,
    title: 'Default',
    sku: '',
    options: {},
    price: '',
    compareAtPrice: '',
    costPrice: '',
    stockQty: '0',
    lowStockThreshold: '5',
    barcode: '',
    isActive: true,
    ...values,
    key: `variant-${nextKey}`,
  };
}

const text = (value?: number | null) =>
  value === undefined || value === null ? '' : String(value);

export function toRow(variant: ProductVariant): VariantRow {
  return newVariantRow({
    savedSku: variant.sku,
    savedStock: variant.stockQty,
    title: variant.title,
    sku: variant.sku,
    options: variant.options ?? {},
    price: text(variant.price),
    compareAtPrice: text(variant.compareAtPrice),
    costPrice: text(variant.costPrice),
    stockQty: text(variant.stockQty),
    lowStockThreshold: text(variant.lowStockThreshold),
    barcode: variant.barcode ?? '',
    imageUrl: variant.imageUrl,
    isActive: variant.isActive,
  });
}

export function toPayload(row: VariantRow) {
  const sku = row.sku.trim().toUpperCase();
  // An unchanged SKU sends no quantity, so sales made while the form is open aren't overwritten.
  const stockQty =
    row.savedSku === undefined
      ? Number(row.stockQty)
      : row.savedSku === sku
        ? undefined
        : row.savedStock;
  return {
    sku,
    title: row.title.trim() || 'Default',
    options: row.options,
    price: Number(row.price),
    compareAtPrice: optionalNumber(row.compareAtPrice),
    costPrice: optionalNumber(row.costPrice),
    stockQty,
    lowStockThreshold: Number(row.lowStockThreshold),
    barcode: row.barcode.trim() || undefined,
    imageUrl: row.imageUrl || undefined,
    isActive: row.isActive,
  };
}

const skuPart = (value: string) =>
  value
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/**
 * One row for every combination of the option values. Combinations that already exist keep their
 * row, and new ones copy the prices of the first row.
 */
export function combineOptions(
  options: Array<{ name: string; values: string }>,
  rows: VariantRow[],
  productTitle: string,
): VariantRow[] {
  const used = options
    .map((o) => ({ name: o.name.trim(), values: splitTags(o.values) }))
    .filter((o) => o.name && o.values.length > 0);
  if (used.length === 0) return rows;

  let combinations: Array<Record<string, string>> = [{}];
  for (const { name, values } of used) {
    combinations = combinations.flatMap((c) => values.map((value) => ({ ...c, [name]: value })));
  }

  const same = (a: Record<string, string>, b: Record<string, string>) =>
    Object.keys(a).length === Object.keys(b).length &&
    Object.entries(a).every(([k, v]) => b[k] === v);
  const template = rows[0];
  const isUntouched = (r: VariantRow) =>
    r.savedSku === undefined && Object.keys(r.options).length === 0;
  const prefix = skuPart(productTitle).slice(0, 12).replace(/-$/, '') || 'SKU';

  const added = combinations
    .filter((c) => !rows.some((r) => same(r.options, c)))
    .map((c) =>
      newVariantRow({
        title: Object.values(c).join(' / '),
        sku: [template?.sku.trim() || prefix, ...Object.values(c).map(skuPart)].join('-'),
        options: c,
        price: template?.price,
        compareAtPrice: template?.compareAtPrice,
        costPrice: template?.costPrice,
        lowStockThreshold: template?.lowStockThreshold,
      }),
    );
  return [...rows.filter((r) => !isUntouched(r)), ...added];
}
