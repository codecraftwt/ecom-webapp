import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { OrderBadge, PaymentBadge } from '../components/StatusBadges';
import {
  BulkBar,
  Button,
  DataTable,
  ExportButton,
  Field,
  FilterBar,
  LinkButton,
  Modal,
  PageHeader,
  Tabs,
  Textarea,
} from '../components/ui';
import { reportBulk, useAction, useList, useSelection } from '../hooks/useData';
import { useListParams } from '../hooks/useListParams';
import { apiSend } from '../lib/api';
import { formatDateTime, formatMoney, PAYMENT_METHOD_LABEL, plural } from '../lib/format';
import {
  NEXT_STATUSES,
  ORDER_KEYS,
  PAYMENT_METHOD_OPTIONS,
  PAYMENT_STATUS_OPTIONS,
  STATUS_ACTION,
} from '../lib/orders';
import { useAuthStore } from '../stores/authStore';
import type { BulkResult, Order, OrderStatus } from '../types/platform';

const STATUS_TABS = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed,processing', label: 'To ship' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'processing', label: 'Processing' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'refunded', label: 'Refunded' },
];

export function OrdersPage() {
  const canWrite = useAuthStore((s) => s.hasPermission('orders:write'));
  const params = useListParams();
  const { data, error, isFetching, refetch } = useList<
    Order,
    { statusCounts: Partial<Record<OrderStatus, number>> }
  >('orders', '/orders', params.query);
  const selection = useSelection(params.query);
  const [bulkStatus, setBulkStatus] = useState<OrderStatus | null>(null);
  const [note, setNote] = useState('');

  const bulk = useAction({
    run: (status: OrderStatus) =>
      apiSend<BulkResult>('POST', '/orders/bulk-status', {
        ids: selection.ids,
        status,
        note: note.trim() || undefined,
      }),
    success: (result) => reportBulk(result, 'order'),
    refresh: ORDER_KEYS,
    onDone: () => {
      setBulkStatus(null);
      setNote('');
      selection.clear();
    },
  });

  // Only offer steps that at least one ticked order can take.
  const steps = new Set(
    data?.items.filter((o) => selection.ids.includes(o._id)).flatMap((o) => NEXT_STATUSES[o.status]),
  );
  const countOf = (value: string) =>
    Object.entries(data?.statusCounts ?? {})
      .filter(([status]) => !value || value.split(',').includes(status))
      .reduce((sum, [, count]) => sum + count, 0);

  return (
    <div className="space-y-5">
      <PageHeader title="Orders" description="Confirm, ship and track every order.">
        <ExportButton path="/orders/export" query={params.filterQuery} filename="orders" />
        {canWrite ? (
          <LinkButton to="/orders/new" variant="primary" icon={Plus}>
            New order
          </LinkButton>
        ) : null}
      </PageHeader>

      <Tabs
        value={params.get('status')}
        onChange={(status) => params.set({ status })}
        options={STATUS_TABS.map((t) => ({ ...t, count: data ? countOf(t.value) : undefined }))}
      />
      <FilterBar
        params={params}
        search="Order number, name, email, phone, tracking number"
        filters={[
          { type: 'chip', key: 'customerId', label: 'One customer' },
          { type: 'chip', key: 'couponCode', label: `Coupon ${params.get('couponCode')}` },
          { type: 'dates' },
          {
            type: 'select',
            key: 'paymentStatus',
            label: 'Any payment status',
            options: PAYMENT_STATUS_OPTIONS,
          },
          {
            type: 'select',
            key: 'paymentMethod',
            label: 'Any payment method',
            options: PAYMENT_METHOD_OPTIONS,
          },
          {
            type: 'select',
            key: 'channel',
            label: 'App and admin',
            options: [
              { value: 'app', label: 'Placed in the app' },
              { value: 'admin', label: 'Created by staff' },
            ],
          },
          { type: 'range', minKey: 'minTotal', maxKey: 'maxTotal', label: 'total' },
        ]}
      />

      {canWrite ? (
        <BulkBar count={selection.ids.length} onClear={selection.clear}>
          {(Object.keys(STATUS_ACTION) as OrderStatus[])
            .filter((s) => steps.has(s))
            .map((s) => (
              <Button
                key={s}
                small
                variant={s === 'cancelled' ? 'danger' : 'outline'}
                onClick={() => setBulkStatus(s)}
              >
                {s === 'cancelled' ? 'Cancel orders' : STATUS_ACTION[s]}
              </Button>
            ))}
          {steps.size === 0 ? (
            <span className="text-xs text-[var(--color-text-muted)]">
              These orders are finished, so their status can't change.
            </span>
          ) : null}
        </BulkBar>
      ) : null}

      <DataTable
        rows={data?.items}
        rowId={(o) => o._id}
        loading={isFetching}
        error={error}
        onRetry={() => void refetch()}
        empty="No orders match these filters."
        params={params}
        pagination={data?.pagination}
        selection={canWrite ? selection : undefined}
        columns={[
          {
            key: 'number',
            label: 'Order',
            sort: 'orderNumber',
            render: (o) => (
              <Link
                to={`/orders/${o._id}`}
                className="font-semibold text-[var(--color-primary)] hover:underline"
              >
                {o.orderNumber}
              </Link>
            ),
          },
          {
            key: 'date',
            label: 'Placed',
            sort: 'createdAt',
            render: (o) => <span className="whitespace-nowrap">{formatDateTime(o.createdAt)}</span>,
          },
          {
            key: 'customer',
            label: 'Customer',
            render: (o) => (
              <>
                <div className="font-medium">{o.customer?.name ?? o.shippingAddress.name}</div>
                <div className="text-xs text-[var(--color-text-muted)]">
                  {o.shippingAddress.city}, {o.shippingAddress.state}
                </div>
              </>
            ),
          },
          {
            key: 'items',
            label: 'Items',
            render: (o) => plural(o.items.reduce((n, i) => n + i.quantity, 0), 'item'),
          },
          {
            key: 'payment',
            label: 'Payment',
            render: (o) => (
              <div className="space-y-1">
                <PaymentBadge status={o.payment.status} />
                <div className="text-xs text-[var(--color-text-muted)]">
                  {PAYMENT_METHOD_LABEL[o.payment.method]}
                </div>
              </div>
            ),
          },
          {
            key: 'status',
            label: 'Status',
            sort: 'status',
            render: (o) => <OrderBadge status={o.status} />,
          },
          {
            key: 'total',
            label: 'Total',
            sort: 'total',
            right: true,
            render: (o) => <span className="font-semibold">{formatMoney(o.pricing.grandTotal)}</span>,
          },
        ]}
      />

      {bulkStatus ? (
        <Modal
          title={`${bulkStatus === 'cancelled' ? 'Cancel' : STATUS_ACTION[bulkStatus]}: ${plural(selection.ids.length, 'order')}`}
          onClose={() => setBulkStatus(null)}
          onSubmit={() => bulk.mutate(bulkStatus)}
          submitLabel={bulkStatus === 'cancelled' ? 'Cancel orders' : STATUS_ACTION[bulkStatus]}
          submitting={bulk.isPending}
          danger={bulkStatus === 'cancelled'}
        >
          <p className="text-sm text-[var(--color-text-muted)]">
            {bulkStatus === 'cancelled'
              ? 'The items go back into stock. '
              : ''}
            Orders that can't take this step are skipped.
          </p>
          <Field label="Note (optional)" hint="Customers see this in their order history.">
            <Textarea maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
        </Modal>
      ) : null}
    </div>
  );
}
