import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, Plus, RotateCcw, Search, Truck } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { ApiClientError, apiFetch } from '../lib/api';
import { useAuthStore } from '../stores/authStore';
import { useThemeStore } from '../stores/themeStore';
import type { Customer, Order, OrderStatus, Product } from '../types/platform';

const NEXT_STATUSES: Record<OrderStatus, OrderStatus[]> = {
  pending: ['confirmed', 'processing', 'cancelled'],
  confirmed: ['processing', 'shipped', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
  refunded: [],
};

export function OrdersPage() {
  const queryClient = useQueryClient();
  const canWrite = useAuthStore((s) => s.hasPermission('orders:write'));
  const canRefund = useAuthStore((s) => s.hasPermission('orders:refund'));
  const currency = useThemeStore((s) => s.store?.currencySymbol || '$');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [nextStatus, setNextStatus] = useState<OrderStatus>('confirmed');
  const [carrier, setCarrier] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [actionError, setActionError] = useState('');

  // Manual order modal
  const [createOpen, setCreateOpen] = useState(false);
  const [customerId, setCustomerId] = useState('');
  const [productId, setProductId] = useState('');
  const [sku, setSku] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'stripe' | 'razorpay'>('cod');
  const [createError, setCreateError] = useState('');

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['orders', search, statusFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search.trim()) params.set('q', search.trim());
      if (statusFilter) params.set('status', statusFilter);
      const res = await apiFetch<{ success: boolean; data: { items: Order[] } }>(
        `/orders?${params.toString()}`,
      );
      return res.data.items;
    },
  });

  const { data: customers = [] } = useQuery({
    queryKey: ['customers-select'],
    enabled: createOpen,
    queryFn: async () => {
      const res = await apiFetch<{ success: boolean; data: { items: Customer[] } }>('/customers');
      return res.data.items;
    },
  });

  const { data: products = [] } = useQuery({
    queryKey: ['products-select'],
    enabled: createOpen,
    queryFn: async () => {
      const res = await apiFetch<{ success: boolean; data: { items: Product[] } }>('/products');
      return res.data.items;
    },
  });

  const createOrderMutation = useMutation({
    mutationFn: async () => {
      const cust = customers.find((c) => c._id === customerId);
      return apiFetch('/orders', {
        method: 'POST',
        body: JSON.stringify({
          customerId,
          items: [{ productId, sku, quantity: Number(quantity) }],
          shippingAddress: {
            name: cust?.name || 'Customer',
            phone: cust?.phone,
            line1: '123 Store St',
            city: 'Austin',
            state: 'TX',
            postalCode: '78701',
            country: 'US',
          },
          paymentMethod,
          paymentStatus: paymentMethod === 'cod' ? 'pending' : 'paid',
        }),
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['orders'] });
      void queryClient.invalidateQueries({ queryKey: ['products'] });
      void queryClient.invalidateQueries({ queryKey: ['customers'] });
      setCreateOpen(false);
    },
    onError: (err) => {
      setCreateError(err instanceof ApiClientError ? err.message : 'Failed to create order');
    },
  });

  const statusMutation = useMutation({
    mutationFn: async () => {
      if (!selectedOrder) return;
      return apiFetch<{ success: boolean; data: Order }>(
        `/orders/${selectedOrder._id}/status`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            status: nextStatus,
            carrier: carrier || undefined,
            trackingNumber: trackingNumber || undefined,
            note: statusNote || undefined,
          }),
        },
      );
    },
    onSuccess: (res) => {
      void queryClient.invalidateQueries({ queryKey: ['orders'] });
      if (res?.data) {
        setSelectedOrder(res.data);
        setNextStatus(NEXT_STATUSES[res.data.status][0] || res.data.status);
      }
      setStatusNote('');
      setActionError('');
    },
    onError: (err) => {
      setActionError(err instanceof ApiClientError ? err.message : 'Failed to update status');
    },
  });

  const refundMutation = useMutation({
    mutationFn: async () => {
      if (!selectedOrder) return;
      const remaining = Number(
        (selectedOrder.pricing.grandTotal - selectedOrder.payment.refundedAmount).toFixed(2),
      );
      return apiFetch<{ success: boolean; data: Order }>(
        `/orders/${selectedOrder._id}/refund`,
        {
          method: 'POST',
          body: JSON.stringify({ amount: remaining, note: 'Admin full refund' }),
        },
      );
    },
    onSuccess: (res) => {
      void queryClient.invalidateQueries({ queryKey: ['orders'] });
      if (res?.data) setSelectedOrder(res.data);
      setActionError('');
    },
    onError: (err) => {
      setActionError(err instanceof ApiClientError ? err.message : 'Refund failed');
    },
  });

  function openDetail(order: Order) {
    setSelectedOrder(order);
    setNextStatus(NEXT_STATUSES[order.status][0] || order.status);
    setCarrier(order.fulfillment.carrier || '');
    setTrackingNumber(order.fulfillment.trackingNumber || '');
    setStatusNote('');
    setActionError('');
  }

  function handleCreateSubmit(e: FormEvent) {
    e.preventDefault();
    setCreateError('');
    createOrderMutation.mutate();
  }

  const chosenProduct = products.find((p) => p._id === productId);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Orders & Fulfillment</h1>
          <p className="text-sm text-[var(--color-text-muted)]">
            Track orders, update shipping status, and process refunds.
          </p>
        </div>

        {canWrite && (
          <button
            type="button"
            onClick={() => {
              setCreateError('');
              setCreateOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-[var(--radius-sm)] bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-[var(--color-primary-foreground)]"
          >
            <Plus className="h-4 w-4" />
            <span>Create Order</span>
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-64 flex-1">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[var(--color-text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order # or recipient..."
            className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] py-2 pr-3 pl-9 text-sm"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm"
        >
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="processing">Processing</option>
          <option value="shipped">Shipped</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
          <option value="refunded">Refunded</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[var(--color-border)] bg-[var(--color-background)] text-xs uppercase text-[var(--color-text-muted)]">
            <tr>
              <th className="px-4 py-3">Order #</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Items</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border)]">
            {isLoading ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-[var(--color-text-muted)]">
                  Loading orders...
                </td>
              </tr>
            ) : orders.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-[var(--color-text-muted)]">
                  No orders found.
                </td>
              </tr>
            ) : (
              orders.map((o) => (
                <tr key={o._id} className="hover:bg-[var(--color-background)]/50">
                  <td className="px-4 py-3 font-semibold">{o.orderNumber}</td>
                  <td className="px-4 py-3">
                    <div>{o.customer?.name || o.shippingAddress.name}</div>
                    <div className="text-xs text-[var(--color-text-muted)]">{o.customer?.email}</div>
                  </td>
                  <td className="px-4 py-3">{o.items.reduce((s, i) => s + i.quantity, 0)}</td>
                  <td className="px-4 py-3 font-medium">
                    {currency}
                    {o.pricing.grandTotal.toFixed(2)}
                  </td>
                  <td className="px-4 py-3 capitalize">
                    {o.payment.method} · {o.payment.status}
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-[var(--color-primary)]/15 px-2.5 py-0.5 text-xs font-medium capitalize text-[var(--color-primary)]">
                      {o.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => openDetail(o)}
                      className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--color-border)] px-2.5 py-1 text-xs hover:bg-[var(--color-background)]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Manage</span>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Create Order Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleCreateSubmit}
            className="w-full max-w-md space-y-4 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6"
          >
            <h2 className="text-lg font-bold">Create Manual Order</h2>

            {createError && (
              <div className="rounded-[var(--radius-sm)] border border-[var(--color-error)]/30 bg-[var(--color-error)]/10 px-3 py-2 text-xs text-[var(--color-error)]">
                {createError}
              </div>
            )}

            <div>
              <label className="mb-1 block text-sm font-medium">Customer</label>
              <select
                required
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm"
              >
                <option value="">Select customer...</option>
                {customers.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name} ({c.email})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">Product</label>
              <select
                required
                value={productId}
                onChange={(e) => {
                  const p = products.find((item) => item._id === e.target.value);
                  setProductId(e.target.value);
                  setSku(p?.variants[0]?.sku || '');
                }}
                className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm"
              >
                <option value="">Select product...</option>
                {products.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>

            {chosenProduct && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-sm font-medium">SKU</label>
                  <select
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm"
                  >
                    {chosenProduct.variants.map((v) => (
                      <option key={v.sku} value={v.sku}>
                        {v.sku} (Stock: {v.stockQty})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">Quantity</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-1 block text-sm font-medium">Payment Method</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as 'cod' | 'stripe' | 'razorpay')}
                className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm"
              >
                <option value="cod">Cash on Delivery (COD)</option>
                <option value="stripe">Stripe</option>
                <option value="razorpay">Razorpay</option>
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-[var(--radius-sm)] border border-[var(--color-border)] px-4 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createOrderMutation.isPending}
                className="rounded-[var(--radius-sm)] bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-[var(--color-primary-foreground)]"
              >
                {createOrderMutation.isPending ? 'Creating...' : 'Create Order'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Order Detail & Fulfillment Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-8 w-full max-w-2xl space-y-5 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold">{selectedOrder.orderNumber}</h2>
                <p className="text-xs text-[var(--color-text-muted)]">
                  {selectedOrder.customer?.name} · {selectedOrder.customer?.email}
                </p>
              </div>
              <span className="rounded-full bg-[var(--color-primary)]/15 px-3 py-1 text-xs font-semibold capitalize text-[var(--color-primary)]">
                {selectedOrder.status}
              </span>
            </div>

            {actionError && (
              <div className="rounded-[var(--radius-sm)] border border-[var(--color-error)]/30 bg-[var(--color-error)]/10 px-3 py-2 text-xs text-[var(--color-error)]">
                {actionError}
              </div>
            )}

            <div className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-background)] p-3 text-sm">
              {selectedOrder.items.map((item) => (
                <div key={item.sku} className="flex justify-between py-1">
                  <span>
                    {item.title} ({item.sku}) × {item.quantity}
                  </span>
                  <span className="font-medium">
                    {currency}
                    {item.subtotal.toFixed(2)}
                  </span>
                </div>
              ))}
              <div className="mt-2 flex justify-between border-t border-[var(--color-border)] pt-2 font-bold">
                <span>Grand Total</span>
                <span>
                  {currency}
                  {selectedOrder.pricing.grandTotal.toFixed(2)}
                </span>
              </div>
            </div>

            {canWrite && NEXT_STATUSES[selectedOrder.status].length > 0 && (
              <div className="space-y-3 rounded-[var(--radius-sm)] border border-[var(--color-border)] p-4">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Truck className="h-4 w-4 text-[var(--color-primary)]" />
                  <span>Update Fulfillment & Status</span>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <select
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value as OrderStatus)}
                    className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm capitalize"
                  >
                    {NEXT_STATUSES[selectedOrder.status].map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="Carrier (e.g. FedEx)"
                    value={carrier}
                    onChange={(e) => setCarrier(e.target.value)}
                    className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Tracking #"
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm"
                  />
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Timeline note (optional)"
                    value={statusNote}
                    onChange={(e) => setStatusNote(e.target.value)}
                    className="flex-1 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    disabled={statusMutation.isPending}
                    onClick={() => statusMutation.mutate()}
                    className="rounded-[var(--radius-sm)] bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-[var(--color-primary-foreground)]"
                  >
                    Update
                  </button>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-2">
              {canRefund &&
              selectedOrder.payment.status !== 'refunded' &&
              selectedOrder.status !== 'cancelled' ? (
                <button
                  type="button"
                  disabled={refundMutation.isPending}
                  onClick={() => refundMutation.mutate()}
                  className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--color-error)] px-3 py-2 text-xs font-semibold text-[var(--color-error)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Full Refund</span>
                </button>
              ) : (
                <div />
              )}

              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="rounded-[var(--radius-sm)] border border-[var(--color-border)] px-4 py-2 text-sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
