import { ArrowLeft, Copy, Trash2 } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ImageField } from '../components/ImageField';
import { StockModal, type StockTarget } from '../components/StockModal';
import { stockLogColumns } from '../components/stockLogColumns';
import {
  Button,
  Card,
  Checkbox,
  DataTable,
  Field,
  Input,
  LoadState,
  PageHeader,
  Select,
  Textarea,
} from '../components/ui';
import { VariantEditor } from '../components/VariantEditor';
import { confirmDelete, useAction, useResource } from '../hooks/useData';
import { apiSend, errorMessage } from '../lib/api';
import { splitTags } from '../lib/format';
import { newVariantRow, toPayload, toRow } from '../lib/variants';
import { useAuthStore } from '../stores/authStore';
import type { Category, InventoryLog, Product, ProductStatus } from '../types/platform';

const KEYS = ['products', 'inventory', 'categories', 'dashboard'];

export function ProductEditPage() {
  const { id } = useParams();
  const { data, error, refetch } = useResource<Product>(
    ['products', id],
    `/products/${id}`,
    Boolean(id),
  );
  if (id && !data) {
    return <LoadState error={error ? errorMessage(error) : null} onRetry={() => void refetch()} />;
  }
  return <ProductForm key={id ?? 'new'} product={id ? data : undefined} />;
}

function ProductForm({ product }: { product?: Product }) {
  const navigate = useNavigate();
  const { hasPermission } = useAuthStore();
  const canWrite = hasPermission('products:write');
  const [title, setTitle] = useState(product?.title ?? '');
  const [description, setDescription] = useState(product?.description ?? '');
  const [status, setStatus] = useState<ProductStatus>(product?.status ?? 'draft');
  const [categoryIds, setCategoryIds] = useState(product?.categories.map((c) => c._id) ?? []);
  const [tags, setTags] = useState(product?.tags.join(', ') ?? '');
  const [images, setImages] = useState(product?.images ?? []);
  const [metaTitle, setMetaTitle] = useState(product?.seo?.metaTitle ?? '');
  const [metaDescription, setMetaDescription] = useState(product?.seo?.metaDescription ?? '');
  const [rows, setRows] = useState(() => product?.variants.map(toRow) ?? [newVariantRow()]);
  const [adjusting, setAdjusting] = useState<StockTarget | null>(null);

  const { data: categories = [] } = useResource<Category[]>(
    ['categories'],
    '/categories',
    hasPermission('categories:read'),
  );

  const save = useAction({
    run: (body: object) =>
      apiSend<Product>(
        product ? 'PATCH' : 'POST',
        product ? `/products/${product._id}` : '/products',
        body,
      ),
    success: product ? 'Product saved' : 'Product created',
    refresh: KEYS,
    onDone: (saved) => {
      if (product) setRows(saved.variants.map(toRow));
      else navigate(`/products/${saved._id}`, { replace: true });
    },
  });
  const duplicate = useAction({
    run: () => apiSend<Product>('POST', `/products/${product!._id}/duplicate`),
    success: 'Copy created as a draft',
    refresh: KEYS,
    onDone: (copy) => navigate(`/products/${copy._id}`),
  });
  const remove = useAction({
    run: () => apiSend('DELETE', `/products/${product!._id}`),
    success: 'Product deleted',
    refresh: ['inventory', 'categories', 'dashboard'],
    onDone: () => navigate('/products', { replace: true }),
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    save.mutate({
      title: title.trim(),
      description,
      status,
      categories: categoryIds,
      tags: splitTags(tags),
      images,
      hasVariants: rows.length > 1,
      variants: rows.map(toPayload),
      seo: { metaTitle, metaDescription },
    });
  }

  // Adjusting stock reloads the product. Only the shown quantity changes; edits stay.
  const shownRows = rows.map((r) => {
    const live = product?.variants.find((v) => v.sku === r.savedSku);
    return live ? { ...r, savedStock: live.stockQty } : r;
  });

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Link
          to="/products"
          className="inline-flex items-center gap-1 text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
        >
          <ArrowLeft className="h-4 w-4" /> Products
        </Link>
        <PageHeader title={product ? product.title : 'New product'}>
          {product && canWrite ? (
            <>
              <Button icon={Copy} loading={duplicate.isPending} onClick={() => duplicate.mutate()}>
                Duplicate
              </Button>
              <Button
                icon={Trash2}
                variant="danger"
                onClick={async () => {
                  const ok = await confirmDelete(
                    product.title,
                    "Its reviews are deleted too. Past orders keep their details. This can't be undone; archiving hides a product and keeps everything.",
                  );
                  if (ok) remove.mutate();
                }}
              >
                Delete
              </Button>
            </>
          ) : null}
          {canWrite ? (
            <Button type="submit" variant="primary" loading={save.isPending}>
              {product ? 'Save' : 'Create product'}
            </Button>
          ) : null}
        </PageHeader>

        <fieldset disabled={!canWrite} className="grid items-start gap-3 lg:grid-cols-3">
          <div className="min-w-0 space-y-4 lg:col-span-2">
            <Card title="Details">
              <div className="space-y-3">
                <Field label="Name">
                  <Input
                    required
                    minLength={2}
                    maxLength={200}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </Field>
                <Field label="Description">
                  <Textarea
                    rows={6}
                    maxLength={5000}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </Field>
              </div>
            </Card>
            <Card title="Pictures">
              <ImageField images={images} onChange={setImages} multiple />
              <p className="mt-2 text-xs text-[var(--color-text-muted)]">
                The first picture is the main one.
              </p>
            </Card>
            <Card title="Price, stock and variants">
              <VariantEditor
                rows={shownRows}
                onChange={setRows}
                productId={product?._id}
                productTitle={title}
                onAdjustStock={setAdjusting}
              />
            </Card>
          </div>

          <div className="space-y-4">
            <Card title="Status">
              <Select
                aria-label="Status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ProductStatus)}
                options={[
                  { value: 'active', label: 'Active: customers can buy it' },
                  { value: 'draft', label: 'Draft: not shown yet' },
                  { value: 'archived', label: 'Archived: no longer sold' },
                ]}
              />
            </Card>
            <Card title="Categories">
              <div className="max-h-60 space-y-2 overflow-y-auto">
                {categories.map((c) => (
                  <Checkbox
                    key={c._id}
                    label={c.parentId ? `${c.parentId.name} › ${c.name}` : c.name}
                    checked={categoryIds.includes(c._id)}
                    onChange={(on) =>
                      setCategoryIds(
                        on ? [...categoryIds, c._id] : categoryIds.filter((x) => x !== c._id),
                      )
                    }
                  />
                ))}
                {categories.length === 0 ? (
                  <p className="text-sm text-[var(--color-text-muted)]">No categories yet.</p>
                ) : null}
              </div>
            </Card>
            <Card title="Tags">
              <Input
                aria-label="Tags"
                placeholder="cotton, summer"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
              />
              <p className="mt-1 text-xs text-[var(--color-text-muted)]">Separate with commas.</p>
            </Card>
            <Card title="Search engines">
              <div className="space-y-3">
                <Field label="Page title">
                  <Input
                    maxLength={160}
                    value={metaTitle}
                    onChange={(e) => setMetaTitle(e.target.value)}
                  />
                </Field>
                <Field label="Page description">
                  <Textarea
                    maxLength={320}
                    value={metaDescription}
                    onChange={(e) => setMetaDescription(e.target.value)}
                  />
                </Field>
              </div>
            </Card>
          </div>
        </fieldset>
      </form>

      {product ? <RecentMovements product={product} /> : null}
      {adjusting ? <StockModal items={[adjusting]} onClose={() => setAdjusting(null)} /> : null}
    </>
  );
}

function RecentMovements({ product }: { product: Product }) {
  const { data, error, refetch } = useResource<InventoryLog[]>(
    ['inventory', 'product', product._id],
    `/products/${product._id}/inventory-logs`,
  );
  return (
    <div className="mt-4 space-y-3">
      <h2 className="text-base font-bold">Stock movements</h2>
      <DataTable
        rows={data}
        rowId={(l) => l._id}
        error={error}
        onRetry={() => void refetch()}
        empty="No stock movements yet."
        columns={stockLogColumns.map((c) =>
          c.key === 'product' ? { key: 'sku', label: 'SKU', render: (l: InventoryLog) => l.sku } : c,
        )}
      />
    </div>
  );
}
