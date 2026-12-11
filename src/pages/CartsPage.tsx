import { Send } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, DataTable, Field, FilterBar, Input, Modal, PageHeader, Textarea } from '../components/ui';
import { useAction, useList } from '../hooks/useData';
import { useListParams } from '../hooks/useListParams';
import { apiSend } from '../lib/api';
import { formatMoney, timeAgo } from '../lib/format';
import { useAuthStore } from '../stores/authStore';
import type { Cart } from '../types/platform';

export function CartsPage() {
  const canSend = useAuthStore((s) => s.hasPermission('notifications:send'));
  const params = useListParams();
  const { data, error, isFetching, refetch } = useList<Cart>('carts', '/carts', params.query);
  const [reminding, setReminding] = useState<Cart | null>(null);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Open carts"
        description="What customers have in their bag but haven't ordered yet."
      />
      <FilterBar
        params={params}
        search="Customer name or email"
        filters={[
          {
            type: 'select',
            key: 'idleHours',
            label: 'Any last activity',
            options: [
              { value: '1', label: 'Untouched for 1 hour' },
              { value: '24', label: 'Untouched for 1 day' },
              { value: '72', label: 'Untouched for 3 days' },
              { value: '168', label: 'Untouched for 1 week' },
            ],
          },
        ]}
      />
      <DataTable
        rows={data?.items}
        rowId={(c) => c._id}
        loading={isFetching}
        error={error}
        onRetry={() => void refetch()}
        empty="No open carts match these filters."
        params={params}
        pagination={data?.pagination}
        columns={[
          {
            key: 'customer',
            label: 'Customer',
            render: (c) => (
              <>
                {c.user?.customerProfile ? (
                  <Link
                    to={`/customers/${c.user.customerProfile}`}
                    className="font-medium text-[var(--color-primary)] hover:underline"
                  >
                    {c.user.name}
                  </Link>
                ) : (
                  (c.user?.name ?? 'Deleted account')
                )}
                <div className="text-xs text-[var(--color-text-muted)]">{c.user?.email}</div>
              </>
            ),
          },
          {
            key: 'items',
            label: 'In the cart',
            render: (c) => (
              <ul className="space-y-0.5">
                {c.items.map((i) => (
                  <li key={i.sku}>
                    {i.quantity} × {i.title}
                    {i.variantTitle && i.variantTitle !== 'Default' ? ` (${i.variantTitle})` : ''}
                    {i.available ? null : (
                      <span className="text-[var(--color-error)]"> · not available</span>
                    )}
                  </li>
                ))}
              </ul>
            ),
          },
          {
            key: 'updated',
            label: 'Last change',
            sort: 'updatedAt',
            render: (c) => <span className="whitespace-nowrap">{timeAgo(c.updatedAt)}</span>,
          },
          {
            key: 'value',
            label: 'Value',
            right: true,
            render: (c) => <span className="font-semibold">{formatMoney(c.value)}</span>,
          },
          canSend && {
            key: 'actions',
            label: '',
            right: true,
            render: (c) =>
              c.user?.customerProfile ? (
                <Button small icon={Send} onClick={() => setReminding(c)}>
                  Remind
                </Button>
              ) : null,
          },
        ]}
      />
      {reminding ? <RemindModal cart={reminding} onClose={() => setReminding(null)} /> : null}
    </div>
  );
}

function RemindModal({ cart, onClose }: { cart: Cart; onClose: () => void }) {
  const [title, setTitle] = useState('You left something in your bag');
  const [body, setBody] = useState(
    `${cart.items[0]?.title ?? 'Your items'}${cart.items.length > 1 ? ' and more are' : ' is'} still waiting for you.`,
  );
  const send = useAction({
    run: () => apiSend('POST', `/carts/${cart._id}/remind`, { title, body }),
    success: 'Reminder sent',
    refresh: ['messages'],
    onDone: onClose,
  });
  return (
    <Modal
      title={`Remind ${cart.user?.name}`}
      onClose={onClose}
      onSubmit={() => send.mutate()}
      submitLabel="Send"
      submitting={send.isPending}
    >
      <p className="text-sm text-[var(--color-text-muted)]">
        The message appears under Notifications in their app.
      </p>
      <Field label="Title">
        <Input required minLength={2} maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />
      </Field>
      <Field label="Message">
        <Textarea required minLength={2} maxLength={500} value={body} onChange={(e) => setBody(e.target.value)} />
      </Field>
    </Modal>
  );
}
