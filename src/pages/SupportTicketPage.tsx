import { ArrowLeft, Lock, Send } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  OrderBadge,
  PaymentBadge,
  PriorityBadge,
  TICKET_STATUS_LABEL,
  TicketBadge,
} from '../components/StatusBadges';
import {
  Button,
  Card,
  Checkbox,
  Field,
  LinkButton,
  LoadState,
  PageHeader,
  Select,
  Textarea,
} from '../components/ui';
import { useAction, useResource } from '../hooks/useData';
import { apiSend, errorMessage } from '../lib/api';
import { formatDate, formatDateTime, formatMoney, plural } from '../lib/format';
import { TICKET_CATEGORY_LABEL } from '../lib/support';
import { useAuthStore } from '../stores/authStore';
import type {
  Assignee,
  SupportTicket,
  TicketMessage,
  TicketPriority,
  TicketStatus,
} from '../types/platform';

const KEYS = ['support', 'dashboard', 'notifications'];

const STATUS_OPTIONS = (Object.keys(TICKET_STATUS_LABEL) as TicketStatus[]).map((value) => ({
  value,
  label: TICKET_STATUS_LABEL[value],
}));
const PRIORITY_OPTIONS = ['low', 'normal', 'high', 'urgent'].map((value) => ({
  value,
  label: value[0].toUpperCase() + value.slice(1),
}));

function Message({ message }: { message: TicketMessage }) {
  const fromCustomer = message.author === 'customer';
  const bubble = message.internal
    ? 'border border-dashed border-[var(--color-warning)]/50 bg-[color-mix(in_oklab,var(--color-warning)_8%,transparent)]'
    : fromCustomer
      ? 'border border-[var(--color-line)] bg-[var(--color-fill)]'
      : 'bg-[color-mix(in_oklab,var(--color-primary)_10%,transparent)] border border-[color-mix(in_oklab,var(--color-primary)_25%,transparent)]';
  return (
    <div className={`flex flex-col ${fromCustomer ? 'items-start' : 'items-end'}`}>
      <div className="mb-1 flex items-center gap-1.5 text-xs text-[var(--color-text-muted)]">
        {message.internal ? <Lock className="h-3 w-3" /> : null}
        <span className="font-medium text-[var(--color-text)]">{message.authorName}</span>
        <span>
          {message.internal ? 'internal note' : fromCustomer ? 'customer' : 'staff'} ·{' '}
          {formatDateTime(message.createdAt)}
        </span>
      </div>
      <div
        className={`max-w-[85%] rounded-[var(--radius-md)] px-3 py-2 text-sm whitespace-pre-wrap ${bubble}`}
      >
        {message.body}
      </div>
    </div>
  );
}

export function SupportTicketPage() {
  const { id = '' } = useParams();
  const canWrite = useAuthStore((s) => s.hasPermission('support:write'));
  const { data: ticket, error, refetch } = useResource<SupportTicket>(
    ['support', 'detail', id],
    `/support-tickets/${id}`,
  );
  const { data: assignees } = useResource<Assignee[]>(
    ['support', 'assignees'],
    '/support-tickets/assignees',
    canWrite,
  );
  const [body, setBody] = useState('');
  const [internal, setInternal] = useState(false);
  const thread = useRef<HTMLDivElement>(null);

  const messageCount = ticket?.messages.length ?? 0;
  useEffect(() => {
    thread.current?.scrollTo({ top: thread.current.scrollHeight });
  }, [messageCount]);

  const reply = useAction({
    run: (input: { status?: TicketStatus }) =>
      apiSend('POST', `/support-tickets/${id}/messages`, { body: body.trim(), internal, ...input }),
    success: (_out, input) =>
      internal
        ? 'Note added'
        : input.status === 'resolved'
          ? 'Reply sent and request resolved'
          : 'Reply sent to the customer',
    refresh: KEYS,
    onDone: () => {
      setBody('');
      setInternal(false);
    },
  });
  const update = useAction({
    run: (changes: {
      status?: TicketStatus;
      priority?: TicketPriority;
      assignedTo?: string | null;
    }) => apiSend('PATCH', `/support-tickets/${id}`, changes),
    success: 'Request updated',
    refresh: KEYS,
  });

  if (!ticket) {
    return <LoadState error={error ? errorMessage(error) : null} onRetry={() => void refetch()} />;
  }

  const closed = ticket.status === 'closed';
  const canSend = body.trim().length >= 2 && !reply.isPending;
  const customer = ticket.customer;
  const order = ticket.order;

  return (
    <div className="space-y-4">
      <Link
        to="/support"
        className="inline-flex items-center gap-1 text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
      >
        <ArrowLeft className="h-4 w-4" /> Support requests
      </Link>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-3">
            {ticket.subject}
            <TicketBadge status={ticket.status} />
            <PriorityBadge priority={ticket.priority} />
          </span>
        }
        description={`${ticket.ticketNumber} · ${
          TICKET_CATEGORY_LABEL[ticket.category] ?? ticket.category
        } · opened ${formatDateTime(ticket.createdAt)}`}
      >
        {canWrite && !closed && ticket.status !== 'resolved' ? (
          <Button onClick={() => update.mutate({ status: 'resolved' })} loading={update.isPending}>
            Mark resolved
          </Button>
        ) : null}
        {canWrite && (closed || ticket.status === 'resolved') ? (
          <Button onClick={() => update.mutate({ status: 'open' })} loading={update.isPending}>
            Reopen
          </Button>
        ) : null}
      </PageHeader>

      <div className="grid items-start gap-3 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          <Card title={`Conversation · ${plural(ticket.messages.length, 'message')}`}>
            <div ref={thread} className="max-h-[60vh] space-y-4 overflow-y-auto pr-1">
              {ticket.messages.map((m) => (
                <Message key={m._id} message={m} />
              ))}
            </div>
          </Card>

          {canWrite ? (
            <Card title={internal ? 'Internal note' : 'Reply to customer'}>
              {closed && !internal ? (
                <p className="mb-3 text-sm text-[var(--color-text-muted)]">
                  This request is closed. Reopen it to reply to the customer, or add an internal
                  note.
                </p>
              ) : null}
              <form
                className="space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (canSend && !(closed && !internal)) reply.mutate({});
                }}
              >
                <Field
                  label={internal ? 'Note' : 'Message'}
                  hint={
                    internal
                      ? 'Only staff can see notes.'
                      : `${customer?.name ?? 'The customer'} sees this in the app and gets a notification.`
                  }
                >
                  <Textarea
                    rows={5}
                    maxLength={4000}
                    value={body}
                    placeholder={
                      internal ? 'Something your colleagues should know' : 'Write your reply'
                    }
                    onChange={(e) => setBody(e.target.value)}
                    onKeyDown={(e) => {
                      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                        e.currentTarget.form?.requestSubmit();
                      }
                    }}
                  />
                </Field>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <Checkbox
                    label="Internal note"
                    hint="Not sent to the customer"
                    checked={internal}
                    onChange={setInternal}
                  />
                  <div className="flex flex-wrap gap-2">
                    {!internal && !closed ? (
                      <Button
                        disabled={!canSend}
                        onClick={() => reply.mutate({ status: 'resolved' })}
                      >
                        Send and resolve
                      </Button>
                    ) : null}
                    <Button
                      type="submit"
                      variant="primary"
                      icon={internal ? Lock : Send}
                      loading={reply.isPending}
                      disabled={!canSend || (closed && !internal)}
                    >
                      {internal ? 'Add note' : 'Send reply'}
                    </Button>
                  </div>
                </div>
              </form>
            </Card>
          ) : null}
        </div>

        <div className="space-y-3">
          <Card title="Details">
            {canWrite ? (
              <div className="space-y-3">
                <Field label="Status">
                  <Select
                    value={ticket.status}
                    options={STATUS_OPTIONS}
                    onChange={(e) => update.mutate({ status: e.target.value as TicketStatus })}
                  />
                </Field>
                <Field label="Priority">
                  <Select
                    value={ticket.priority}
                    options={PRIORITY_OPTIONS}
                    onChange={(e) =>
                      update.mutate({ priority: e.target.value as TicketPriority })
                    }
                  />
                </Field>
                <Field label="Assigned to">
                  <Select
                    value={ticket.assignedTo?._id ?? ''}
                    options={[
                      { value: '', label: 'Unassigned' },
                      ...(assignees ?? []).map((a) => ({ value: a._id, label: a.name })),
                    ]}
                    onChange={(e) => update.mutate({ assignedTo: e.target.value || null })}
                  />
                </Field>
              </div>
            ) : (
              <dl className="space-y-1 text-sm">
                <div>Status: {TICKET_STATUS_LABEL[ticket.status]}</div>
                <div>Assigned to: {ticket.assignedTo?.name ?? 'Unassigned'}</div>
              </dl>
            )}
            <dl className="mt-3 space-y-1 border-t border-[var(--color-line)] pt-3 text-xs text-[var(--color-text-muted)]">
              <div>Last activity {formatDateTime(ticket.lastMessageAt)}</div>
              {ticket.resolvedAt ? <div>Resolved {formatDateTime(ticket.resolvedAt)}</div> : null}
              {ticket.closedAt ? <div>Closed {formatDateTime(ticket.closedAt)}</div> : null}
              <div>
                {ticket.customerUnread
                  ? 'The customer has not read the latest reply yet'
                  : 'The customer is up to date'}
              </div>
            </dl>
          </Card>

          <Card
            title="Customer"
            action={
              customer ? (
                <LinkButton small to={`/support?customerId=${customer._id}&status=`}>
                  All requests
                </LinkButton>
              ) : null
            }
          >
            {customer ? (
              <div className="space-y-1 text-sm">
                <Link
                  to={`/customers/${customer._id}`}
                  className="font-medium hover:text-[var(--color-primary)]"
                >
                  {customer.name}
                </Link>
                <div>
                  <a href={`mailto:${customer.email}`} className="hover:text-[var(--color-primary)]">
                    {customer.email}
                  </a>
                </div>
                {customer.phone ? (
                  <div>
                    <a href={`tel:${customer.phone}`} className="hover:text-[var(--color-primary)]">
                      {customer.phone}
                    </a>
                  </div>
                ) : null}
                {customer.stats ? (
                  <div className="text-xs text-[var(--color-text-muted)]">
                    {plural(customer.stats.ordersCount, 'order')} ·{' '}
                    {formatMoney(customer.stats.totalSpent)} spent
                    {customer.createdAt ? ` · since ${formatDate(customer.createdAt)}` : ''}
                  </div>
                ) : null}
              </div>
            ) : (
              <p className="text-sm text-[var(--color-text-muted)]">This customer was deleted.</p>
            )}
          </Card>

          {ticket.orderNumber ? (
            <Card title="Order">
              {order ? (
                <div className="space-y-2 text-sm">
                  <Link
                    to={`/orders/${order._id}`}
                    className="font-medium hover:text-[var(--color-primary)]"
                  >
                    {order.orderNumber}
                  </Link>
                  <div className="flex flex-wrap gap-1.5">
                    <OrderBadge status={order.status} />
                    {order.payment?.status ? <PaymentBadge status={order.payment.status} /> : null}
                  </div>
                  <div className="text-xs text-[var(--color-text-muted)]">
                    {order.pricing ? `${formatMoney(order.pricing.grandTotal)} · ` : ''}
                    placed {formatDate(order.createdAt)}
                  </div>
                </div>
              ) : (
                <p className="text-sm text-[var(--color-text-muted)]">
                  {ticket.orderNumber} (no longer available)
                </p>
              )}
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
