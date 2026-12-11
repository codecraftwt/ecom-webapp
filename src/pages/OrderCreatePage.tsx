import { Trash2 } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AddressFields } from '../components/AddressFields';
import { CustomerModal } from '../components/CustomerModal';
import { SearchPicker } from '../components/SearchPicker';
import { Thumb } from '../components/StatusBadges';
import {
  Button,
  Card,
  Field,
  IconButton,
  Input,
  PageHeader,
  Select,
  Textarea,
} from '../components/ui';
import { useAction, useResource } from '../hooks/useData';
import { apiSend } from '../lib/api';
import { formatMoney, optionalNumber } from '../lib/format';
import { ORDER_KEYS, PAYMENT_METHOD_OPTIONS } from '../lib/orders';
import { useAuthStore } from '../stores/authStore';
import { toast } from '../stores/feedbackStore';
import type { Address, Customer, Order, Product } from '../types/platform';

interface Line {
  product: Product;
  sku: string;
  quantity: number;
}

const EMPTY_ADDRESS: Address = {
  name: '',
  phone: '',
  line1: '',
  line2: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'India',
};

/** Saved addresses also carry a label and a default mark, which orders don't have. */
function addressOf(customer: Customer, saved?: Address): Address {
  const source = saved ?? { ...EMPTY_ADDRESS, name: customer.name, phone: customer.phone };
  return {
    name: source.name || customer.name,
    phone: source.phone || customer.phone || '',
    line1: source.line1,
    line2: source.line2 ?? '',
    city: source.city,
    state: source.state,
    postalCode: source.postalCode,
    country: source.country,
  };
}

const variantOf = (line: Line) => line.product.variants.find((v) => v.sku === line.sku)!;

export function OrderCreatePage() {
  const [search] = useSearchParams();
  const customerId = search.get('customerId');
  const { hasPermission } = useAuthStore();
  const { data } = useResource<{ customer: Customer }>(
    ['customers', customerId],
    `/customers/${customerId}`,
    Boolean(customerId),
  );
  if (!hasPermission('customers:read') || !hasPermission('products:read')) {
    return (
      <Card title="New order">
        <p className="text-sm text-[var(--color-text-muted)]">
          Creating an order also needs access to customers and products. Ask an administrator for
          the customers:read and products:read permissions.
        </p>
      </Card>
    );
  }
  return <OrderForm key={data?.customer._id ?? 'blank'} initialCustomer={data?.customer} />;
}

function OrderForm({ initialCustomer }: { initialCustomer?: Customer }) {
  const navigate = useNavigate();
  const canAddCustomer = useAuthStore((s) => s.hasPermission('customers:write'));
  const defaultAddress = (c: Customer) =>
    addressOf(c, c.addresses.find((a) => a.isDefault) ?? c.addresses[0]);

  const [customer, setCustomer] = useState<Customer | null>(initialCustomer ?? null);
  const [address, setAddress] = useState<Address>(
    initialCustomer ? defaultAddress(initialCustomer) : EMPTY_ADDRESS,
  );
  const [lines, setLines] = useState<Line[]>([]);
  const [addingCustomer, setAddingCustomer] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [paymentStatus, setPaymentStatus] = useState('pending');
  const [couponCode, setCouponCode] = useState('');
  const [discount, setDiscount] = useState('');
  const [delivery, setDelivery] = useState('');
  const [notes, setNotes] = useState('');

  const create = useAction({
    run: (body: object) => apiSend<Order>('POST', '/orders', body),
    success: (order) => `${order.orderNumber} created`,
    refresh: [...ORDER_KEYS, 'coupons'],
    onDone: (order) => navigate(`/orders/${order._id}`, { replace: true }),
  });

  function pickCustomer(next: Customer) {
    setCustomer(next);
    setAddress(defaultAddress(next));
  }

  function addProduct(product: Product) {
    const taken = lines.filter((l) => l.product._id === product._id).map((l) => l.sku);
    const variant = product.variants.find(
      (v) => v.isActive && v.stockQty > 0 && !taken.includes(v.sku),
    );
    if (!variant) {
      toast.error(
        taken.length ? `${product.title} is already in the order` : `${product.title} is out of stock`,
      );
      return;
    }
    setLines([...lines, { product, sku: variant.sku, quantity: 1 }]);
  }

  const updateLine = (index: number, change: Partial<Line>) =>
    setLines(lines.map((l, i) => (i === index ? { ...l, ...change } : l)));

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!customer) {
      toast.error('Choose a customer');
      return;
    }
    if (lines.length === 0) {
      toast.error('Add at least one product');
      return;
    }
    create.mutate({
      customerId: customer._id,
      items: lines.map((l) => ({ productId: l.product._id, sku: l.sku, quantity: l.quantity })),
      shippingAddress: address,
      paymentMethod,
      paymentStatus,
      couponCode: couponCode.trim() || undefined,
      discountTotal: optionalNumber(discount),
      shippingTotal: optionalNumber(delivery),
      internalNotes: notes.trim() || undefined,
    });
  }

  const subtotal = lines.reduce((sum, l) => sum + variantOf(l).price * l.quantity, 0);

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-5">
        <PageHeader title="New order" description="For orders taken by phone, chat or in person.">
          <Button onClick={() => navigate(-1)}>Cancel</Button>
          <Button type="submit" variant="primary" loading={create.isPending}>
            Create order
          </Button>
        </PageHeader>

        <div className="grid items-start gap-4 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <Card title="Products">
              <SearchPicker<Product>
                path="/products?status=active"
                placeholder="Add a product by name, SKU or barcode"
                label={(p) => p.title}
                detail={(p) =>
                  `${formatMoney(p.variants[0]?.price)} · ${p.variants.reduce((n, v) => n + v.stockQty, 0)} in stock`
                }
                onPick={addProduct}
              />
              <div className="mt-3 divide-y divide-[var(--color-border)]">
                {lines.map((line, i) => {
                  const variant = variantOf(line);
                  const usedElsewhere = lines.filter((_, j) => j !== i).map((l) => l.sku);
                  return (
                    <div key={line.sku} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                      <Thumb url={line.product.images[0]} />
                      <div className="min-w-40 flex-1">
                        <div className="font-medium">{line.product.title}</div>
                        <Select
                          aria-label="Variant"
                          className="mt-1 py-1!"
                          value={line.sku}
                          onChange={(e) => updateLine(i, { sku: e.target.value, quantity: 1 })}
                          options={line.product.variants
                            .filter((v) => v.isActive && v.stockQty > 0 && !usedElsewhere.includes(v.sku))
                            .map((v) => ({
                              value: v.sku,
                              label: `${v.title} · ${formatMoney(v.price)} · ${v.stockQty} in stock`,
                            }))}
                        />
                      </div>
                      <Input
                        type="number"
                        aria-label="Quantity"
                        required
                        min={1}
                        max={variant.stockQty}
                        value={line.quantity || ''}
                        onChange={(e) => updateLine(i, { quantity: Number(e.target.value) })}
                        className="w-20!"
                      />
                      <span className="w-24 text-right font-semibold">
                        {formatMoney(variant.price * line.quantity)}
                      </span>
                      <IconButton
                        icon={Trash2}
                        label="Remove"
                        danger
                        onClick={() => setLines(lines.filter((_, j) => j !== i))}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="flex justify-between border-t border-[var(--color-border)] pt-3 text-sm">
                <span className="text-[var(--color-text-muted)]">
                  Subtotal, before discount, tax and delivery
                </span>
                <span className="font-bold">{formatMoney(subtotal)}</span>
              </div>
            </Card>

            <Card title="Delivery address">
              {customer && customer.addresses.length > 1 ? (
                <div className="mb-3 flex flex-wrap gap-2">
                  {customer.addresses.map((a, i) => (
                    <Button key={a.id ?? i} small onClick={() => setAddress(addressOf(customer, a))}>
                      {a.label}: {a.line1}
                    </Button>
                  ))}
                </div>
              ) : null}
              <AddressFields value={address} onChange={setAddress} />
            </Card>
          </div>

          <div className="space-y-4">
            <Card title="Customer">
              {customer ? (
                <div className="flex items-start justify-between gap-2 text-sm">
                  <div className="min-w-0">
                    <div className="font-medium">{customer.name}</div>
                    <div className="break-all text-[var(--color-text-muted)]">{customer.email}</div>
                  </div>
                  <Button small onClick={() => setCustomer(null)}>
                    Change
                  </Button>
                </div>
              ) : (
                <div className="space-y-2">
                  <SearchPicker<Customer>
                    path="/customers?isActive=true"
                    placeholder="Name, email or phone"
                    label={(c) => c.name}
                    detail={(c) => c.email}
                    onPick={pickCustomer}
                  />
                  {canAddCustomer ? (
                    <Button small onClick={() => setAddingCustomer(true)}>
                      New customer
                    </Button>
                  ) : null}
                </div>
              )}
            </Card>

            <Card title="Payment">
              <div className="space-y-3">
                <Field label="Method">
                  <Select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    options={PAYMENT_METHOD_OPTIONS}
                  />
                </Field>
                <Field label="Status">
                  <Select
                    value={paymentStatus}
                    onChange={(e) => setPaymentStatus(e.target.value)}
                    options={[
                      { value: 'pending', label: 'Not paid yet' },
                      { value: 'paid', label: 'Already paid' },
                    ]}
                  />
                </Field>
                <Field label="Coupon code (optional)">
                  <Input value={couponCode} onChange={(e) => setCouponCode(e.target.value.toUpperCase())} />
                </Field>
                <Field label="Extra discount (optional)">
                  <Input
                    type="number"
                    min={0}
                    max={subtotal}
                    step="0.01"
                    value={discount}
                    onChange={(e) => setDiscount(e.target.value)}
                  />
                </Field>
                <Field label="Delivery fee" hint="Leave empty to use the store's delivery fee.">
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    value={delivery}
                    onChange={(e) => setDelivery(e.target.value)}
                  />
                </Field>
              </div>
            </Card>

            <Card title="Staff notes">
              <Textarea
                aria-label="Staff notes"
                maxLength={1000}
                placeholder="Only staff can see these."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </Card>
          </div>
        </div>
      </form>
      {addingCustomer ? (
        <CustomerModal onClose={() => setAddingCustomer(false)} onSaved={pickCustomer} />
      ) : null}
    </>
  );
}
