import { useThemeStore } from '../stores/themeStore';

export function formatMoney(value: number | null | undefined): string {
  const store = useThemeStore.getState().store;
  const amount = value ?? 0;
  const digits = Math.abs(amount).toLocaleString(store?.locale || 'en-IN', {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return `${amount < 0 ? '-' : ''}${store?.currencySymbol || '₹'}${digits}`;
}

export function formatNumber(value: number): string {
  return value.toLocaleString(useThemeStore.getState().store?.locale || 'en-IN');
}

function formatWith(value: string | undefined | null, options: Intl.DateTimeFormatOptions) {
  if (!value) return '—';
  const store = useThemeStore.getState().store;
  return new Date(value).toLocaleString(store?.locale || 'en-IN', {
    ...options,
    timeZone: store?.timezone,
  });
}

export function formatDate(value?: string | null): string {
  return formatWith(value, { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatDateTime(value?: string | null): string {
  return formatWith(value, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function timeAgo(value: string): string {
  const minutes = Math.round((Date.now() - new Date(value).getTime()) / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return days < 30 ? `${days} d ago` : formatDate(value);
}

export function plural(count: number, noun: string, many = `${noun}s`): string {
  return `${formatNumber(count)} ${count === 1 ? noun : many}`;
}

/** "partially_refunded" to "Partially refunded". */
export function humanize(value: string): string {
  const text = value.replace(/[_.-]+/g, ' ').trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export const PAYMENT_METHOD_LABEL: Record<string, string> = {
  cod: 'Cash on delivery',
  stripe: 'Stripe',
  razorpay: 'Razorpay',
};

/** For datetime-local inputs, which have no timezone and use the browser's. */
export function toLocalInput(value?: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export function fromLocalInput(value: string): string | null {
  return value ? new Date(value).toISOString() : null;
}

export function splitTags(text: string): string[] {
  return [
    ...new Set(
      text
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    ),
  ];
}

/** An empty box means "not set", which is different from 0. */
export function optionalNumber(text: string): number | undefined {
  return text.trim() === '' ? undefined : Number(text);
}
