import { Copy, ImageOff, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ProductBadge, Thumb } from '../components/StatusBadges';
import {
  BulkBar,
  Button,
  Checkbox,
  DataTable,
  ExportButton,
  Field,
  FilterBar,
  IconButton,
  Input,
  LinkButton,
  Modal,
  PageHeader,
  Select,
} from '../components/ui';
import {
  confirmDelete,
  reportBulk,
  useAction,
  useList,
  useResource,
  useSelection,
} from '../hooks/useData';
import { useListParams } from '../hooks/useListParams';
import { apiSend } from '../lib/api';
import { formatDate, formatMoney, plural } from '../lib/format';
import { useAuthStore } from '../stores/authStore';
import type { BulkResult, Category, Product } from '../types/platform';

const KEYS = ['products', 'inventory', 'categories', 'dashboard'];

function priceLabel(product: Product): string {
  const prices = product.variants.map((v) => v.price);
  const low = Math.min(...prices);
  const high = Math.max(...prices);
  return low === high ? formatMoney(low) : `${formatMoney(low)} – ${formatMoney(high)}`;
}

export function ProductsPage() {
  const navigate = useNavigate();
  const { hasPermission } = useAuthStore();
  const canWrite = hasPermission('products:write');
  const params = useListParams();
  const { data, error, isFetching, refetch } = useList<Product>(
    'products',
    '/products',
    params.query,
  );
  const selection = useSelection(params.query);
  const [dialog, setDialog] = useState<'organise' | 'price' | null>(null);
  const { data: categories = [] } = useResource<Category[]>(
    ['categories'],
    '/categories',
    hasPermission('categories:read'),
  );
  const { data: tags = [] } = useResource<string[]>(['products', 'tags'], '/products/tags');

  const bulk = useAction({
    run: (body: Record<string, unknown>) =>
      apiSend<BulkResult>('POST', '/products/bulk', { ids: selection.ids, ...body }),
    success: (result) => reportBulk(result, 'product'),
    refresh: KEYS,
    onDone: () => {
      setDialog(null);
      selection.clear();
    },
  });
  const duplicate = useAction({
    run: (id: string) => apiSend<Product>('POST', `/products/${id}/duplicate`),
    success: 'Copy created as a draft',
    refresh: KEYS,
    onDone: (copy) => navigate(`/products/${copy._id}`),
  });
  const remove = useAction({
    run: (id: string) => apiSend('DELETE', `/products/${id}`),
    success: 'Product deleted',
    refresh: KEYS,
  });

  const deleteWarning =
    "Its reviews are deleted too. Past orders keep their details. This can't be undone; archiving hides a product and keeps everything.";
  const categoryOptions = categories.map((c) => ({
    value: c._id,
    label: c.parentId ? `${c.parentId.name} › ${c.name}` : c.name,
  }));

  return (
    <div className="space-y-4">
      <PageHeader title="Products" description="Everything you sell, with prices and stock.">
        <ExportButton path="/products/export" query={params.filterQuery} filename="products" />
        {canWrite ? (
          <LinkButton to="/products/new" variant="primary" icon={Plus}>
            New product
          </LinkButton>
        ) : null}
      </PageHeader>

      <FilterBar
        params={params}
        search="Name, tag, SKU or barcode"
        filters={[
          {
            type: 'select',
            key: 'status',
            label: 'Any status',
            options: [
              { value: 'active', label: 'Active' },
              { value: 'draft', label: 'Draft' },
              { value: 'archived', label: 'Archived' },
            ],
          },
          {
            type: 'select',
            key: 'categoryId',
            label: 'Any category',
            options: [{ value: 'none', label: 'No category' }, ...categoryOptions],
          },
          {
            type: 'select',
            key: 'stock',
            label: 'Any stock',
            options: [
              { value: 'in', label: 'In stock' },
              { value: 'low', label: 'Running low' },
              { value: 'out', label: 'Out of stock' },
            ],
          },
          {
            type: 'select',
            key: 'tag',
            label: 'Any tag',
            options: tags.map((t) => ({ value: t, label: t })),
          },
          { type: 'range', minKey: 'minPrice', maxKey: 'maxPrice', label: 'price' },
          { type: 'toggle', key: 'onSale', label: 'On sale' },
          { type: 'toggle', key: 'noImage', label: 'No picture' },
          { type: 'dates' },
        ]}
      />

      {canWrite ? (
        <BulkBar count={selection.ids.length} onClear={selection.clear}>
          <Button small onClick={() => bulk.mutate({ action: 'status', status: 'active' })}>
            Activate
          </Button>
          <Button small onClick={() => bulk.mutate({ action: 'status', status: 'draft' })}>
            Make draft
          </Button>
          <Button small onClick={() => bulk.mutate({ action: 'status', status: 'archived' })}>
            Archive
          </Button>
          <Button small onClick={() => setDialog('organise')}>
            Categories and tags
          </Button>
          <Button small onClick={() => setDialog('price')}>
            Change prices
          </Button>
          <Button
            small
            variant="danger"
            onClick={async () => {
              if (await confirmDelete(plural(selection.ids.length, 'product'), deleteWarning)) {
                bulk.mutate({ action: 'delete' });
              }
            }}
          >
            Delete
          </Button>
        </BulkBar>
      ) : null}

      <DataTable
        rows={data?.items}
        rowId={(p) => p._id}
        loading={isFetching}
        error={error}
        onRetry={() => void refetch()}
        empty="No products match these filters."
        params={params}
        pagination={data?.pagination}
        selection={canWrite ? selection : undefined}
        columns={[
          {
            key: 'title',
            label: 'Product',
            sort: 'title',
            render: (p) => (
              <div className="flex items-center gap-3">
                <Thumb url={p.images[0]} />
                <div>
                  <Link
                    to={`/products/${p._id}`}
                    className="font-medium hover:text-[var(--color-primary)]"
                  >
                    {p.title}
                  </Link>
                  <div className="flex items-center gap-1 text-xs text-[var(--color-text-muted)]">
                    {p.variants.length > 1 ? plural(p.variants.length, 'variant') : p.variants[0]?.sku}
                    {p.images.length === 0 ? (
                      <ImageOff className="h-3 w-3" aria-label="No picture" />
                    ) : null}
                  </div>
                </div>
              </div>
            ),
          },
          {
            key: 'categories',
            label: 'Categories',
            render: (p) => p.categories.map((c) => c.name).join(', ') || '—',
          },
          {
            key: 'status',
            label: 'Status',
            sort: 'status',
            render: (p) => <ProductBadge status={p.status} />,
          },
          {
            key: 'stock',
            label: 'Stock',
            sort: 'stock',
            right: true,
            render: (p) => {
              const total = p.variants.reduce((n, v) => n + v.stockQty, 0);
              const low = p.variants.some((v) => v.stockQty <= v.lowStockThreshold);
              return (
                <>
                  <div>{total}</div>
                  {low ? (
                    <div className="text-xs whitespace-nowrap text-[var(--color-error)]">
                      {total === 0 ? 'Out of stock' : 'Running low'}
                    </div>
                  ) : null}
                </>
              );
            },
          },
          {
            key: 'price',
            label: 'Price',
            sort: 'price',
            right: true,
            render: (p) => (
              <>
                <div className="font-semibold whitespace-nowrap">{priceLabel(p)}</div>
                {p.variants.some((v) => (v.compareAtPrice ?? 0) > v.price) ? (
                  <div className="text-xs text-[var(--color-success)]">On sale</div>
                ) : null}
              </>
            ),
          },
          {
            key: 'created',
            label: 'Added',
            sort: 'createdAt',
            render: (p) => <span className="whitespace-nowrap">{formatDate(p.createdAt)}</span>,
          },
          canWrite && {
            key: 'actions',
            label: '',
            right: true,
            render: (p) => (
              <div className="flex justify-end">
                <IconButton icon={Copy} label="Duplicate" onClick={() => duplicate.mutate(p._id)} />
                <IconButton
                  icon={Trash2}
                  label="Delete"
                  danger
                  onClick={async () => {
                    if (await confirmDelete(p.title, deleteWarning)) remove.mutate(p._id);
                  }}
                />
              </div>
            ),
          },
        ]}
      />

      {dialog === 'organise' ? (
        <OrganiseModal
          count={selection.ids.length}
          categories={categoryOptions}
          tags={tags}
          busy={bulk.isPending}
          onApply={bulk.mutate}
          onClose={() => setDialog(null)}
        />
      ) : null}
      {dialog === 'price' ? (
        <PriceModal
          count={selection.ids.length}
          busy={bulk.isPending}
          onApply={bulk.mutate}
          onClose={() => setDialog(null)}
        />
      ) : null}
    </div>
  );
}

interface BulkModalProps {
  count: number;
  busy: boolean;
  onApply: (body: Record<string, unknown>) => void;
  onClose: () => void;
}

function OrganiseModal({
  count,
  categories,
  tags,
  busy,
  onApply,
  onClose,
}: BulkModalProps & { categories: Array<{ value: string; label: string }>; tags: string[] }) {
  const [action, setAction] = useState('addCategory');
  const [categoryId, setCategoryId] = useState('');
  const [tag, setTag] = useState('');
  const isTag = action.endsWith('Tag');
  return (
    <Modal
      title={`Organise ${plural(count, 'product')}`}
      onClose={onClose}
      onSubmit={() => onApply(isTag ? { action, tag: tag.trim() } : { action, categoryId })}
      submitLabel="Apply"
      submitting={busy}
    >
      <Field label="Action">
        <Select
          value={action}
          onChange={(e) => setAction(e.target.value)}
          options={[
            { value: 'addCategory', label: 'Add to a category' },
            { value: 'removeCategory', label: 'Remove from a category' },
            { value: 'addTag', label: 'Add a tag' },
            { value: 'removeTag', label: 'Remove a tag' },
          ]}
        />
      </Field>
      {isTag ? (
        <Field label="Tag">
          <Input
            required
            maxLength={50}
            list="product-tags"
            value={tag}
            onChange={(e) => setTag(e.target.value)}
          />
          <datalist id="product-tags">
            {tags.map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
        </Field>
      ) : (
        <Field label="Category">
          <Select
            required
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            options={[{ value: '', label: 'Choose a category' }, ...categories]}
          />
        </Field>
      )}
    </Modal>
  );
}

function PriceModal({ count, busy, onApply, onClose }: BulkModalProps) {
  const [mode, setMode] = useState('decrease');
  const [percent, setPercent] = useState('10');
  const [markAsSale, setMarkAsSale] = useState(true);
  return (
    <Modal
      title={`Change prices of ${plural(count, 'product')}`}
      onClose={onClose}
      onSubmit={() =>
        onApply(
          mode === 'endSale'
            ? { action: 'endSale' }
            : {
                action: 'price',
                percent: mode === 'decrease' ? -Number(percent) : Number(percent),
                markAsSale: mode === 'decrease' && markAsSale,
              },
        )
      }
      submitLabel="Change prices"
      submitting={busy}
    >
      <Field label="Change">
        <Select
          value={mode}
          onChange={(e) => setMode(e.target.value)}
          options={[
            { value: 'decrease', label: 'Lower by a percentage' },
            { value: 'increase', label: 'Raise by a percentage' },
            { value: 'endSale', label: 'End the sale and restore original prices' },
          ]}
        />
      </Field>
      {mode !== 'endSale' ? (
        <Field label="Percentage" hint="Applies to every variant of the chosen products.">
          <Input
            type="number"
            required
            min={0.1}
            max={mode === 'decrease' ? 90 : 500}
            step="0.1"
            value={percent}
            onChange={(e) => setPercent(e.target.value)}
          />
        </Field>
      ) : null}
      {mode === 'decrease' ? (
        <Checkbox
          label="Show as a sale"
          hint="Keeps the old price next to the new one, crossed out."
          checked={markAsSale}
          onChange={setMarkAsSale}
        />
      ) : null}
    </Modal>
  );
}
