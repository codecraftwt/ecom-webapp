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
        className="relative flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--color-line)] bg-[var(--color-surface)] shadow-[var(--shadow-xs)] transition-colors hover:bg-[var(--color-fill)]"
      >
        <Bell className="h-3.5 w-3.5" />
        {unread > 0 ? (
          <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--color-error)] px-1 text-[10px] font-bold text-white">
            {unread > 99 ? '99+' : unread}
          </span>
        ) : null}
      </button>
      {open ? (
        <div
          tabIndex={-1}
          className="animate-pop-in absolute right-0 z-30 mt-2 w-[22rem] max-w-[calc(100vw-2rem)] rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-3 shadow-[var(--shadow-pop)]"
        >
          <div className="mb-2 flex items-center justify-between px-1 text-xs font-semibold">
            <span className="text-sm">Notifications</span>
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
                  n.isRead
                    ? 'hover:bg-[var(--color-fill)]'
                    : 'bg-[color-mix(in_oklab,var(--color-primary)_8%,transparent)] hover:bg-[color-mix(in_oklab,var(--color-primary)_12%,transparent)]'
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
