import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Tag, Trash2 } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { ApiClientError, apiFetch } from '../lib/api';
import { useAuthStore } from '../stores/authStore';
import { useThemeStore } from '../stores/themeStore';
import type { Coupon } from '../types/platform';

export function CouponsPage() {
  const queryClient = useQueryClient();
  const canWrite = useAuthStore((s) => s.hasPermission('coupons:write'));
  const currency = useThemeStore((s) => s.store?.currencySymbol || '₹');

  const [modalOpen, setModalOpen] = useState(false);
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<'percentage' | 'fixed' | 'free_shipping'>('percentage');
  const [value, setValue] = useState(10);
  const [minOrderAmount, setMinOrderAmount] = useState(0);
  const [usageLimit, setUsageLimit] = useState('');
  const [formError, setFormError] = useState('');

  const { data: coupons = [], isLoading } = useQuery({
    queryKey: ['coupons'],
    queryFn: async () => {
      const res = await apiFetch<{ success: boolean; data: Coupon[] }>('/coupons');
      return res.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiFetch('/coupons', {
        method: 'POST',
        body: JSON.stringify({
          code,
          description: description || undefined,
          type,
          value: Number(value),
          minOrderAmount: Number(minOrderAmount) || 0,
          usageLimit: usageLimit ? Number(usageLimit) : undefined,
        }),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['coupons'] });
      setModalOpen(false);
    },
    onError: (err) => {
      setFormError(err instanceof ApiClientError ? err.message : 'Failed to create coupon');
    },
  });

  const toggleMutation = useMutation({
    mutationFn: (c: Coupon) =>
      apiFetch(`/coupons/${c._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !c.isActive }),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['coupons'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/coupons/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['coupons'] });
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError('');
    createMutation.mutate();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Discounts & Coupons</h1>
          <p className="text-sm text-[var(--color-text-muted)]">
            Create promo codes with percentage, fixed amount, or free shipping rules.
          </p>
        </div>

        {canWrite && (
          <button
            type="button"
            onClick={() => {
              setCode('');
              setDescription('');
              setType('percentage');
              setValue(10);
              setMinOrderAmount(0);
              setUsageLimit('');
              setFormError('');
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-[var(--radius-sm)] bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-[var(--color-primary-foreground)]"
          >
            <Plus className="h-4 w-4" />
            <span>Create Coupon</span>
          </button>
        )}
      </div>

      <div className="overflow-x-auto rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[var(--color-border)] bg-[var(--color-background)] text-xs uppercase text-[var(--color-text-muted)]">
            <tr>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Discount</th>
              <th className="px-4 py-3">Min Order</th>
              <th className="px-4 py-3">Usage</th>
              <th className="px-4 py-3">Status</th>
              {canWrite && <th className="px-4 py-3 text-right">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border)]">
            {isLoading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-[var(--color-text-muted)]">
                  Loading coupons...
                </td>
              </tr>
            ) : coupons.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-[var(--color-text-muted)]">
                  No coupons created yet.
                </td>
              </tr>
            ) : (
              coupons.map((c) => (
                <tr key={c._id} className="hover:bg-[var(--color-background)]/50">
                  <td className="px-4 py-3 font-semibold">
                    <div className="flex items-center gap-2">
                      <Tag className="h-4 w-4 text-[var(--color-accent)]" />
                      <span>{c.code}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {c.type === 'percentage'
                      ? `${c.value}% off`
                      : c.type === 'fixed'
                        ? `${currency}${c.value} off`
                        : 'Free Shipping'}
                  </td>
                  <td className="px-4 py-3">
                    {currency}
                    {c.minOrderAmount}
                  </td>
                  <td className="px-4 py-3">
                    {c.usedCount} / {c.usageLimit ?? '∞'}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      disabled={!canWrite}
                      onClick={() => toggleMutation.mutate(c)}
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        c.isActive
                          ? 'bg-[var(--color-success)]/15 text-[var(--color-success)]'
                          : 'bg-[var(--color-background)] text-[var(--color-text-muted)]'
                      }`}
                    >
                      {c.isActive ? 'Active' : 'Disabled'}
                    </button>
                  </td>
                  {canWrite && (
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => deleteMutation.mutate(c._id)}
                        className="rounded p-1.5 text-[var(--color-error)] hover:bg-[var(--color-background)]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-md space-y-4 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6"
          >
            <h2 className="text-lg font-bold">New Coupon</h2>

            {formError && (
              <div className="rounded-[var(--radius-sm)] border border-[var(--color-error)]/30 bg-[var(--color-error)]/10 px-3 py-2 text-xs text-[var(--color-error)]">
                {formError}
              </div>
            )}

            <div>
              <label className="mb-1 block text-sm font-medium">Promo Code</label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="WELCOME20"
                className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm uppercase"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-sm font-medium">Type</label>
                <select
                  value={type}
                  onChange={(e) =>
                    setType(e.target.value as 'percentage' | 'fixed' | 'free_shipping')
                  }
                  className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm"
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed Amount</option>
                  <option value="free_shipping">Free Shipping</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Value</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={value}
                  onChange={(e) => setValue(Number(e.target.value))}
                  className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-sm font-medium">Min Order</label>
                <input
                  type="number"
                  min={0}
                  value={minOrderAmount}
                  onChange={(e) => setMinOrderAmount(Number(e.target.value))}
                  className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Usage Limit</label>
                <input
                  type="number"
                  min={1}
                  placeholder="Unlimited"
                  value={usageLimit}
                  onChange={(e) => setUsageLimit(e.target.value)}
                  className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">Description</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm"
              />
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
                disabled={createMutation.isPending}
                className="rounded-[var(--radius-sm)] bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-[var(--color-primary-foreground)]"
              >
                {createMutation.isPending ? 'Saving...' : 'Create'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
