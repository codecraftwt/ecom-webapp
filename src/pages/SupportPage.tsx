import { Link } from 'react-router-dom';
import { PriorityBadge, TicketBadge } from '../components/StatusBadges';
import { DataTable, ExportButton, FilterBar, PageHeader, Tabs } from '../components/ui';
import { useList } from '../hooks/useData';
import { useListParams } from '../hooks/useListParams';
import { timeAgo } from '../lib/format';
import { TICKET_CATEGORY_LABEL } from '../lib/support';
import type { SupportTicket, TicketStatus } from '../types/platform';

/** Requests where the next move is the store's. */
const TO_ANSWER = 'open,in_progress';

export function SupportPage() {
  const params = useListParams({ status: TO_ANSWER });
  const { data, error, isFetching, refetch } = useList<
    SupportTicket,
    { statusCounts: Partial<Record<TicketStatus, number>> }
  >('support', '/support-tickets', params.query);

  const counts = data?.statusCounts;
  const count = (...statuses: TicketStatus[]) =>
    counts && statuses.reduce((sum, s) => sum + (counts[s] ?? 0), 0);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Support requests"
        description="Questions customers send from the Help center in the app. Replies show up in their app."
      >
        <ExportButton
          path="/support-tickets/export"
          query={params.filterQuery}
          filename="support-requests"
        />
      </PageHeader>
      <Tabs
        value={params.get('status')}
        onChange={(status) => params.set({ status })}
        options={[
          { value: TO_ANSWER, label: 'To answer', count: count('open', 'in_progress') },
          {
            value: 'awaiting_customer',
            label: 'Waiting on customer',
            count: count('awaiting_customer'),
          },
          { value: 'resolved', label: 'Resolved', count: count('resolved') },
          { value: 'closed', label: 'Closed', count: count('closed') },
          {
            value: '',
            label: 'All',
            count: counts && Object.values(counts).reduce((a, b) => a + b, 0),
          },
        ]}
      />
      <FilterBar
        params={params}
        search="Request number, subject, order or customer"
        filters={[
          {
            type: 'select',
            key: 'priority',
            label: 'Any priority',
            options: [
              { value: 'urgent', label: 'Urgent' },
              { value: 'high', label: 'High' },
              { value: 'normal', label: 'Normal' },
              { value: 'low', label: 'Low' },
            ],
          },
          {
            type: 'select',
            key: 'category',
            label: 'Any topic',
            options: Object.entries(TICKET_CATEGORY_LABEL).map(([value, label]) => ({
              value,
              label,
            })),
          },
          {
            type: 'select',
            key: 'assigned',
            label: 'Anyone',
            options: [
              { value: 'me', label: 'Assigned to me' },
              { value: 'none', label: 'Unassigned' },
            ],
          },
          { type: 'toggle', key: 'unread', label: 'Unread only' },
          { type: 'chip', key: 'customerId', label: 'One customer' },
          { type: 'dates' },
        ]}
      />
      <DataTable
        rows={data?.items}
        rowId={(t) => t._id}
        loading={isFetching}
        error={error}
        onRetry={() => void refetch()}
        empty="No support requests match these filters."
        params={params}
        pagination={data?.pagination}
        columns={[
          {
            key: 'request',
            label: 'Request',
            render: (t) => {
              const last = t.messages[t.messages.length - 1];
              return (
                <Link to={`/support/${t._id}`} className="group block max-w-md min-w-56">
                  <span className="flex items-center gap-1.5">
                    {t.staffUnread ? (
                      <span
                        className="h-2 w-2 shrink-0 rounded-full bg-[var(--color-primary)]"
                        aria-label="Unread"
                      />
                    ) : null}
                    <span
                      className={`truncate group-hover:text-[var(--color-primary)] ${
                        t.staffUnread ? 'font-semibold' : 'font-medium'
                      }`}
                    >
                      {t.subject}
                    </span>
                  </span>
                  <span className="block text-xs text-[var(--color-text-muted)]">
                    {t.ticketNumber} · {TICKET_CATEGORY_LABEL[t.category] ?? t.category}
                    {t.orderNumber ? ` · ${t.orderNumber}` : ''}
                  </span>
                  {last ? (
                    <span className="mt-0.5 line-clamp-1 block text-xs text-[var(--color-text-muted)]">
                      {last.internal ? 'Note: ' : last.author === 'staff' ? 'You: ' : ''}
                      {last.body}
                    </span>
                  ) : null}
                </Link>
              );
            },
          },
          {
            key: 'customer',
            label: 'Customer',
            render: (t) =>
              t.customer ? (
                <Link
                  to={`/customers/${t.customer._id}`}
                  className="hover:text-[var(--color-primary)]"
                >
                  <span className="block">{t.customer.name}</span>
                  <span className="block text-xs text-[var(--color-text-muted)]">
                    {t.customer.email}
                  </span>
                </Link>
              ) : (
                '—'
              ),
          },
          { key: 'status', label: 'Status', render: (t) => <TicketBadge status={t.status} /> },
          {
            key: 'priority',
            label: 'Priority',
            render: (t) => <PriorityBadge priority={t.priority} />,
          },
          {
            key: 'assigned',
            label: 'Assigned to',
            render: (t) =>
              t.assignedTo?.name ?? (
                <span className="text-[var(--color-text-muted)]">Unassigned</span>
              ),
          },
          {
            key: 'activity',
            label: 'Last activity',
            sort: 'lastMessageAt',
            right: true,
            render: (t) => (
              <span title={new Date(t.lastMessageAt).toLocaleString()}>
                {timeAgo(t.lastMessageAt)}
              </span>
            ),
          },
        ]}
      />
    </div>
  );
}
