import { Check, Save, Upload } from 'lucide-react';
import { type ChangeEvent, type FormEvent, useEffect, useState } from 'react';
import { apiFetch, resolveMediaUrl } from '../lib/api';
import { useThemeStore } from '../stores/themeStore';
import type { StoreConfig, StoreTheme, ThemeColorTokens } from '../types/platform';

const EDITABLE_COLOR_KEYS: Array<{ key: keyof ThemeColorTokens; label: string }> = [
  { key: 'primary', label: 'Primary' },
  { key: 'primaryForeground', label: 'Primary Text' },
  { key: 'secondary', label: 'Secondary' },
  { key: 'accent', label: 'Accent' },
  { key: 'background', label: 'Background' },
  { key: 'surface', label: 'Surface / Card' },
  { key: 'text', label: 'Text' },
  { key: 'textMuted', label: 'Muted Text' },
  { key: 'border', label: 'Border' },
];

export function ThemeStudioPage() {
  const { store, theme, mode, setTheme, setStore, applyThemeToDom } = useThemeStore();

  const [storeName, setStoreName] = useState(store?.name || '');
  const [tagline, setTagline] = useState(store?.tagline || '');
  const [draftTheme, setDraftTheme] = useState<StoreTheme | null>(theme);
  const [editingMode, setEditingMode] = useState<'light' | 'dark'>(mode);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    if (store) {
      setStoreName(store.name);
      setTagline(store.tagline || '');
    }
    if (theme) {
      setDraftTheme(structuredClone(theme));
    }
  }, [store, theme]);

  if (!draftTheme) {
    return <div className="text-sm text-[var(--color-text-muted)]">Loading theme...</div>;
  }

  function updateColor(key: keyof ThemeColorTokens, value: string) {
    if (!draftTheme) return;
    const next: StoreTheme = {
      ...draftTheme,
      colors: {
        ...draftTheme.colors,
        [editingMode]: {
          ...draftTheme.colors[editingMode],
          [key]: value,
        },
      },
    };
    setDraftTheme(next);
    if (editingMode === mode) {
      applyThemeToDom(next, mode);
    }
  }

  async function handleLogoUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !draftTheme) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await apiFetch<{ success: boolean; data: { url: string } }>('/media/upload', {
        method: 'POST',
        body: formData,
      });

      const next: StoreTheme = {
        ...draftTheme,
        branding: {
          ...draftTheme.branding,
          logoLightUrl: res.data.url,
          logoDarkUrl: res.data.url,
        },
      };
      setDraftTheme(next);
    } finally {
      setUploading(false);
    }
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!draftTheme) return;

    setSaving(true);
    setSavedBanner(false);
    try {
      const [themeRes, storeRes] = await Promise.all([
        apiFetch<{ success: boolean; data: StoreTheme }>('/config/theme', {
          method: 'PATCH',
          body: JSON.stringify({
            branding: draftTheme.branding,
            colors: draftTheme.colors,
            typography: draftTheme.typography,
            defaultMode: draftTheme.defaultMode,
          }),
        }),
        apiFetch<{ success: boolean; data: StoreConfig }>('/config/store', {
          method: 'PATCH',
          body: JSON.stringify({
            name: storeName,
            tagline,
          }),
        }),
      ]);

      setTheme(themeRes.data);
      setStore(storeRes.data);
      setSavedBanner(true);
    } finally {
      setSaving(false);
    }
  }

  const activeColors = draftTheme.colors[editingMode];

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">White-Label Theme Studio</h1>
          <p className="text-sm text-[var(--color-text-muted)]">
            Customize store branding, logos, and color tokens for Web and Mobile.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-[var(--radius-sm)] bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-[var(--color-primary-foreground)] disabled:opacity-60"
        >
          {savedBanner ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
          <span>{saving ? 'Saving...' : savedBanner ? 'Saved!' : 'Save Changes'}</span>
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Branding Card */}
        <div className="space-y-4 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
          <h2 className="text-base font-semibold">Store Branding</h2>

          <div>
            <label className="mb-1 block text-sm font-medium">Store Name</label>
            <input
              type="text"
              required
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">Tagline</label>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">Typography Preset (Web & Mobile)</label>
            <select
              value={draftTheme.typography.fontFamily}
              onChange={(e) => {
                const fontFamily = e.target.value;
                const next: StoreTheme = {
                  ...draftTheme,
                  typography: { fontFamily, headingFontFamily: fontFamily },
                };
                setDraftTheme(next);
                applyThemeToDom(next, mode);
              }}
              className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm"
            >
              <option value="Poppins, system-ui, sans-serif">Poppins (Default)</option>
              <option value="Montserrat, system-ui, sans-serif">Montserrat</option>
              <option value="Rubik, system-ui, sans-serif">Rubik</option>
              <option value="Intrepid, system-ui, sans-serif">Intrepid</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Store Logo (Stored in MongoDB GridFS)</label>
            <div className="flex items-center gap-4">
              {draftTheme.branding.logoLightUrl && (
                <img
                  src={resolveMediaUrl(draftTheme.branding.logoLightUrl)}
                  alt="Logo preview"
                  className="h-12 w-12 rounded-[var(--radius-sm)] border border-[var(--color-border)] object-contain p-1"
                />
              )}
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--color-border)] px-3 py-2 text-sm hover:bg-[var(--color-background)]">
                <Upload className="h-4 w-4" />
                <span>{uploading ? 'Uploading...' : 'Upload Logo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Color Tokens Card */}
        <div className="space-y-4 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Color Tokens</h2>
            <div className="flex rounded-[var(--radius-sm)] border border-[var(--color-border)] p-0.5 text-xs">
              {(['light', 'dark'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setEditingMode(m)}
                  className={`rounded px-2.5 py-1 capitalize ${
                    editingMode === m
                      ? 'bg-[var(--color-primary)] text-[var(--color-primary-foreground)]'
                      : 'text-[var(--color-text-muted)]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {EDITABLE_COLOR_KEYS.map(({ key, label }) => (
              <label
                key={key}
                className="flex items-center justify-between rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-background)] px-2.5 py-2 text-xs"
              >
                <span className="truncate pr-2">{label}</span>
                <input
                  type="color"
                  value={activeColors[key]}
                  onChange={(e) => updateColor(key, e.target.value)}
                  className="h-6 w-8 cursor-pointer border-0 bg-transparent p-0"
                />
              </label>
            ))}
          </div>
        </div>
      </div>
    </form>
  );
}
