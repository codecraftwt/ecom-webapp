import { ArrowLeft, KeyRound, Pencil, Plus, Send, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AddressFields } from '../components/AddressFields';
import { CustomerModal } from '../components/CustomerModal';
import { MessageModal } from '../components/MessageModal';
import { OrderBadge, ReviewBadge } from '../components/StatusBadges';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  Field,
  IconButton,
  Input,
  LinkButton,
  LoadState,
  Modal,
  PageHeader,
} from '../components/ui';
import { confirmDelete, useAction, useResource } from '../hooks/useData';
import { apiSend, errorMessage } from '../lib/api';
import { formatDate, formatDateTime, formatMoney, plural } from '../lib/format';
import { useAuthStore } from '../stores/authStore';
import { confirmAction } from '../stores/feedbackStore';
import type { Customer, CustomerAddress, Order, ProductStatus, Review } from '../types/platform';

interface CustomerDetail {
  customer: Customer;
  recentOrders: Order[];
  reviews: Review[];
  wishlist: Array<{ _id: string; title: string; status: ProductStatus }>;
  login: { email: string; isActive: boolean; lastLoginAt?: string } | null;
}

const EMPTY_ADDRESS: CustomerAddress = {
  label: 'Home',
  name: '',
  phone: '',
  line1: '',
  line2: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'India',
  isDefault: false,
};

export function CustomerDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { hasPermission } = useAuthStore();
  const canWrite = hasPermission('customers:write');
  const { data, error, refetch } = useResource<CustomerDetail>(
    ['customers', id],
    `/customers/${id}`,
  );
  const [dialog, setDialog] = useState<'edit' | 'password' | 'message' | null>(null);
  /** Position of the address being edited; the length of the list means a new one. */
  const [addressIndex, setAddressIndex] = useState<number | null>(null);

  const update = useAction({
    run: (body: Record<string, unknown>) => apiSend('PATCH', `/customers/${id}`, body),
    success: 'Customer saved',
    refresh: ['customers'],
    onDone: () => setAddressIndex(null),
  });
  const remove = useAction({
    run: () => apiSend('DELETE', `/customers/${id}`),
    success: 'Customer deleted',
    refresh: ['dashboard'],
    onDone: () => navigate('/customers', { replace: true }),
  });

  if (!data) {
    return <LoadState error={error ? errorMessage(error) : null} onRetry={() => void refetch()} />;
  }
  const { customer, recentOrders, reviews, wishlist, login } = data;
  const { addresses } = customer;

  function saveAddress(address: CustomerAddress) {
    const next = [...addresses];
    next[addressIndex!] = address;
    update.mutate({
      addresses: next.map((a, i) => ({
        ...a,
        isDefault: address.isDefault ? i === addressIndex : a.isDefault,
      })),
    });
  }

  async function toggleBlocked() {
    if (
      customer.isActive &&
      !(await confirmAction({
        title: `Block ${customer.name}?`,
        message: "They are signed out and can't sign in or order until you unblock them.",
        confirmLabel: 'Block',
        danger: true,
      }))
    ) {
      return;
    }
    update.mutate({ isActive: !customer.isActive });
  }

  return (
    <div className="space-y-4">
      <Link
        to="/customers"
        className="inline-flex items-center gap-1 text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
      >
        <ArrowLeft className="h-4 w-4" /> Customers
      </Link>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-3">
            {customer.name}
            {customer.isActive ? null : <Badge tone="error">Blocked</Badge>}
          </span>
        }
        description={`Customer since ${formatDate(customer.createdAt)}`}
      >
        {hasPermission('orders:write') && customer.isActive ? (
          <LinkButton to={`/orders/new?customerId=${id}`} icon={Plus}>
            New order
          </LinkButton>
        ) : null}
        {hasPermission('notifications:send') ? (
          <Button icon={Send} onClick={() => setDialog('message')}>
            Message
          </Button>
        ) : null}
        {canWrite ? (
          <>
            <Button icon={Pencil} onClick={() => setDialog('edit')}>
              Edit
            </Button>
            <Button onClick={() => void toggleBlocked()}>
              {customer.isActive ? 'Block' : 'Unblock'}
            </Button>
            {recentOrders.length === 0 ? (
              <Button
                variant="danger"
                icon={Trash2}
                onClick={async () => {
                  if (await confirmDelete(customer.name)) remove.mutate();
                }}
              >
                Delete
              </Button>
            ) : null}
          </>
        ) : null}
      </PageHeader>

      <div className="grid items-start gap-3 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card
            title={`${plural(customer.stats.ordersCount, 'order')}, ${formatMoney(customer.stats.totalSpent)} spent`}
            action={
              hasPermission('orders:read') && recentOrders.length > 0 ? (
                <LinkButton small to={`/orders?customerId=${id}`}>
                  All orders
                </LinkButton>
              ) : null
            }
          >
            <div className="divide-y divide-[var(--color-line)]">
              {recentOrders.map((o) => (
                <Link
                  key={o._id}
                  to={`/orders/${o._id}`}
                  className="flex items-center justify-between gap-3 py-1.5 text-sm hover:text-[var(--color-primary)]"
                >
                  <span>
                    <span className="font-semibold">{o.orderNumber}</span>
                    <span className="block text-xs text-[var(--color-text-muted)]">
                      {formatDateTime(o.createdAt)}
                    </span>
                  </span>
                  <span className="flex items-center gap-3">
                    <OrderBadge status={o.status} />
                    <span className="font-semibold">{formatMoney(o.pricing.grandTotal)}</span>
                  </span>
                </Link>
              ))}
              {recentOrders.length === 0 ? (
                <p className="text-sm text-[var(--color-text-muted)]">No orders yet.</p>
              ) : null}
            </div>
          </Card>

          <Card
            title="Addresses"
            action={
              canWrite ? (
                <Button small icon={Plus} onClick={() => setAddressIndex(addresses.length)}>
                  Add
                </Button>
              ) : null
            }
          >
            <div className="grid gap-3 sm:grid-cols-2">
              {addresses.map((a, i) => (
                <div
                  key={a.id ?? i}
                  className="rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-fill)] p-3.5 text-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 font-medium">
                      {a.label} {a.isDefault ? <Badge tone="primary">Default</Badge> : null}
                    </span>
                    {canWrite ? (
                      <span>
                        <IconButton
                          icon={Pencil}
                          label={`Edit ${a.label}`}
                          onClick={() => setAddressIndex(i)}
                        />
                        <IconButton
                          icon={Trash2}
                          label={`Delete ${a.label}`}
                          danger
                          onClick={async () => {
                            if (await confirmDelete(`the address "${a.label}"`)) {
                              update.mutate({ addresses: addresses.filter((_, j) => j !== i) });
                            }
                          }}
                        />
                      </span>
                    ) : null}
                  </div>
                  <div>{a.name}</div>
                  <div className="text-[var(--color-text-muted)]">
                    {[a.line1, a.line2, a.city, `${a.state} ${a.postalCode}`, a.country]
                      .filter(Boolean)
                      .join(', ')}
                  </div>
                  <div className="text-[var(--color-text-muted)]">{a.phone}</div>
                </div>
              ))}
              {addresses.length === 0 ? (
                <p className="text-sm text-[var(--color-text-muted)]">No saved addresses.</p>
              ) : null}
            </div>
          </Card>

          {reviews.length > 0 ? (
            <Card title="Reviews">
              <div className="divide-y divide-[var(--color-line)]">
                {reviews.map((r) => (
                  <div key={r._id} className="py-1.5 text-sm">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-medium">
                        {r.rating}/5 · {r.product?.title ?? 'Deleted product'}
                      </span>
                      <ReviewBadge status={r.status} />
                    </div>
                    <p className="text-[var(--color-text-muted)]">{r.body || r.title}</p>
                  </div>
                ))}
              </div>
            </Card>
          ) : null}
        </div>

        <div className="space-y-4">
          <Card title="Contact">
            <div className="space-y-1 text-sm">
              <div className="break-all">{customer.email}</div>
              <div>{customer.phone || 'No phone number'}</div>
              {customer.dateOfBirth ? (
                <div className="text-[var(--color-text-muted)]">
                  Born{' '}
                  {new Date(customer.dateOfBirth).toLocaleDateString(undefined, {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                    timeZone: 'UTC',
                  })}
                </div>
              ) : null}
              {customer.gender && customer.gender !== 'unspecified' ? (
                <div className="capitalize text-[var(--color-text-muted)]">{customer.gender}</div>
              ) : null}
              <div className="flex flex-wrap gap-1 pt-1">
                {customer.tags.map((t) => (
                  <Badge key={t}>{t}</Badge>
                ))}
              </div>
            </div>
          </Card>
          <Card title="Staff notes">
            <p className="text-sm whitespace-pre-wrap">{customer.notes || 'No notes.'}</p>
          </Card>
          <Card title="App login">
            {login ? (
              <div className="space-y-2 text-sm">
                <div>Last signed in: {formatDateTime(login.lastLoginAt)}</div>
                {canWrite ? (
                  <Button small icon={KeyRound} onClick={() => setDialog('password')}>
                    Set new password
                  </Button>
                ) : null}
              </div>
            ) : (
              <p className="text-sm text-[var(--color-text-muted)]">
                They haven't signed up in the app.
              </p>
            )}
          </Card>
          <Card title="Wishlist">
            <ul className="space-y-1.5 text-sm">
              {wishlist.map((p) => (
                <li key={p._id}>
                  <Link to={`/products/${p._id}`} className="hover:text-[var(--color-primary)]">
                    {p.title}
                  </Link>
                </li>
              ))}
              {wishlist.length === 0 ? (
                <li className="text-[var(--color-text-muted)]">Nothing saved.</li>
              ) : null}
            </ul>
          </Card>
        </div>
      </div>

      {dialog === 'edit' ? (
        <CustomerModal customer={customer} onClose={() => setDialog(null)} />
      ) : null}
      {dialog === 'message' ? (
        <MessageModal customerIds={[id]} audience={customer.name} onClose={() => setDialog(null)} />
      ) : null}
      {dialog === 'password' ? (
        <PasswordModal customer={customer} onClose={() => setDialog(null)} />
      ) : null}
      {addressIndex !== null ? (
        <AddressModal
          address={
            addresses[addressIndex] ?? {
              ...EMPTY_ADDRESS,
              name: customer.name,
              phone: customer.phone,
              isDefault: addresses.length === 0,
            }
          }
          saving={update.isPending}
          onSave={saveAddress}
          onClose={() => setAddressIndex(null)}
        />
      ) : null}
    </div>
  );
}

function AddressModal({
  address,
  saving,
  onSave,
  onClose,
}: {
  address: CustomerAddress;
  saving: boolean;
  onSave: (address: CustomerAddress) => void;
  onClose: () => void;
}) {
  const [value, setValue] = useState(address);
  return (
    <Modal
      title="Address"
      onClose={onClose}
      onSubmit={() => onSave(value)}
      submitting={saving}
    >
      <Field label="Label">
        <Input
          required
          maxLength={40}
          value={value.label}
          onChange={(e) => setValue({ ...value, label: e.target.value })}
        />
      </Field>
      <AddressFields value={value} onChange={setValue} />
      <Checkbox
        label="Use as the default address"
        checked={value.isDefault}
        onChange={(isDefault) => setValue({ ...value, isDefault })}
      />
    </Modal>
  );
}

function PasswordModal({ customer, onClose }: { customer: Customer; onClose: () => void }) {
  const [password, setPassword] = useState('');
  const save = useAction({
    run: () => apiSend('POST', `/customers/${customer._id}/reset-password`, { password }),
    success: 'Password changed',
    refresh: ['customers'],
    onDone: onClose,
  });
  return (
    <Modal
      title={`New password for ${customer.name}`}
      onClose={onClose}
      onSubmit={() => save.mutate()}
      submitLabel="Set password"
      submitting={save.isPending}
    >
      <Field
        label="New password"
        hint="They are signed out everywhere. Pass the password on to them yourself."
      >
        <Input
          required
          minLength={8}
          maxLength={100}
          autoComplete="off"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </Field>
    </Modal>
  );
}
