import { MessageSquareReply, Star, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ReviewBadge } from '../components/StatusBadges';
import {
  BulkBar,
  Button,
  DataTable,
  ExportButton,
  Field,
  FilterBar,
  IconButton,
  Modal,
  PageHeader,
  Tabs,
  Textarea,
} from '../components/ui';
import { confirmDelete, reportBulk, useAction, useList, useSelection } from '../hooks/useData';
import { useListParams } from '../hooks/useListParams';
import { apiSend } from '../lib/api';
import { formatDate, plural } from '../lib/format';
import { useAuthStore } from '../stores/authStore';
import type { BulkResult, Review, ReviewStatus } from '../types/platform';

const KEYS = ['reviews', 'customers', 'dashboard'];

export function ReviewsPage() {
  const canWrite = useAuthStore((s) => s.hasPermission('reviews:write'));
  const params = useListParams();
  const { data, error, isFetching, refetch } = useList<
    Review,
    { statusCounts: Partial<Record<ReviewStatus, number>> }
  >('reviews', '/reviews', params.query);
  const selection = useSelection(params.query);
  const [replying, setReplying] = useState<Review | null>(null);
  const [reply, setReply] = useState('');

  const update = useAction({
    run: ({ id, ...body }: { id: string; status?: ReviewStatus; reply?: string }) =>
      apiSend('PATCH', `/reviews/${id}`, body),
    success: 'Review updated',
    refresh: KEYS,
    onDone: () => setReplying(null),
  });
  const remove = useAction({
    run: (id: string) => apiSend('DELETE', `/reviews/${id}`),
    success: 'Review deleted',
    refresh: KEYS,
  });
  const bulk = useAction({
    run: (action: 'approve' | 'reject' | 'delete') =>
      apiSend<BulkResult>('POST', '/reviews/bulk', { ids: selection.ids, action }),
    success: (result) => reportBulk(result, 'review'),
    refresh: KEYS,
    onDone: selection.clear,
  });

  const counts = data?.statusCounts;
  return (
    <div className="space-y-4">
      <PageHeader title="Reviews" description="Customers only see reviews you approve.">
        <ExportButton path="/reviews/export" query={params.filterQuery} filename="reviews" />
      </PageHeader>
      <Tabs
        value={params.get('status')}
        onChange={(status) => params.set({ status })}
        options={[
          {
            value: '',
            label: 'All',
            count: counts && Object.values(counts).reduce((a, b) => a + b, 0),
          },
          { value: 'pending', label: 'To approve', count: counts && (counts.pending ?? 0) },
          { value: 'approved', label: 'Approved', count: counts && (counts.approved ?? 0) },
          { value: 'rejected', label: 'Rejected', count: counts && (counts.rejected ?? 0) },
        ]}
      />
      <FilterBar
        params={params}
        search="Words in the review, product or customer"
        filters={[
          {
            type: 'select',
            key: 'rating',
            label: 'Any rating',
            options: [
              { value: '5', label: '5 stars' },
              { value: '4', label: '4 stars' },
              { value: '3', label: '3 stars' },
              { value: '1,2', label: '1 or 2 stars' },
            ],
          },
          {
            type: 'select',
            key: 'replied',
            label: 'With and without reply',
            options: [
              { value: 'false', label: 'Not answered' },
              { value: 'true', label: 'Answered' },
            ],
          },
          { type: 'dates' },
        ]}
      />
      {canWrite ? (
        <BulkBar count={selection.ids.length} onClear={selection.clear}>
          <Button small onClick={() => bulk.mutate('approve')}>
            Approve
          </Button>
          <Button small onClick={() => bulk.mutate('reject')}>
            Reject
          </Button>
          <Button
            small
            variant="danger"
            onClick={async () => {
              if (await confirmDelete(plural(selection.ids.length, 'review'))) bulk.mutate('delete');
            }}
          >
            Delete
          </Button>
        </BulkBar>
      ) : null}
      <DataTable
        rows={data?.items}
        rowId={(r) => r._id}
        loading={isFetching}
        error={error}
        onRetry={() => void refetch()}
        empty="No reviews match these filters."
        params={params}
        pagination={data?.pagination}
        selection={canWrite ? selection : undefined}
        columns={[
          {
            key: 'rating',
            label: 'Rating',
            sort: 'rating',
            render: (r) => (
              <span className="inline-flex items-center gap-1 font-semibold">
                {r.rating} <Star className="h-3.5 w-3.5 fill-current text-[var(--color-warning)]" />
              </span>
            ),
          },
          {
            key: 'review',
            label: 'Review',
            render: (r) => (
              <div className="max-w-md min-w-48">
                {r.title ? <div className="font-medium">{r.title}</div> : null}
                <p className="whitespace-pre-wrap">{r.body}</p>
                {r.reply ? (
                  <p className="mt-1 border-l-2 border-[var(--color-border)] pl-2 text-xs text-[var(--color-text-muted)]">
                    Your reply: {r.reply}
                  </p>
                ) : null}
              </div>
            ),
          },
          {
            key: 'product',
            label: 'Product',
            render: (r) =>
              r.product ? (
                <Link to={`/products/${r.product._id}`} className="hover:text-[var(--color-primary)]">
                  {r.product.title}
                </Link>
              ) : (
                '—'
              ),
          },
          {
            key: 'customer',
            label: 'Customer',
            render: (r) =>
              r.customer ? (
                <Link
                  to={`/customers/${r.customer._id}`}
                  className="hover:text-[var(--color-primary)]"
                >
                  {r.customer.name}
                </Link>
              ) : (
                '—'
              ),
          },
          { key: 'date', label: 'Date', sort: 'createdAt', render: (r) => formatDate(r.createdAt) },
          { key: 'status', label: 'Status', render: (r) => <ReviewBadge status={r.status} /> },
          canWrite && {
            key: 'actions',
            label: '',
            right: true,
            render: (r) => (
              <div className="flex items-center justify-end gap-1">
                {r.status !== 'approved' ? (
                  <Button small onClick={() => update.mutate({ id: r._id, status: 'approved' })}>
                    Approve
                  </Button>
                ) : null}
                {r.status !== 'rejected' ? (
                  <Button small onClick={() => update.mutate({ id: r._id, status: 'rejected' })}>
                    Reject
                  </Button>
                ) : null}
                <IconButton
                  icon={MessageSquareReply}
                  label="Reply"
                  onClick={() => {
                    setReply(r.reply ?? '');
                    setReplying(r);
                  }}
                />
                <IconButton
                  icon={Trash2}
                  label="Delete"
                  danger
                  onClick={async () => {
                    if (await confirmDelete('this review')) remove.mutate(r._id);
                  }}
                />
              </div>
            ),
          },
        ]}
      />
      {replying ? (
        <Modal
          title={`Reply to ${replying.customer?.name ?? 'the review'}`}
          onClose={() => setReplying(null)}
          onSubmit={() => update.mutate({ id: replying._id, reply: reply.trim() })}
          submitLabel="Save reply"
          submitting={update.isPending}
        >
          <p className="text-sm text-[var(--color-text-muted)]">{replying.body || replying.title}</p>
          <Field label="Reply" hint="Shown below the review. Leave empty to remove it.">
            <Textarea maxLength={1000} value={reply} onChange={(e) => setReply(e.target.value)} />
          </Field>
        </Modal>
      ) : null}
    </div>
  );
}
