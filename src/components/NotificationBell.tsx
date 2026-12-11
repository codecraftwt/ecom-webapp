import { Bell } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAction, useResource } from '../hooks/useData';
import { apiSend } from '../lib/api';
import { timeAgo } from '../lib/format';
import { notificationLink } from '../lib/links';
import type { NotificationItem, Paginated } from '../types/platform';

export function NotificationBell() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const { data } = useResource<Paginated<NotificationItem> & { unreadCount: number }>(
    ['notifications', 'bell'],
    '/notifications?limit=8',
  );
  const markRead = useAction({
    run: (id: string) => apiSend('PATCH', `/notifications/${id}/read`),
    refresh: ['notifications'],
  });
  const markAllRead = useAction({
    run: () => apiSend('POST', '/notifications/read-all'),
    refresh: ['notifications'],
  });
  const unread = data?.unreadCount ?? 0;

  function openItem(item: NotificationItem) {
    if (!item.isRead) markRead.mutate(item._id);
    setOpen(false);
    navigate(notificationLink(item) ?? '/notifications');
  }

  return (
    <div
      className="relative"
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
    >
      <button
        type="button"
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
        onClick={() => setOpen((v) => !v)}
        className="relative rounded-[var(--radius-sm)] border border-[var(--color-border)] p-2 hover:bg-[var(--color-background)]"
      >
        <Bell className="h-4 w-4" />
        {unread > 0 ? (
          <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--color-error)] px-1 text-[10px] font-bold text-white">
            {unread > 99 ? '99+' : unread}
          </span>
        ) : null}
      </button>
      {open ? (
        <div
          tabIndex={-1}
          className="absolute right-0 z-30 mt-2 w-80 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3 shadow-lg"
        >
          <div className="mb-2 flex items-center justify-between text-xs font-semibold">
            <span>Notifications</span>
            {unread > 0 ? (
              <button
                type="button"
                onClick={() => markAllRead.mutate()}
                className="text-[var(--color-primary)] hover:underline"
              >
                Mark all read
              </button>
            ) : null}
          </div>
          <div className="max-h-80 space-y-1.5 overflow-y-auto text-xs">
            {data?.items.map((n) => (
              <button
                key={n._id}
                type="button"
                onClick={() => openItem(n)}
                className={`block w-full rounded-[var(--radius-sm)] p-2.5 text-left ${
                  n.isRead ? 'bg-[var(--color-background)]' : 'bg-[var(--color-primary)]/10'
                }`}
              >
                <div className="font-semibold">{n.title}</div>
                <div className="mt-0.5 text-[var(--color-text-muted)]">{n.body}</div>
                <div className="mt-1 text-[var(--color-text-muted)]">{timeAgo(n.createdAt)}</div>
              </button>
            ))}
            {data?.items.length === 0 ? (
              <div className="py-6 text-center text-[var(--color-text-muted)]">
                No notifications yet
              </div>
            ) : null}
          </div>
          <Link
            to="/notifications"
            onClick={() => setOpen(false)}
            className="mt-2 block text-center text-xs font-medium text-[var(--color-primary)] hover:underline"
          >
            See all
          </Link>
        </div>
      ) : null}
    </div>
  );
}
