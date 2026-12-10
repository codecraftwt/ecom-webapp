import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Boxes,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { type ChangeEvent, type FormEvent, useState } from 'react';
import { ApiClientError, apiFetch, resolveMediaUrl } from '../lib/api';
import { useAuthStore } from '../stores/authStore';
import { useThemeStore } from '../stores/themeStore';
import type { Category, Product, ProductVariant } from '../types/platform';

const EMPTY_VARIANT: ProductVariant = {
  sku: '',
  title: 'Default',
  options: {},
  price: 0,
  stockQty: 0,
  lowStockThreshold: 5,
  isActive: true,
};

export function ProductsPage() {
  const queryClient = useQueryClient();
  const canWrite = useAuthStore((s) => s.hasPermission('products:write'));
  const currencySymbol = useThemeStore((s) => s.store?.currencySymbol || '₹');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<'draft' | 'active' | 'archived'>('active');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [images, setImages] = useState<string[]>([]);
  const [variants, setVariants] = useState<ProductVariant[]>([{ ...EMPTY_VARIANT }]);
  const [uploading, setUploading] = useState(false);
  const [formError, setFormError] = useState('');

  // Stock adjustment modal
  const [stockProduct, setStockProduct] = useState<Product | null>(null);
  const [stockSku, setStockSku] = useState('');
  const [stockDelta, setStockDelta] = useState(1);
  const [stockReason, setStockReason] = useState<'restock' | 'sale' | 'damaged' | 'returned' | 'adjustment'>('restock');
  const [stockNote, setStockNote] = useState('');
  const [stockError, setStockError] = useState('');

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const res = await apiFetch<{ success: boolean; data: Category[] }>('/categories');
      return res.data;
    },
  });

  const { data: productData, isLoading } = useQuery({
    queryKey: ['products', search, statusFilter, lowStockOnly],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search.trim()) params.set('q', search.trim());
      if (statusFilter) params.set('status', statusFilter);
      if (lowStockOnly) params.set('lowStock', 'true');
      const res = await apiFetch<{
        success: boolean;
        data: { items: Product[] };
      }>(`/products?${params.toString()}`);
      return res.data.items;
    },
  });

  const products = productData ?? [];

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        title,
        description: description || undefined,
        categories: selectedCategories,
        images,
        hasVariants: variants.length > 1,
        variants: variants.map((v) => ({
          ...v,
          price: Number(v.price),
          stockQty: Number(v.stockQty),
          lowStockThreshold: Number(v.lowStockThreshold),
        })),
        status,
      };
      if (editing) {
        return apiFetch(`/products/${editing._id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      }
      return apiFetch('/products', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['products'] });
      setModalOpen(false);
    },
    onError: (err) => {
      setFormError(err instanceof ApiClientError ? err.message : 'Failed to save product');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/products/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });

  const stockMutation = useMutation({
    mutationFn: async () => {
      if (!stockProduct) return;
      return apiFetch(`/products/${stockProduct._id}/inventory`, {
        method: 'POST',
        body: JSON.stringify({
          sku: stockSku,
          delta: Number(stockDelta),
          reason: stockReason,
          note: stockNote || undefined,
        }),
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['products'] });
      setStockProduct(null);
    },
    onError: (err) => {
      setStockError(err instanceof ApiClientError ? err.message : 'Failed to adjust stock');
    },
  });

  function openCreate() {
    setEditing(null);
    setTitle('');
    setDescription('');
    setStatus('active');
    setSelectedCategories([]);
    setImages([]);
    setVariants([{ ...EMPTY_VARIANT }]);
    setFormError('');
    setModalOpen(true);
  }

  function openEdit(p: Product) {
    setEditing(p);
    setTitle(p.title);
    setDescription(p.description || '');
    setStatus(p.status);
    setSelectedCategories(p.categories.map((c) => c._id));
    setImages(p.images);
    setVariants(p.variants.map((v) => ({ ...v })));
    setFormError('');
    setModalOpen(true);
  }

  function openStockAdjust(p: Product) {
    setStockProduct(p);
    setStockSku(p.variants[0]?.sku || '');
    setStockDelta(1);
    setStockReason('restock');
    setStockNote('');
    setStockError('');
  }

  async function handleImageUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await apiFetch<{ success: boolean; data: { url: string } }>('/media/upload', {
        method: 'POST',
        body: formData,
      });
      setImages((prev) => [...prev, res.data.url]);
    } finally {
      setUploading(false);
    }
  }

  function updateVariantField(idx: number, field: keyof ProductVariant, value: string | number) {
    setVariants((prev) =>
      prev.map((v, i) => (i === idx ? { ...v, [field]: value } : v)),
    );
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError('');
    saveMutation.mutate();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Products & Inventory</h1>
          <p className="text-sm text-[var(--color-text-muted)]">
            Manage products, SKU variants, GridFS images, and stock levels.
          </p>
        </div>

        {canWrite && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-[var(--radius-sm)] bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-[var(--color-primary-foreground)]"
          >
            <Plus className="h-4 w-4" />
            <span>Add Product</span>
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-64 flex-1">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[var(--color-text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, SKU, or barcode..."
            className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] py-2 pr-3 pl-9 text-sm"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm"
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </select>

        <label className="flex cursor-pointer items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm">
          <input
            type="checkbox"
            checked={lowStockOnly}
            onChange={(e) => setLowStockOnly(e.target.checked)}
          />
          <span>Low Stock Only</span>
        </label>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[var(--color-border)] bg-[var(--color-background)] text-xs uppercase text-[var(--color-text-muted)]">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">SKUs</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3">Status</th>
              {canWrite && <th className="px-4 py-3 text-right">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border)]">
            {isLoading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-[var(--color-text-muted)]">
                  Loading products...
                </td>
              </tr>
            ) : products.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-[var(--color-text-muted)]">
                  No products found.
                </td>
              </tr>
            ) : (
              products.map((p) => {
                const totalStock = p.variants.reduce((sum, v) => sum + v.stockQty, 0);
                const hasLowStock = p.variants.some((v) => v.stockQty <= v.lowStockThreshold);
                const minPrice = Math.min(...p.variants.map((v) => v.price));

                return (
                  <tr key={p._id} className="hover:bg-[var(--color-background)]/50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {p.images[0] ? (
                          <img
                            src={resolveMediaUrl(p.images[0])}
                            alt={p.title}
                            className="h-10 w-10 rounded-[var(--radius-sm)] border border-[var(--color-border)] object-cover"
                          />
                        ) : (
                          <div className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-background)] text-[var(--color-text-muted)]">
                            <Package className="h-4 w-4" />
                          </div>
                        )}
                        <div>
                          <div className="font-medium">{p.title}</div>
                          <div className="text-xs text-[var(--color-text-muted)]">
                            {p.categories.map((c) => c.name).join(', ') || 'Uncategorized'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--color-text-muted)]">
                      {p.variants.map((v) => v.sku).join(', ')}
                    </td>
                    <td className="px-4 py-3 font-medium">
                      {currencySymbol}
                      {minPrice.toFixed(2)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          hasLowStock
                            ? 'bg-[var(--color-warning)]/15 text-[var(--color-warning)]'
                            : 'bg-[var(--color-success)]/15 text-[var(--color-success)]'
                        }`}
                      >
                        {hasLowStock && <AlertTriangle className="h-3 w-3" />}
                        <span>{totalStock} in stock</span>
                      </span>
                    </td>
                    <td className="px-4 py-3 capitalize">{p.status}</td>
                    {canWrite && (
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            title="Adjust Stock"
                            onClick={() => openStockAdjust(p)}
                            className="rounded p-1.5 text-[var(--color-primary)] hover:bg-[var(--color-background)]"
                          >
                            <Boxes className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            title="Edit Product"
                            onClick={() => openEdit(p)}
                            className="rounded p-1.5 text-[var(--color-text-muted)] hover:bg-[var(--color-background)] hover:text-[var(--color-text)]"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            title="Delete Product"
                            onClick={() => deleteMutation.mutate(p._id)}
                            className="rounded p-1.5 text-[var(--color-error)] hover:bg-[var(--color-background)]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Create/Edit Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <form
            onSubmit={handleSubmit}
            className="my-8 w-full max-w-2xl space-y-4 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6"
          >
            <h2 className="text-lg font-bold">{editing ? 'Edit Product' : 'New Product'}</h2>

            {formError && (
              <div className="rounded-[var(--radius-sm)] border border-[var(--color-error)]/30 bg-[var(--color-error)]/10 px-3 py-2 text-xs text-[var(--color-error)]">
                {formError}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium">Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as 'draft' | 'active' | 'archived')}
                  className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm"
                >
                  <option value="active">Active</option>
                  <option value="draft">Draft</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">Description</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">Categories</label>
              <div className="flex flex-wrap gap-2">
                {categories.map((c) => {
                  const checked = selectedCategories.includes(c._id);
                  return (
                    <label
                      key={c._id}
                      className="flex cursor-pointer items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--color-border)] px-2.5 py-1 text-xs"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSelectedCategories((prev) =>
                            checked ? prev.filter((id) => id !== c._id) : [...prev, c._id],
                          )
                        }
                      />
                      <span>{c.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">Images</label>
              <div className="flex flex-wrap items-center gap-2">
                {images.map((img, i) => (
                  <img
                    key={img + i}
                    src={resolveMediaUrl(img)}
                    alt="Product"
                    className="h-12 w-12 rounded-[var(--radius-sm)] border border-[var(--color-border)] object-cover"
                  />
                ))}
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--color-border)] px-3 py-2 text-xs hover:bg-[var(--color-background)]">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{uploading ? 'Uploading...' : 'Add Image'}</span>
                  <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                </label>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">Variants / SKUs</label>
                <button
                  type="button"
                  onClick={() => setVariants((prev) => [...prev, { ...EMPTY_VARIANT, title: '' }])}
                  className="text-xs font-medium text-[var(--color-primary)]"
                >
                  + Add Variant
                </button>
              </div>

              {variants.map((v, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-2 gap-2 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-background)] p-2.5 sm:grid-cols-5"
                >
                  <input
                    type="text"
                    required
                    placeholder="SKU"
                    value={v.sku}
                    onChange={(e) => updateVariantField(idx, 'sku', e.target.value)}
                    className="rounded border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1 text-xs"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Title (e.g. Black / M)"
                    value={v.title}
                    onChange={(e) => updateVariantField(idx, 'title', e.target.value)}
                    className="rounded border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1 text-xs"
                  />
                  <input
                    type="number"
                    required
                    min={0}
                    step="0.01"
                    placeholder="Price"
                    value={v.price}
                    onChange={(e) => updateVariantField(idx, 'price', Number(e.target.value))}
                    className="rounded border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1 text-xs"
                  />
                  <input
                    type="number"
                    required
                    min={0}
                    placeholder="Stock"
                    value={v.stockQty}
                    onChange={(e) => updateVariantField(idx, 'stockQty', Number(e.target.value))}
                    className="rounded border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Barcode"
                    value={v.barcode || ''}
                    onChange={(e) => updateVariantField(idx, 'barcode', e.target.value)}
                    className="rounded border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1 text-xs"
                  />
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-[var(--radius-sm)] border border-[var(--color-border)] px-4 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saveMutation.isPending}
                className="rounded-[var(--radius-sm)] bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-[var(--color-primary-foreground)]"
              >
                {saveMutation.isPending ? 'Saving...' : 'Save Product'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Stock Adjustment Modal */}
      {stockProduct && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md space-y-4 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
            <h2 className="text-lg font-bold">Adjust Stock — {stockProduct.title}</h2>

            {stockError && (
              <div className="rounded-[var(--radius-sm)] border border-[var(--color-error)]/30 bg-[var(--color-error)]/10 px-3 py-2 text-xs text-[var(--color-error)]">
                {stockError}
              </div>
            )}

            <div>
              <label className="mb-1 block text-sm font-medium">Variant SKU</label>
              <select
                value={stockSku}
                onChange={(e) => setStockSku(e.target.value)}
                className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm"
              >
                {stockProduct.variants.map((v) => (
                  <option key={v.sku} value={v.sku}>
                    {v.sku} ({v.title}) — Current: {v.stockQty}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-sm font-medium">Quantity Change</label>
                <input
                  type="number"
                  value={stockDelta}
                  onChange={(e) => setStockDelta(Number(e.target.value))}
                  className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Reason</label>
                <select
                  value={stockReason}
                  onChange={(e) =>
                    setStockReason(
                      e.target.value as 'restock' | 'sale' | 'damaged' | 'returned' | 'adjustment',
                    )
                  }
                  className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm"
                >
                  <option value="restock">Restock</option>
                  <option value="adjustment">Adjustment</option>
                  <option value="returned">Returned</option>
                  <option value="damaged">Damaged</option>
                  <option value="sale">Manual Sale</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">Note</label>
              <input
                type="text"
                value={stockNote}
                onChange={(e) => setStockNote(e.target.value)}
                placeholder="Optional note..."
                className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setStockProduct(null)}
                className="rounded-[var(--radius-sm)] border border-[var(--color-border)] px-4 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={stockMutation.isPending}
                onClick={() => stockMutation.mutate()}
                className="rounded-[var(--radius-sm)] bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-[var(--color-primary-foreground)]"
              >
                {stockMutation.isPending ? 'Updating...' : 'Apply'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
