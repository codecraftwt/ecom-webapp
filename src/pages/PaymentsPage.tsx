import { Banknote, CircleAlert, Clock, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PaymentModal } from '../components/PaymentModal';
import { OrderBadge, PaymentBadge } from '../components/StatusBadges';
import {
  BulkBar,
  Button,
  DataTable,
  ExportButton,
  FilterBar,
  PageHeader,
  StatCard,
} from '../components/ui';
import { reportBulk, useAction, useList, useSelection } from '../hooks/useData';
import { useListParams } from '../hooks/useListParams';
import { apiSend } from '../lib/api';
import { formatDateTime, formatMoney, PAYMENT_METHOD_LABEL, plural } from '../lib/format';
import { ORDER_KEYS, PAYMENT_METHOD_OPTIONS, PAYMENT_STATUS_OPTIONS } from '../lib/orders';
import { useAuthStore } from '../stores/authStore';
import { confirmAction } from '../stores/feedbackStore';
import type { BulkResult, Order } from '../types/platform';

export function PaymentsPage() {
  const canWrite = useAuthStore((s) => s.hasPermission('orders:write'));
  const params = useListParams();
  const { data, error, isFetching, refetch } = useList<
    Order,
    { summary: { collected: number; refunded: number; outstanding: number; failed: number } }
  >('payments', '/payments', params.query);
  const selection = useSelection(params.query);
  const [editing, setEditing] = useState<Order | null>(null);

  const bulk = useAction({
    run: (status: 'paid' | 'failed') =>
      apiSend<BulkResult>('POST', '/payments/bulk-status', { ids: selection.ids, status }),
    success: (result) => reportBulk(result, 'payment'),
    refresh: ORDER_KEYS,
    onDone: selection.clear,
  });

  async function runBulk(status: 'paid' | 'failed') {
    const ok = await confirmAction({
      title: `Mark ${plural(selection.ids.length, 'payment')} as ${status}?`,
      message:
        status === 'paid'
          ? 'Do this once the money has arrived.'
          : 'Customers will see that the payment failed.',
      confirmLabel: `Mark ${status}`,
    });
    if (ok) bulk.mutate(status);
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Payments"
        description="Record what has been received. Refunds are made from the order."
      >
        <ExportButton path="/payments/export" query={params.filterQuery} filename="payments" />
      </PageHeader>

      {data ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Collected"
            value={formatMoney(data.summary.collected)}
            icon={Banknote}
            tone="success"
          />
          <StatCard
            label="Outstanding"
            value={formatMoney(data.summary.outstanding)}
            icon={Clock}
            tone="warning"
          />
          <StatCard
            label="Refunded"
            value={formatMoney(data.summary.refunded)}
            icon={Undo2}
            tone="neutral"
          />
          <StatCard
            label="Failed"
            value={formatMoney(data.summary.failed)}
            icon={CircleAlert}
            tone="error"
          />
        </div>
      ) : null}

      <FilterBar
        params={params}
        search="Order number, customer, transaction ID"
        filters={[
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
            label: 'Any method',
            options: PAYMENT_METHOD_OPTIONS,
          },
          { type: 'range', minKey: 'minTotal', maxKey: 'maxTotal', label: 'amount' },
        ]}
      />

      {canWrite ? (
        <BulkBar count={selection.ids.length} onClear={selection.clear}>
          <Button small loading={bulk.isPending} onClick={() => void runBulk('paid')}>
            Mark paid
          </Button>
          <Button small disabled={bulk.isPending} onClick={() => void runBulk('failed')}>
            Mark failed
          </Button>
        </BulkBar>
      ) : null}

      <DataTable
        rows={data?.items}
        rowId={(o) => o._id}
        loading={isFetching}
        error={error}
        onRetry={() => void refetch()}
        empty="No payments match these filters."
        params={params}
        pagination={data?.pagination}
        selection={canWrite ? selection : undefined}
        columns={[
          {
            key: 'order',
            label: 'Order',
            sort: 'createdAt',
            render: (o) => (
              <>
                <Link
                  to={`/orders/${o._id}`}
                  className="font-semibold text-[var(--color-primary)] hover:underline"
                >
                  {o.orderNumber}
                </Link>
                <div className="text-xs text-[var(--color-text-muted)]">
                  {formatDateTime(o.createdAt)}
                </div>
              </>
            ),
          },
          {
            key: 'customer',
            label: 'Customer',
            render: (o) => o.customer?.name ?? o.shippingAddress?.name ?? '—',
          },
          { key: 'orderStatus', label: 'Order status', render: (o) => <OrderBadge status={o.status} /> },
          {
            key: 'method',
            label: 'Method',
            render: (o) => (
              <>
                {PAYMENT_METHOD_LABEL[o.payment.method]}
                {o.payment.transactionId ? (
                  <div className="text-xs break-all text-[var(--color-text-muted)]">
                    {o.payment.transactionId}
                  </div>
                ) : null}
              </>
            ),
          },
          { key: 'status', label: 'Payment', render: (o) => <PaymentBadge status={o.payment.status} /> },
          {
            key: 'paidAt',
            label: 'Paid on',
            sort: 'paidAt',
            render: (o) => formatDateTime(o.payment.paidAt),
          },
          {
            key: 'refunded',
            label: 'Refunded',
            sort: 'refunded',
            right: true,
            render: (o) => (o.payment.refundedAmount ? formatMoney(o.payment.refundedAmount) : '—'),
          },
          {
            key: 'total',
            label: 'Amount',
            sort: 'total',
            right: true,
            render: (o) => <span className="font-semibold">{formatMoney(o.pricing.grandTotal)}</span>,
          },
          canWrite && {
            key: 'actions',
            label: '',
            right: true,
            render: (o) =>
              o.payment.refundedAmount ? null : (
                <Button small onClick={() => setEditing(o)}>
                  Update
                </Button>
              ),
          },
        ]}
      />
      {editing ? <PaymentModal order={editing} onClose={() => setEditing(null)} /> : null}
    </div>
  );
}
