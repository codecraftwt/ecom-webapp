import { Package } from 'lucide-react';
import { resolveMediaUrl } from '../lib/api';
import { humanize } from '../lib/format';
import type {
  OrderStatus,
  PaymentStatus,
  ProductStatus,
  ReviewStatus,
  TicketPriority,
  TicketStatus,
} from '../types/platform';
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

export const TICKET_STATUS_LABEL: Record<TicketStatus, string> = {
  open: 'Needs reply',
  in_progress: 'In progress',
  awaiting_customer: 'Waiting on customer',
  resolved: 'Resolved',
  closed: 'Closed',
};
const TICKET_TONES: Record<TicketStatus, Tone> = {
  open: 'warning',
  in_progress: 'primary',
  awaiting_customer: 'accent',
  resolved: 'success',
  closed: 'neutral',
};
const PRIORITY_TONES: Record<TicketPriority, Tone> = {
  low: 'neutral',
  normal: 'primary',
  high: 'warning',
  urgent: 'error',
};

export function TicketBadge({ status }: { status: TicketStatus }) {
  return <Badge tone={TICKET_TONES[status]}>{TICKET_STATUS_LABEL[status]}</Badge>;
}

export function PriorityBadge({ priority }: { priority: TicketPriority }) {
  return <Badge tone={PRIORITY_TONES[priority]}>{humanize(priority)}</Badge>;
}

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
      className="h-8 w-8 shrink-0 rounded-[var(--radius-sm)] border border-[var(--color-line)] object-cover"
    />
  ) : (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-fill-strong)] text-[var(--color-text-muted)]">
      <Package className="h-4 w-4" />
    </span>
  );
}
