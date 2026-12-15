import { Link } from 'react-router-dom';
import { Badge, Button, DataTable, FilterBar, PageHeader } from '../components/ui';
import { useAction, useList } from '../hooks/useData';
import { useListParams } from '../hooks/useListParams';
import { apiSend } from '../lib/api';
import { formatDateTime } from '../lib/format';
import { notificationLink } from '../lib/links';
import type { NotificationItem } from '../types/platform';

export function NotificationsPage() {
  const params = useListParams();
  const { data, error, isFetching, refetch } = useList<NotificationItem, { unreadCount: number }>(
    'notifications',
    '/notifications',
    params.query,
  );
  const markRead = useAction({
    run: (id: string) => apiSend('PATCH', `/notifications/${id}/read`),
    refresh: ['notifications'],
  });
  const markAllRead = useAction({
    run: () => apiSend('POST', '/notifications/read-all'),
    success: 'All marked as read',
    refresh: ['notifications'],
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title="Notifications"
        description="New orders, refunds, low stock and reviews."
      >
        <Button
          disabled={!data?.unreadCount}
          loading={markAllRead.isPending}
          onClick={() => markAllRead.mutate()}
        >
          Mark all read
        </Button>
      </PageHeader>
      <FilterBar
        params={params}
        filters={[
          {
            type: 'select',
            key: 'type',
            label: 'Everything',
            options: [
              { value: 'order.created', label: 'New orders' },
              { value: 'order.refunded', label: 'Refunds' },
              { value: 'stock.low', label: 'Low stock' },
              { value: 'review.created', label: 'New reviews' },
              { value: 'support.created,support.message', label: 'Support requests' },
              { value: 'system', label: 'System' },
            ],
          },
          { type: 'toggle', key: 'unread', label: 'Unread only' },
        ]}
      />
      <DataTable
        rows={data?.items}
        rowId={(n) => n._id}
        loading={isFetching}
        error={error}
        onRetry={() => void refetch()}
        empty="No notifications."
        params={params}
        pagination={data?.pagination}
        columns={[
          {
            key: 'title',
            label: 'Notification',
            render: (n) => {
              const to = notificationLink(n);
              return (
                <>
                  <div className={n.isRead ? '' : 'font-semibold'}>
                    {to ? (
                      <Link
                        to={to}
                        onClick={() => !n.isRead && markRead.mutate(n._id)}
                        className="hover:text-[var(--color-primary)]"
                      >
                        {n.title}
                      </Link>
                    ) : (
                      n.title
                    )}
                  </div>
                  <div className="text-xs text-[var(--color-text-muted)]">{n.body}</div>
                </>
              );
            },
          },
          { key: 'date', label: 'Date', render: (n) => formatDateTime(n.createdAt) },
          {
            key: 'state',
            label: '',
            right: true,
            render: (n) =>
              n.isRead ? (
                <Badge>Read</Badge>
              ) : (
                <Button small onClick={() => markRead.mutate(n._id)}>
                  Mark read
                </Button>
              ),
          },
        ]}
      />
    </div>
  );
}
