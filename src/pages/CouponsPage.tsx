import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Badge,
  BulkBar,
  Button,
  Checkbox,
  DataTable,
  Field,
  FilterBar,
  IconButton,
  Input,
  Modal,
  PageHeader,
  Select,
  type Tone,
} from '../components/ui';
import { confirmDelete, reportBulk, useAction, useResource, useSelection } from '../hooks/useData';
import { useListParams } from '../hooks/useListParams';
import { apiSend } from '../lib/api';
import {
  formatDateTime,
  formatMoney,
  fromLocalInput,
  optionalNumber,
  plural,
  toLocalInput,
} from '../lib/format';
import { useAuthStore } from '../stores/authStore';
import type { BulkResult, Coupon } from '../types/platform';

const KEYS = ['coupons', 'dashboard'];

function couponState(c: Coupon): { label: string; tone: Tone } {
  const now = Date.now();
  if (!c.isActive) return { label: 'Off', tone: 'neutral' };
  if (c.endsAt && new Date(c.endsAt).getTime() < now) return { label: 'Expired', tone: 'neutral' };
  if (c.usageLimit && c.usedCount >= c.usageLimit) return { label: 'Used up', tone: 'neutral' };
  if (c.startsAt && new Date(c.startsAt).getTime() > now) {
    return { label: 'Scheduled', tone: 'primary' };
  }
  return { label: 'Live', tone: 'success' };
}

function benefit(c: Coupon): string {
  if (c.type === 'free_shipping') return 'Free delivery';
  if (c.type === 'fixed') return `${formatMoney(c.value)} off`;
  return `${c.value}% off${c.maxDiscountAmount ? `, up to ${formatMoney(c.maxDiscountAmount)}` : ''}`;
}

export function CouponsPage() {
  const { hasPermission } = useAuthStore();
  const canWrite = hasPermission('coupons:write');
  const params = useListParams();
  const { data, error, isFetching, refetch } = useResource<Coupon[]>(
    ['coupons', params.filterQuery],
    `/coupons?${params.filterQuery}`,
  );
  const selection = useSelection(params.query);
  const [editing, setEditing] = useState<Coupon | 'new' | null>(null);

  const toggle = useAction({
    run: (c: Coupon) => apiSend('PATCH', `/coupons/${c._id}`, { isActive: !c.isActive }),
    success: (_, c) => `${c.code} turned ${c.isActive ? 'off' : 'on'}`,
    refresh: KEYS,
  });
  const remove = useAction({
    run: (id: string) => apiSend('DELETE', `/coupons/${id}`),
    success: 'Coupon deleted',
    refresh: KEYS,
  });
  const bulk = useAction({
    run: (action: 'activate' | 'deactivate' | 'delete') =>
      apiSend<BulkResult>('POST', '/coupons/bulk', { ids: selection.ids, action }),
    success: (result) => reportBulk(result, 'coupon'),
    refresh: KEYS,
    onDone: selection.clear,
  });

  return (
    <div className="space-y-4">
      <PageHeader title="Coupons" description="Codes customers enter at checkout.">
        {canWrite ? (
          <Button variant="primary" icon={Plus} onClick={() => setEditing('new')}>
            New coupon
          </Button>
        ) : null}
      </PageHeader>
      <FilterBar
        params={params}
        search="Code or description"
        filters={[
          {
            type: 'select',
            key: 'state',
            label: 'Any state',
            options: [
              { value: 'live', label: 'Live' },
              { value: 'scheduled', label: 'Scheduled' },
              { value: 'expired', label: 'Expired' },
              { value: 'exhausted', label: 'Used up' },
              { value: 'disabled', label: 'Off' },
            ],
          },
          {
            type: 'select',
            key: 'type',
            label: 'Any benefit',
            options: [
              { value: 'percentage', label: 'Percentage' },
              { value: 'fixed', label: 'Fixed amount' },
              { value: 'free_shipping', label: 'Free delivery' },
            ],
          },
        ]}
      />
      {canWrite ? (
        <BulkBar count={selection.ids.length} onClear={selection.clear}>
          <Button small onClick={() => bulk.mutate('activate')}>
            Turn on
          </Button>
          <Button small onClick={() => bulk.mutate('deactivate')}>
            Turn off
          </Button>
          <Button
            small
            variant="danger"
            onClick={async () => {
              if (await confirmDelete(plural(selection.ids.length, 'coupon'))) bulk.mutate('delete');
            }}
          >
            Delete
          </Button>
        </BulkBar>
      ) : null}
      <DataTable
        rows={data}
        rowId={(c) => c._id}
        loading={isFetching}
        error={error}
        onRetry={() => void refetch()}
        empty="No coupons match these filters."
        selection={canWrite ? selection : undefined}
        columns={[
          {
            key: 'code',
            label: 'Code',
            render: (c) => (
              <>
                <span className="font-semibold">{c.code}</span>
                <div className="text-xs text-[var(--color-text-muted)]">{c.description}</div>
              </>
            ),
          },
          {
            key: 'benefit',
            label: 'Benefit',
            render: (c) => (
              <>
                {benefit(c)}
                {c.minOrderAmount > 0 ? (
                  <div className="text-xs text-[var(--color-text-muted)]">
                    Orders from {formatMoney(c.minOrderAmount)}
                  </div>
                ) : null}
              </>
            ),
          },
          {
            key: 'dates',
            label: 'Dates',
            render: (c) => (
              <div className="text-xs">
                {c.startsAt ? <div>From {formatDateTime(c.startsAt)}</div> : null}
                {c.endsAt ? <div>Until {formatDateTime(c.endsAt)}</div> : null}
                {!c.startsAt && !c.endsAt ? 'Always' : null}
              </div>
            ),
          },
          {
            key: 'state',
            label: 'State',
            render: (c) => {
              const { label, tone } = couponState(c);
              return <Badge tone={tone}>{label}</Badge>;
            },
          },
          {
            key: 'used',
            label: 'Used',
            right: true,
            render: (c) => (
              <>
                {hasPermission('orders:read') && c.usedCount > 0 ? (
                  <Link
                    to={`/orders?couponCode=${encodeURIComponent(c.code)}`}
                    className="text-[var(--color-primary)] hover:underline"
                  >
                    {c.usedCount}
                  </Link>
                ) : (
                  c.usedCount
                )}
                {c.usageLimit ? ` of ${c.usageLimit}` : ''}
              </>
            ),
          },
          {
            key: 'discount',
            label: 'Discount given',
            right: true,
            render: (c) => formatMoney(c.discountGiven),
          },
          { key: 'revenue', label: 'Sales', right: true, render: (c) => formatMoney(c.revenue) },
          canWrite && {
            key: 'actions',
            label: '',
            right: true,
            render: (c) => (
              <div className="flex items-center justify-end">
                <Button small onClick={() => toggle.mutate(c)}>
                  Turn {c.isActive ? 'off' : 'on'}
                </Button>
                <IconButton icon={Pencil} label={`Edit ${c.code}`} onClick={() => setEditing(c)} />
                <IconButton
                  icon={Trash2}
                  label={`Delete ${c.code}`}
                  danger
                  onClick={async () => {
                    if (await confirmDelete(c.code)) remove.mutate(c._id);
                  }}
                />
              </div>
            ),
          },
        ]}
      />
      {editing ? (
        <CouponModal
          coupon={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </div>
  );
}

function CouponModal({ coupon, onClose }: { coupon?: Coupon; onClose: () => void }) {
  const text = (value?: number | null) => (value ? String(value) : '');
  const [form, setForm] = useState({
    code: coupon?.code ?? '',
    description: coupon?.description ?? '',
    type: coupon?.type ?? 'percentage',
    value: text(coupon?.value),
    minOrderAmount: text(coupon?.minOrderAmount),
    maxDiscountAmount: text(coupon?.maxDiscountAmount),
    usageLimit: text(coupon?.usageLimit),
    perCustomerLimit: text(coupon?.perCustomerLimit),
    startsAt: toLocalInput(coupon?.startsAt),
    endsAt: toLocalInput(coupon?.endsAt),
  });
  const [isActive, setIsActive] = useState(coupon?.isActive ?? true);
  const bind = (key: keyof typeof form) => ({
    value: form[key],
    onChange: (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value }),
  });

  const save = useAction({
    run: () =>
      apiSend(coupon ? 'PATCH' : 'POST', coupon ? `/coupons/${coupon._id}` : '/coupons', {
        code: form.code.trim().toUpperCase(),
        description: form.description.trim(),
        type: form.type,
        value: form.type === 'free_shipping' ? 0 : Number(form.value),
        minOrderAmount: Number(form.minOrderAmount) || 0,
        maxDiscountAmount:
          form.type === 'percentage' ? (optionalNumber(form.maxDiscountAmount) ?? null) : null,
        usageLimit: optionalNumber(form.usageLimit) ?? null,
        perCustomerLimit: optionalNumber(form.perCustomerLimit) ?? null,
        startsAt: fromLocalInput(form.startsAt),
        endsAt: fromLocalInput(form.endsAt),
        isActive,
      }),
    success: 'Coupon saved',
    refresh: KEYS,
    onDone: onClose,
  });

  return (
    <Modal
      title={coupon ? `Edit ${coupon.code}` : 'New coupon'}
      wide
      onClose={onClose}
      onSubmit={() => save.mutate()}
      submitting={save.isPending}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Code">
          <Input required minLength={2} maxLength={40} className="uppercase" {...bind('code')} />
        </Field>
        <Field label="Description (optional)">
          <Input maxLength={300} {...bind('description')} />
        </Field>
        <Field label="Benefit">
          <Select
            {...bind('type')}
            options={[
              { value: 'percentage', label: 'Percentage off' },
              { value: 'fixed', label: 'Fixed amount off' },
              { value: 'free_shipping', label: 'Free delivery' },
            ]}
          />
        </Field>
        {form.type !== 'free_shipping' ? (
          <Field label={form.type === 'percentage' ? 'Percentage' : 'Amount'}>
            <Input
              type="number"
              required
              min={0.01}
              max={form.type === 'percentage' ? 100 : undefined}
              step="0.01"
              {...bind('value')}
            />
          </Field>
        ) : null}
        <Field label="Minimum order (optional)">
          <Input type="number" min={0} step="0.01" {...bind('minOrderAmount')} />
        </Field>
        {form.type === 'percentage' ? (
          <Field label="Largest discount (optional)">
            <Input type="number" min={0.01} step="0.01" {...bind('maxDiscountAmount')} />
          </Field>
        ) : null}
        <Field label="Total uses (optional)" hint="Empty means no limit.">
          <Input type="number" min={1} step={1} {...bind('usageLimit')} />
        </Field>
        <Field label="Uses per customer (optional)" hint="Empty means no limit.">
          <Input type="number" min={1} step={1} {...bind('perCustomerLimit')} />
        </Field>
        <Field label="Starts (optional)">
          <Input type="datetime-local" {...bind('startsAt')} />
        </Field>
        <Field label="Ends (optional)">
          <Input type="datetime-local" min={form.startsAt || undefined} {...bind('endsAt')} />
        </Field>
      </div>
      <Checkbox label="Customers can use it" checked={isActive} onChange={setIsActive} />
    </Modal>
  );
}
