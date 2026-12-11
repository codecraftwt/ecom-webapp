import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CustomerModal } from '../components/CustomerModal';
import { MessageModal } from '../components/MessageModal';
import {
  Badge,
  BulkBar,
  Button,
  DataTable,
  ExportButton,
  Field,
  FilterBar,
  Input,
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
import { confirmAction } from '../stores/feedbackStore';
import type { BulkResult, Customer } from '../types/platform';

export function CustomersPage() {
  const { hasPermission } = useAuthStore();
  const canWrite = hasPermission('customers:write');
  const canSend = hasPermission('notifications:send');
  const params = useListParams();
  const { data, error, isFetching, refetch } = useList<Customer>(
    'customers',
    '/customers',
    params.query,
  );
  const { data: tags = [] } = useResource<string[]>(['customers', 'tags'], '/customers/tags');
  const selection = useSelection(params.query);
  const [dialog, setDialog] = useState<'new' | 'tag' | 'message' | null>(null);
  const [tagAction, setTagAction] = useState('addTag');
  const [tag, setTag] = useState('');

  const bulk = useAction({
    run: (body: Record<string, unknown>) =>
      apiSend<BulkResult>('POST', '/customers/bulk', { ids: selection.ids, ...body }),
    success: (result) => reportBulk(result, 'customer'),
    refresh: ['customers', 'dashboard'],
    onDone: () => {
      setDialog(null);
      selection.clear();
    },
  });
  const count = plural(selection.ids.length, 'customer');

  return (
    <div className="space-y-4">
      <PageHeader title="Customers" description="Everyone who has signed up or ordered.">
        <ExportButton path="/customers/export" query={params.filterQuery} filename="customers" />
        {canWrite ? (
          <Button variant="primary" icon={Plus} onClick={() => setDialog('new')}>
            New customer
          </Button>
        ) : null}
      </PageHeader>

      <FilterBar
        params={params}
        search="Name, email or phone"
        filters={[
          {
            type: 'select',
            key: 'orders',
            label: 'Any number of orders',
            options: [
              { value: 'none', label: 'No orders yet' },
              { value: 'one', label: 'Ordered once' },
              { value: 'repeat', label: 'Ordered twice or more' },
            ],
          },
          {
            type: 'select',
            key: 'isActive',
            label: 'Active and blocked',
            options: [
              { value: 'true', label: 'Active' },
              { value: 'false', label: 'Blocked' },
            ],
          },
          {
            type: 'select',
            key: 'tag',
            label: 'Any tag',
            options: tags.map((t) => ({ value: t, label: t })),
          },
          { type: 'range', minKey: 'minSpent', maxKey: 'maxSpent', label: 'spent' },
          { type: 'dates' },
        ]}
      />

      {canWrite || canSend ? (
        <BulkBar count={selection.ids.length} onClear={selection.clear}>
          {canSend ? (
            <Button small onClick={() => setDialog('message')}>
              Send message
            </Button>
          ) : null}
          {canWrite ? (
            <>
              <Button small onClick={() => setDialog('tag')}>
                Tags
              </Button>
              <Button small onClick={() => bulk.mutate({ action: 'activate' })}>
                Unblock
              </Button>
              <Button
                small
                onClick={async () => {
                  const ok = await confirmAction({
                    title: `Block ${count}?`,
                    message: "They are signed out and can't sign in or order until you unblock them.",
                    confirmLabel: 'Block',
                    danger: true,
                  });
                  if (ok) bulk.mutate({ action: 'block' });
                }}
              >
                Block
              </Button>
              <Button
                small
                variant="danger"
                onClick={async () => {
                  const ok = await confirmDelete(
                    count,
                    "Customers who have ordered are skipped. This can't be undone.",
                  );
                  if (ok) bulk.mutate({ action: 'delete' });
                }}
              >
                Delete
              </Button>
            </>
          ) : null}
        </BulkBar>
      ) : null}

      <DataTable
        rows={data?.items}
        rowId={(c) => c._id}
        loading={isFetching}
        error={error}
        onRetry={() => void refetch()}
        empty="No customers match these filters."
        params={params}
        pagination={data?.pagination}
        selection={canWrite || canSend ? selection : undefined}
        columns={[
          {
            key: 'name',
            label: 'Customer',
            sort: 'name',
            render: (c) => (
              <>
                <Link
                  to={`/customers/${c._id}`}
                  className="font-medium hover:text-[var(--color-primary)]"
                >
                  {c.name}
                </Link>
                <div className="text-xs text-[var(--color-text-muted)]">{c.email}</div>
              </>
            ),
          },
          { key: 'phone', label: 'Phone', render: (c) => c.phone || '—' },
          {
            key: 'tags',
            label: 'Tags',
            render: (c) => (
              <div className="flex flex-wrap gap-1">
                {c.tags.map((t) => (
                  <Badge key={t}>{t}</Badge>
                ))}
              </div>
            ),
          },
          {
            key: 'status',
            label: 'Status',
            render: (c) =>
              c.isActive ? <Badge tone="success">Active</Badge> : <Badge tone="error">Blocked</Badge>,
          },
          { key: 'joined', label: 'Joined', sort: 'createdAt', render: (c) => formatDate(c.createdAt) },
          {
            key: 'last',
            label: 'Last order',
            sort: 'lastOrderAt',
            render: (c) => formatDate(c.stats.lastOrderAt),
          },
          {
            key: 'orders',
            label: 'Orders',
            sort: 'orders',
            right: true,
            render: (c) => c.stats.ordersCount,
          },
          {
            key: 'spent',
            label: 'Spent',
            sort: 'spent',
            right: true,
            render: (c) => <span className="font-semibold">{formatMoney(c.stats.totalSpent)}</span>,
          },
        ]}
      />

      {dialog === 'new' ? <CustomerModal onClose={() => setDialog(null)} /> : null}
      {dialog === 'message' ? (
        <MessageModal
          customerIds={selection.ids}
          audience={count}
          onClose={() => setDialog(null)}
          onSent={selection.clear}
        />
      ) : null}
      {dialog === 'tag' ? (
        <Modal
          title={`Tag ${count}`}
          onClose={() => setDialog(null)}
          onSubmit={() => bulk.mutate({ action: tagAction, tag: tag.trim() })}
          submitLabel="Apply"
          submitting={bulk.isPending}
        >
          <Field label="Action">
            <Select
              value={tagAction}
              onChange={(e) => setTagAction(e.target.value)}
              options={[
                { value: 'addTag', label: 'Add a tag' },
                { value: 'removeTag', label: 'Remove a tag' },
              ]}
            />
          </Field>
          <Field label="Tag">
            <Input
              required
              maxLength={40}
              list="customer-tags"
              value={tag}
              onChange={(e) => setTag(e.target.value)}
            />
            <datalist id="customer-tags">
              {tags.map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
          </Field>
        </Modal>
      ) : null}
    </div>
  );
}
