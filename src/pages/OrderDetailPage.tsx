import { ArrowLeft, Pencil, Printer, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AddressFields } from '../components/AddressFields';
import { PaymentModal } from '../components/PaymentModal';
import { OrderBadge, PaymentBadge, Thumb } from '../components/StatusBadges';
import {
  Button,
  Card,
  Checkbox,
  Field,
  Input,
  LoadState,
  Modal,
  PageHeader,
  Textarea,
} from '../components/ui';
import { useAction, useResource } from '../hooks/useData';
import { apiSend, errorMessage } from '../lib/api';
import { formatDateTime, formatMoney, humanize, PAYMENT_METHOD_LABEL } from '../lib/format';
import { printInvoice } from '../lib/invoice';
import { NEXT_STATUSES, ORDER_KEYS, STATUS_ACTION } from '../lib/orders';
import { useAuthStore } from '../stores/authStore';
import type { Order, OrderStatus } from '../types/platform';

type Dialog = 'address' | 'tracking' | 'payment' | 'refund' | OrderStatus | null;

export function OrderDetailPage() {
  const { id = '' } = useParams();
  const { hasPermission } = useAuthStore();
  const { data: order, error, refetch } = useResource<Order>(['orders', id], `/orders/${id}`);
  const [dialog, setDialog] = useState<Dialog>(null);

  if (!order) {
    return <LoadState error={error ? errorMessage(error) : null} onRetry={() => void refetch()} />;
  }

  const canWrite = hasPermission('orders:write');
  const { pricing, payment, shippingAddress: address } = order;
  const fulfillment = order.fulfillment ?? {};
  const refundable = Number((pricing.grandTotal - payment.refundedAmount).toFixed(2));
  const canRefund =
    hasPermission('orders:refund') &&
    ['paid', 'partially_refunded'].includes(payment.status) &&
    refundable > 0;
  const beforeShipping = ['pending', 'confirmed', 'processing'].includes(order.status);
  const close = () => setDialog(null);
  const totals: Array<[string, number]> = [
    ['Subtotal', pricing.subtotal],
    [order.couponCode ? `Discount (${order.couponCode})` : 'Discount', -pricing.discountTotal],
    ['Delivery', pricing.shippingTotal],
    ['Tax', pricing.taxTotal],
  ];

  return (
    <div className="space-y-4">
      <Link
        to="/orders"
        className="inline-flex items-center gap-1 text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
      >
        <ArrowLeft className="h-4 w-4" /> Orders
      </Link>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-3">
            {order.orderNumber} <OrderBadge status={order.status} />
          </span>
        }
        description={`${formatDateTime(order.createdAt)} · ${
          order.channel === 'admin' ? 'Created by staff' : 'Placed in the app'
        }`}
      >
        <Button icon={Printer} onClick={() => printInvoice(order)}>
          Invoice
        </Button>
        {canWrite
          ? NEXT_STATUSES[order.status].map((s, i) => (
              <Button
                key={s}
                variant={s === 'cancelled' ? 'danger' : i === 0 ? 'primary' : 'outline'}
                onClick={() => setDialog(s)}
              >
                {STATUS_ACTION[s]}
              </Button>
            ))
          : null}
      </PageHeader>

      <div className="grid items-start gap-3 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card title="Items">
            <div className="divide-y divide-[var(--color-line)]">
              {order.items.map((item) => (
                <div key={item.sku} className="flex items-center gap-3 py-3 text-sm">
                  <Thumb url={item.imageUrl} />
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/products/${item.product}`}
                      className="font-medium hover:text-[var(--color-primary)]"
                    >
                      {item.title}
                    </Link>
                    <div className="text-xs text-[var(--color-text-muted)]">
                      {item.variantTitle} · {item.sku}
                    </div>
                  </div>
                  <span className="text-[var(--color-text-muted)]">
                    {formatMoney(item.price)} × {item.quantity}
                  </span>
                  <span className="w-24 text-right font-semibold">{formatMoney(item.subtotal)}</span>
                </div>
              ))}
            </div>
            <dl className="mt-2 ml-auto max-w-xs space-y-1.5 rounded-[var(--radius-md)] bg-[var(--color-fill)] p-4 text-sm">
              {totals
                .filter(([label, value]) => value !== 0 || label === 'Subtotal')
                .map(([label, value]) => (
                  <div key={label} className="flex justify-between">
                    <dt className="text-[var(--color-text-muted)]">{label}</dt>
                    <dd>{formatMoney(value)}</dd>
                  </div>
                ))}
              <div className="flex justify-between text-base font-bold">
                <dt>Total</dt>
                <dd>{formatMoney(pricing.grandTotal)}</dd>
              </div>
            </dl>
          </Card>

          <Card title="History">
            <ol>
              {[...(order.timeline ?? [])].reverse().map((entry, i, all) => (
                <li key={i} className="relative flex gap-3 pb-5 text-sm last:pb-0">
                  {i < all.length - 1 ? (
                    <span
                      aria-hidden
                      className="absolute top-4 bottom-0 left-[5px] w-px bg-[var(--color-line)]"
                    />
                  ) : null}
                  <span
                    className={`relative mt-1 h-[11px] w-[11px] shrink-0 rounded-full ring-4 ring-[var(--color-surface)] ${
                      i === 0 ? 'bg-[var(--color-primary)]' : 'bg-[var(--color-border)]'
                    }`}
                  />
                  <div>
                    <span className="font-medium">{humanize(entry.status)}</span>
                    {entry.note ? <div>{entry.note}</div> : null}
                    <div className="text-xs text-[var(--color-text-muted)]">
                      {formatDateTime(entry.createdAt)}
                      {typeof entry.actor === 'object' && entry.actor ? ` · ${entry.actor.name}` : ''}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <div className="space-y-4">
          <Card title="Customer">
            <div className="text-sm">
              {order.customer ? (
                <>
                  <Link
                    to={`/customers/${order.customer._id}`}
                    className="font-medium text-[var(--color-primary)] hover:underline"
                  >
                    {order.customer.name}
                  </Link>
                  <div className="break-all text-[var(--color-text-muted)]">
                    {order.customer.email}
                  </div>
                  <div className="text-[var(--color-text-muted)]">{order.customer.phone}</div>
                </>
              ) : (
                'This customer was deleted.'
              )}
            </div>
          </Card>

          <Card
            title="Deliver to"
            action={
              canWrite && beforeShipping ? (
                <Button small icon={Pencil} onClick={() => setDialog('address')}>
                  Edit
                </Button>
              ) : null
            }
          >
            <address className="text-sm not-italic">
              <div className="font-medium">{address.name}</div>
              <div>{address.line1}</div>
              {address.line2 ? <div>{address.line2}</div> : null}
              <div>
                {address.city}, {address.state} {address.postalCode}
              </div>
              <div>{address.country}</div>
              {address.phone ? <div>{address.phone}</div> : null}
            </address>
          </Card>

          <Card
            title="Shipment"
            action={
              canWrite && !['cancelled', 'refunded'].includes(order.status) ? (
                <Button small icon={Pencil} onClick={() => setDialog('tracking')}>
                  Edit
                </Button>
              ) : null
            }
          >
            <div className="space-y-1 text-sm">
              <div>{fulfillment.carrier || 'No carrier yet'}</div>
              {fulfillment.trackingNumber ? (
                <div className="break-all">Tracking: {fulfillment.trackingNumber}</div>
              ) : null}
              {fulfillment.shippedAt ? (
                <div>Shipped {formatDateTime(fulfillment.shippedAt)}</div>
              ) : null}
              {fulfillment.deliveredAt ? (
                <div>Delivered {formatDateTime(fulfillment.deliveredAt)}</div>
              ) : null}
            </div>
          </Card>

          <Card title="Payment" action={<PaymentBadge status={payment.status} />}>
            <div className="space-y-1 text-sm">
              <div>{PAYMENT_METHOD_LABEL[payment.method]}</div>
              {payment.transactionId ? (
                <div className="break-all">Transaction: {payment.transactionId}</div>
              ) : null}
              {payment.paidAt ? <div>Paid {formatDateTime(payment.paidAt)}</div> : null}
              {payment.refundedAmount ? (
                <div>Refunded {formatMoney(payment.refundedAmount)}</div>
              ) : null}
              <div className="flex gap-2 pt-2">
                {canWrite && !payment.refundedAmount ? (
                  <Button small icon={Pencil} onClick={() => setDialog('payment')}>
                    Update
                  </Button>
                ) : null}
                {canRefund ? (
                  <Button small icon={Undo2} onClick={() => setDialog('refund')}>
                    Refund
                  </Button>
                ) : null}
              </div>
            </div>
          </Card>

          <NotesCard key={order.internalNotes ?? ''} order={order} canWrite={canWrite} />
        </div>
      </div>

      {dialog === 'address' ? <AddressDialog order={order} onClose={close} /> : null}
      {dialog === 'tracking' ? <TrackingDialog order={order} onClose={close} /> : null}
      {dialog === 'payment' ? <PaymentModal order={order} onClose={close} /> : null}
      {dialog === 'refund' ? (
        <RefundDialog order={order} refundable={refundable} onClose={close} />
      ) : null}
      {dialog && dialog in NEXT_STATUSES ? (
        <StatusDialog order={order} status={dialog as OrderStatus} onClose={close} />
      ) : null}
    </div>
  );
}

function useOrderUpdate(order: Order, success: string, onDone?: () => void) {
  return useAction({
    run: (body: Record<string, unknown>) => apiSend('PATCH', `/orders/${order._id}`, body),
    success,
    refresh: ['orders', 'payments'],
    onDone,
  });
}

function NotesCard({ order, canWrite }: { order: Order; canWrite: boolean }) {
  const [notes, setNotes] = useState(order.internalNotes ?? '');
  const save = useOrderUpdate(order, 'Notes saved');
  return (
    <Card title="Staff notes">
      <Textarea
        aria-label="Staff notes"
        maxLength={1000}
        disabled={!canWrite}
        value={notes}
        placeholder="Only staff can see these."
        onChange={(e) => setNotes(e.target.value)}
      />
      {canWrite ? (
        <Button
          small
          className="mt-2"
          loading={save.isPending}
          disabled={notes === (order.internalNotes ?? '')}
          onClick={() => save.mutate({ internalNotes: notes })}
        >
          Save notes
        </Button>
      ) : null}
    </Card>
  );
}

function AddressDialog({ order, onClose }: { order: Order; onClose: () => void }) {
  const [address, setAddress] = useState(order.shippingAddress);
  const save = useOrderUpdate(order, 'Address updated', onClose);
  return (
    <Modal
      title="Delivery address"
      onClose={onClose}
      onSubmit={() => save.mutate({ shippingAddress: address })}
      submitting={save.isPending}
    >
      <AddressFields value={address} onChange={setAddress} />
    </Modal>
  );
}

function TrackingFields({
  carrier,
  trackingNumber,
  onCarrier,
  onTracking,
}: {
  carrier: string;
  trackingNumber: string;
  onCarrier: (value: string) => void;
  onTracking: (value: string) => void;
}) {
  return (
    <>
      <Field label="Carrier">
        <Input maxLength={80} value={carrier} onChange={(e) => onCarrier(e.target.value)} />
      </Field>
      <Field label="Tracking number">
        <Input maxLength={120} value={trackingNumber} onChange={(e) => onTracking(e.target.value)} />
      </Field>
    </>
  );
}

function TrackingDialog({ order, onClose }: { order: Order; onClose: () => void }) {
  const [carrier, setCarrier] = useState(order.fulfillment?.carrier ?? '');
  const [trackingNumber, setTrackingNumber] = useState(order.fulfillment?.trackingNumber ?? '');
  const save = useOrderUpdate(order, 'Shipment updated', onClose);
  return (
    <Modal
      title="Shipment"
      onClose={onClose}
      onSubmit={() => save.mutate({ carrier, trackingNumber })}
      submitting={save.isPending}
    >
      <TrackingFields
        carrier={carrier}
        trackingNumber={trackingNumber}
        onCarrier={setCarrier}
        onTracking={setTrackingNumber}
      />
    </Modal>
  );
}

function StatusDialog({
  order,
  status,
  onClose,
}: {
  order: Order;
  status: OrderStatus;
  onClose: () => void;
}) {
  const [note, setNote] = useState('');
  const [carrier, setCarrier] = useState(order.fulfillment?.carrier ?? '');
  const [trackingNumber, setTrackingNumber] = useState(order.fulfillment?.trackingNumber ?? '');
  const save = useAction({
    run: () =>
      apiSend('PATCH', `/orders/${order._id}/status`, {
        status,
        note: note.trim() || undefined,
        ...(status === 'shipped'
          ? { carrier: carrier || undefined, trackingNumber: trackingNumber || undefined }
          : {}),
      }),
    success: `Order ${status}`,
    refresh: ORDER_KEYS,
    onDone: onClose,
  });
  return (
    <Modal
      title={STATUS_ACTION[status] ?? 'Update order'}
      onClose={onClose}
      onSubmit={() => save.mutate()}
      submitLabel={STATUS_ACTION[status]}
      submitting={save.isPending}
      danger={status === 'cancelled'}
    >
      {status === 'cancelled' ? (
        <p className="text-sm text-[var(--color-text-muted)]">
          The items go back into stock. A payment already received has to be refunded separately.
        </p>
      ) : null}
      {status === 'delivered' && order.payment.method === 'cod' ? (
        <p className="text-sm text-[var(--color-text-muted)]">
          Cash on delivery is recorded as paid at the same time.
        </p>
      ) : null}
      {status === 'shipped' ? (
        <TrackingFields
          carrier={carrier}
          trackingNumber={trackingNumber}
          onCarrier={setCarrier}
          onTracking={setTrackingNumber}
        />
      ) : null}
      <Field label="Note (optional)" hint="The customer sees this in their order history.">
        <Textarea maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
    </Modal>
  );
}

function RefundDialog({
  order,
  refundable,
  onClose,
}: {
  order: Order;
  refundable: number;
  onClose: () => void;
}) {
  const [amount, setAmount] = useState(String(refundable));
  const [note, setNote] = useState('');
  const [restock, setRestock] = useState(false);
  const isFull = Number(amount) === refundable;
  const canRestock = isFull && order.status !== 'cancelled';
  const save = useAction({
    run: () =>
      apiSend('POST', `/orders/${order._id}/refund`, {
        amount: Number(amount),
        note: note.trim() || undefined,
        restock: canRestock && restock,
      }),
    success: 'Refund recorded',
    refresh: ORDER_KEYS,
    onDone: onClose,
  });
  return (
    <Modal
      title="Refund"
      onClose={onClose}
      onSubmit={() => save.mutate()}
      submitLabel={`Refund ${formatMoney(Number(amount) || 0)}`}
      submitting={save.isPending}
      danger
    >
      <p className="text-sm text-[var(--color-text-muted)]">
        This records the refund. Send the money through{' '}
        {order.payment.method === 'cod' ? 'your usual channel' : PAYMENT_METHOD_LABEL[order.payment.method]}{' '}
        yourself.
      </p>
      <Field label="Amount" hint={`Up to ${formatMoney(refundable)}`}>
        <Input
          type="number"
          required
          min={0.01}
          max={refundable}
          step="0.01"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
      </Field>
      <Field label="Note (optional)" hint="The customer sees this in their order history.">
        <Textarea maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
      {canRestock ? (
        <Checkbox label="Put the items back into stock" checked={restock} onChange={setRestock} />
      ) : null}
    </Modal>
  );
}
