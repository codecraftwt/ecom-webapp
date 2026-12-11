import { create } from 'zustand';
import { apiFetch } from '../lib/api';
import type { BootstrapPayload, StoreConfig, StoreTheme } from '../types/platform';

type ColorMode = 'light' | 'dark';

interface ThemeState {
  store: StoreConfig | null;
  theme: StoreTheme | null;
  mode: ColorMode;
  isLoaded: boolean;
  loadBootstrap: () => Promise<void>;
  setMode: (mode: ColorMode) => void;
  toggleMode: () => void;
  setTheme: (theme: StoreTheme) => void;
  setStore: (store: StoreConfig) => void;
  applyThemeToDom: (overrideTheme?: StoreTheme, overrideMode?: ColorMode) => void;
}

const MODE_STORAGE_KEY = 'emweb_theme_mode';

function resolveInitialMode(defaultMode?: 'light' | 'dark' | 'system'): ColorMode {
  const saved = localStorage.getItem(MODE_STORAGE_KEY);
  if (saved === 'light' || saved === 'dark') return saved;
  if (defaultMode === 'dark') return 'dark';
  if (defaultMode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  store: null,
  theme: null,
  mode: (localStorage.getItem(MODE_STORAGE_KEY) as ColorMode) || 'light',
  isLoaded: false,

  loadBootstrap: async () => {
    try {
      const res = await apiFetch<{ success: boolean; data: BootstrapPayload }>('/config/bootstrap', {
        skipAuthRefresh: true,
      });
      const mode = resolveInitialMode(res.data.theme.defaultMode);
      set({
        store: res.data.store,
        theme: res.data.theme,
        mode,
        isLoaded: true,
      });
      get().applyThemeToDom(res.data.theme, mode);
      document.title = `${res.data.store.name} — Admin`;
    } catch {
      set({ isLoaded: true });
    }
  },

  setMode: (mode) => {
    localStorage.setItem(MODE_STORAGE_KEY, mode);
    set({ mode });
    get().applyThemeToDom(undefined, mode);
  },

  toggleMode: () => {
    const next: ColorMode = get().mode === 'light' ? 'dark' : 'light';
    get().setMode(next);
  },

  setTheme: (theme) => {
    set({ theme });
    get().applyThemeToDom(theme);
  },

  setStore: (store) => {
    set({ store });
    document.title = `${store.name} — Admin`;
  },

  applyThemeToDom: (overrideTheme, overrideMode) => {
    const theme = overrideTheme ?? get().theme;
    const mode = overrideMode ?? get().mode;
    if (!theme) return;

    const tokens = mode === 'dark' ? theme.colors.dark : theme.colors.light;
    const root = document.documentElement;

    root.style.setProperty('--color-primary', tokens.primary);
    root.style.setProperty('--color-primary-foreground', tokens.primaryForeground);
    root.style.setProperty('--color-secondary', tokens.secondary);
    root.style.setProperty('--color-accent', tokens.accent);
    root.style.setProperty('--color-background', tokens.background);
    root.style.setProperty('--color-surface', tokens.surface);
    root.style.setProperty('--color-text', tokens.text);
    root.style.setProperty('--color-text-muted', tokens.textMuted);
    root.style.setProperty('--color-border', tokens.border);
    root.style.setProperty('--color-success', tokens.success);
    root.style.setProperty('--color-warning', tokens.warning);
    root.style.setProperty('--color-error', tokens.error);

    root.style.setProperty('--radius-sm', theme.radius.sm);
    root.style.setProperty('--radius-md', theme.radius.md);
    root.style.setProperty('--radius-lg', theme.radius.lg);
    root.style.setProperty('--font-sans', theme.typography.fontFamily);
    root.style.setProperty('--font-heading', theme.typography.headingFontFamily);
    root.style.colorScheme = mode;
    root.dataset.mode = mode;
  },
}));
