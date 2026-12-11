import type { NotificationItem } from '../types/platform';

/** Where a notification leads, or null when it isn't about a record. */
export function notificationLink(item: NotificationItem): string | null {
  if (item.type === 'review.created') return '/reviews?status=pending';
  if (item.data?.orderId) return `/orders/${item.data.orderId}`;
  if (item.data?.productId) return `/products/${item.data.productId}`;
  return null;
}
