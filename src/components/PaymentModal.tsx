import { useState } from 'react';
import { useAction } from '../hooks/useData';
import { apiSend } from '../lib/api';
import { formatMoney } from '../lib/format';
import { ORDER_KEYS } from '../lib/orders';
import type { Order } from '../types/platform';
import { Field, Input, Modal, Select } from './ui';

export function PaymentModal({ order, onClose }: { order: Order; onClose: () => void }) {
  const [status, setStatus] = useState<string>(
    order.payment.status === 'pending' ? 'paid' : order.payment.status,
  );
  const [transactionId, setTransactionId] = useState(order.payment.transactionId ?? '');
  const save = useAction({
    run: () =>
      apiSend('PATCH', `/payments/${order._id}`, {
        status,
        transactionId: transactionId.trim(),
      }),
    success: 'Payment updated',
    refresh: ORDER_KEYS,
    onDone: onClose,
  });

  return (
    <Modal
      title={`Payment for ${order.orderNumber}`}
      onClose={onClose}
      onSubmit={() => save.mutate()}
      submitting={save.isPending}
    >
      <p className="text-sm">
        Amount: <strong>{formatMoney(order.pricing.grandTotal)}</strong>
      </p>
      <Field label="Status">
        <Select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          options={[
            { value: 'pending', label: 'Pending' },
            { value: 'paid', label: 'Paid' },
            { value: 'failed', label: 'Failed' },
          ]}
        />
      </Field>
      <Field label="Transaction ID (optional)">
        <Input
          maxLength={120}
          value={transactionId}
          onChange={(e) => setTransactionId(e.target.value)}
        />
      </Field>
    </Modal>
  );
}
