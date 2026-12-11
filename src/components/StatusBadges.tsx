import { Package } from 'lucide-react';
import { resolveMediaUrl } from '../lib/api';
import { humanize } from '../lib/format';
import type { OrderStatus, PaymentStatus, ProductStatus, ReviewStatus } from '../types/platform';
import { Badge, type Tone } from './ui';

const ORDER_TONES: Record<OrderStatus, Tone> = {
  pending: 'warning',
  confirmed: 'primary',
  processing: 'primary',
  shipped: 'accent',
  delivered: 'success',
  cancelled: 'error',
  refunded: 'neutral',
};
const PAYMENT_TONES: Record<PaymentStatus, Tone> = {
  pending: 'warning',
  paid: 'success',
  failed: 'error',
  refunded: 'neutral',
  partially_refunded: 'neutral',
};
const PRODUCT_TONES: Record<ProductStatus, Tone> = {
  active: 'success',
  draft: 'warning',
  archived: 'neutral',
};
const REVIEW_TONES: Record<ReviewStatus, Tone> = {
  pending: 'warning',
  approved: 'success',
  rejected: 'error',
};

export function OrderBadge({ status }: { status: OrderStatus }) {
  return <Badge tone={ORDER_TONES[status]}>{humanize(status)}</Badge>;
}

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  return <Badge tone={PAYMENT_TONES[status]}>{humanize(status)}</Badge>;
}

export function ProductBadge({ status }: { status: ProductStatus }) {
  return <Badge tone={PRODUCT_TONES[status]}>{humanize(status)}</Badge>;
}

export function ReviewBadge({ status }: { status: ReviewStatus }) {
  return <Badge tone={REVIEW_TONES[status]}>{humanize(status)}</Badge>;
}

export function Thumb({ url }: { url?: string }) {
  return url ? (
    <img
      src={resolveMediaUrl(url)}
      alt=""
      loading="lazy"
      className="h-10 w-10 shrink-0 rounded-[var(--radius-sm)] border border-[var(--color-border)] object-cover"
    />
  ) : (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-background)] text-[var(--color-text-muted)]">
      <Package className="h-4 w-4" />
    </span>
  );
}
