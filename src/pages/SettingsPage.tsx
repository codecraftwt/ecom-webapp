import { type FormEvent, useState } from 'react';
import { Button, Card, Checkbox, Field, Input, LoadState, PageHeader } from '../components/ui';
import { useAction } from '../hooks/useData';
import { apiSend } from '../lib/api';
import { useThemeStore } from '../stores/themeStore';
import type { StoreConfig } from '../types/platform';

interface FlagInfo {
  key: keyof StoreConfig['featureFlags'];
  label: string;
  hint: string;
}

const ONLINE_HINT = 'Verified automatically via Razorpay checkout & webhooks.';
const PAYMENT_FLAGS: FlagInfo[] = [
  { key: 'codEnabled', label: 'Cash on delivery', hint: 'Recorded as paid on delivery.' },
  { key: 'razorpayEnabled', label: 'Razorpay', hint: ONLINE_HINT },
];
const FEATURE_FLAGS: FlagInfo[] = [
  { key: 'reviews', label: 'Product reviews', hint: 'Customers can review what was delivered.' },
  { key: 'coupons', label: 'Coupons', hint: 'Customers can enter a code at checkout.' },
  {
    key: 'inventoryAlerts',
    label: 'Low-stock alerts',
    hint: 'Staff are notified when stock runs low.',
  },
];
const TIMEZONES = Intl.supportedValuesOf('timeZone');

export function SettingsPage() {
  const store = useThemeStore((s) => s.store);
  return store ? <SettingsForm store={store} /> : <LoadState />;
}

function SettingsForm({ store }: { store: StoreConfig }) {
  const setStore = useThemeStore((s) => s.setStore);
  const [form, setForm] = useState({
    name: store.name,
    tagline: store.tagline ?? '',
    supportEmail: store.supportEmail ?? '',
    supportPhone: store.supportPhone ?? '',
    currency: store.currency,
    currencySymbol: store.currencySymbol,
    locale: store.locale,
    timezone: store.timezone,
    ratePercent: String(store.taxConfig.ratePercent),
    flatFee: String(store.shippingConfig?.flatFee ?? 0),
    freeAbove: String(store.shippingConfig?.freeAbove ?? 0),
  });
  const [taxEnabled, setTaxEnabled] = useState(store.taxConfig.enabled);
  const [pricesIncludeTax, setPricesIncludeTax] = useState(store.taxConfig.pricesIncludeTax);
  const [flags, setFlags] = useState(store.featureFlags);
  const [razorpayKeyId, setRazorpayKeyId] = useState(store.paymentConfig?.razorpayKeyId ?? '');
  const bind = (key: keyof typeof form) => ({
    value: form[key],
    onChange: (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value }),
  });

  const save = useAction({
    run: () => {
      const { ratePercent, flatFee, freeAbove, ...profile } = form;
      return apiSend<StoreConfig>('PATCH', '/config/store', {
        ...profile,
        currency: profile.currency.toUpperCase(),
        featureFlags: flags,
        paymentConfig: { razorpayKeyId: razorpayKeyId.trim() },
        taxConfig: { enabled: taxEnabled, ratePercent: Number(ratePercent), pricesIncludeTax },
        shippingConfig: { flatFee: Number(flatFee), freeAbove: Number(freeAbove) },
      });
    },
    success: 'Settings saved',
    refresh: ['dashboard', 'reports'],
    onDone: setStore,
  });

  const flagList = (items: FlagInfo[]) => (
    <div className="space-y-3">
      {items.map((f) => (
        <Checkbox
          key={f.key}
          label={f.label}
          hint={f.hint}
          checked={flags[f.key]}
          onChange={(on) => setFlags({ ...flags, [f.key]: on })}
        />
      ))}
    </div>
  );

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    save.mutate();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <PageHeader title="Settings" description="These apply to the app and the admin panel.">
        <Button type="submit" variant="primary" loading={save.isPending}>
          Save settings
        </Button>
      </PageHeader>
      <div className="grid items-start gap-3 lg:grid-cols-2">
        <Card title="Store">
          <div className="space-y-3">
            <Field label="Name">
              <Input required minLength={2} maxLength={100} {...bind('name')} />
            </Field>
            <Field label="Tagline">
              <Input maxLength={160} {...bind('tagline')} />
            </Field>
            <Field label="Support email">
              <Input type="email" {...bind('supportEmail')} />
            </Field>
            <Field label="Support phone">
              <Input type="tel" maxLength={30} {...bind('supportPhone')} />
            </Field>
          </div>
        </Card>

        <Card title="Currency and region">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Currency code">
              <Input required minLength={3} maxLength={3} className="uppercase" {...bind('currency')} />
            </Field>
            <Field label="Symbol">
              <Input required maxLength={5} {...bind('currencySymbol')} />
            </Field>
            <Field label="Number format" hint="For example en-IN or en-US.">
              <Input required pattern="[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})*" {...bind('locale')} />
            </Field>
            <Field label="Timezone" hint="Days in reports follow it.">
              <Input required list="timezones" {...bind('timezone')} />
              <datalist id="timezones">
                {TIMEZONES.map((t) => (
                  <option key={t} value={t} />
                ))}
              </datalist>
            </Field>
          </div>
        </Card>

        <Card title="Delivery">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Delivery fee" hint="0 means delivery is free.">
              <Input type="number" required min={0} step="0.01" {...bind('flatFee')} />
            </Field>
            <Field label="Free from" hint="Order value after discounts. 0 turns this off.">
              <Input type="number" required min={0} step="0.01" {...bind('freeAbove')} />
            </Field>
          </div>
        </Card>

        <Card title="Tax">
          <div className="space-y-3">
            <Checkbox label="Charge tax" checked={taxEnabled} onChange={setTaxEnabled} />
            {taxEnabled ? (
              <>
                <Field label="Rate in percent">
                  <Input
                    type="number"
                    required
                    min={0}
                    max={100}
                    step="0.01"
                    {...bind('ratePercent')}
                  />
                </Field>
                <Checkbox
                  label="Product prices already include tax"
                  hint="Otherwise tax is added at checkout."
                  checked={pricesIncludeTax}
                  onChange={setPricesIncludeTax}
                />
              </>
            ) : null}
          </div>
        </Card>

        <Card title="Payment methods in the app">
          <div className="space-y-4">
            {flagList(PAYMENT_FLAGS)}
            <Field
              label="Razorpay Key ID"
              hint="Public key (e.g. rzp_test_...). Key Secret & Webhook Secret stay in emapi .env."
            >
              <Input
                value={razorpayKeyId}
                onChange={(e) => setRazorpayKeyId(e.target.value)}
                placeholder="rzp_test_..."
              />
            </Field>
          </div>
        </Card>
        <Card title="Features">{flagList(FEATURE_FLAGS)}</Card>
      </div>
    </form>
  );
}
