import { Check, Save } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { apiFetch } from '../lib/api';
import { useThemeStore } from '../stores/themeStore';
import type { StoreConfig } from '../types/platform';

export function SettingsPage() {
  const { store, setStore } = useThemeStore();

  const [currency, setCurrency] = useState(store?.currency || 'INR');
  const [currencySymbol, setCurrencySymbol] = useState(store?.currencySymbol || '₹');
  const [timezone, setTimezone] = useState(store?.timezone || 'Asia/Kolkata');
  const [taxEnabled, setTaxEnabled] = useState(store?.taxConfig.enabled ?? false);
  const [taxRate, setTaxRate] = useState(store?.taxConfig.ratePercent ?? 0);
  const [flags, setFlags] = useState(
    store?.featureFlags ?? {
      reviews: true,
      coupons: true,
      inventoryAlerts: true,
      codEnabled: true,
      stripeEnabled: false,
      razorpayEnabled: false,
    },
  );
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      const res = await apiFetch<{ success: boolean; data: StoreConfig }>('/config/store', {
        method: 'PATCH',
        body: JSON.stringify({
          currency,
          currencySymbol,
          timezone,
          featureFlags: flags,
          taxConfig: {
            enabled: taxEnabled,
            ratePercent: Number(taxRate) || 0,
            pricesIncludeTax: store?.taxConfig.pricesIncludeTax ?? false,
          },
        }),
      });
      setStore(res.data);
      setSaved(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Store Settings</h1>
          <p className="text-sm text-[var(--color-text-muted)]">
            Configure currency, taxes, payment adapters, and enabled modules.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-[var(--radius-sm)] bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-[var(--color-primary-foreground)]"
        >
          {saved ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
          <span>{saving ? 'Saving...' : saved ? 'Saved!' : 'Save Settings'}</span>
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
          <h2 className="text-base font-semibold">Localization & Tax</h2>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-sm font-medium">Currency (ISO)</label>
              <input
                type="text"
                maxLength={3}
                value={currency}
                onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Symbol</label>
              <input
                type="text"
                maxLength={5}
                value={currencySymbol}
                onChange={(e) => setCurrencySymbol(e.target.value)}
                className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">Timezone</label>
            <input
              type="text"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm"
            />
          </div>

          <div className="flex items-center justify-between border-t border-[var(--color-border)] pt-4">
            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={taxEnabled}
                onChange={(e) => setTaxEnabled(e.target.checked)}
              />
              <span>Enable Tax Calculation</span>
            </label>
            <input
              type="number"
              min={0}
              max={100}
              step="0.1"
              value={taxRate}
              onChange={(e) => setTaxRate(Number(e.target.value))}
              className="w-24 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-background)] px-2.5 py-1.5 text-sm"
            />
          </div>
        </div>

        <div className="space-y-3 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
          <h2 className="text-base font-semibold">Feature Flags & Payment Gateways</h2>

          {Object.entries(flags).map(([key, enabled]) => (
            <label
              key={key}
              className="flex cursor-pointer items-center justify-between rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2.5 text-sm"
            >
              <span className="font-medium">{key}</span>
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) =>
                  setFlags((prev) => ({
                    ...prev,
                    [key]: e.target.checked,
                  }))
                }
              />
            </label>
          ))}
        </div>
      </div>
    </form>
  );
}
