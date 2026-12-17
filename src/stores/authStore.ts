import { create } from 'zustand';
import {
  ApiClientError,
  apiFetch,
  configureApiAuth,
  getStoredRefreshToken,
  refreshSession,
  setStoredRefreshToken,
} from '../lib/api';
import type { AuthUser } from '../types/platform';

interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  isInitialized: boolean;
  initSession: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  /** Fetches the account again, so a role an admin just changed applies without signing in. */
  reloadUser: () => Promise<void>;
  /** Forgets the session here without asking the API, for when it has already been ended. */
  endSession: () => void;
  hasPermission: (permission: string) => boolean;
}

// Shoppers have accounts on the same API, but nothing here is for them.
const SHOPPER_PERMISSIONS = ['storefront:read', 'cart:write', 'orders:own'];
const isStaff = (user: AuthUser) =>
  user.role.permissions.some((p) => !SHOPPER_PERMISSIONS.includes(p));

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  accessToken: null,
  isInitialized: false,

  initSession: async () => {
    try {
      const found = await refreshSession();
      const session = found && isStaff(found.user) ? found : null;
      set({
        accessToken: session?.accessToken ?? null,
        user: session?.user ?? null,
        isInitialized: true,
      });
    } catch {
      set({ accessToken: null, user: null, isInitialized: true });
    }
  },

  login: async (email, password) => {
    const res = await apiFetch<{
      success: boolean;
      data: { accessToken: string; refreshToken?: string; user: AuthUser };
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
      skipAuthRefresh: true,
    });
    if (!isStaff(res.data.user)) {
      await get().logout().catch(() => undefined);
      throw new ApiClientError(403, 'This is a customer account. Use the shopping app instead.');
    }
    setStoredRefreshToken(res.data.refreshToken ?? null);
    set({
      accessToken: res.data.accessToken,
      user: res.data.user,
      isInitialized: true,
    });
  },

  logout: async () => {
    const refreshToken = getStoredRefreshToken();
    try {
      await apiFetch('/auth/logout', {
        method: 'POST',
        body: JSON.stringify(refreshToken ? { refreshToken } : {}),
        skipAuthRefresh: true,
      });
    } finally {
      setStoredRefreshToken(null);
      set({ accessToken: null, user: null });
    }
  },

  reloadUser: async () => {
    if (!get().accessToken) return;
    try {
      const res = await apiFetch<{ success: boolean; data: { user: AuthUser } }>('/auth/me');
      const user = res.data.user;
      set({ user: isStaff(user) ? user : null, ...(isStaff(user) ? {} : { accessToken: null }) });
    } catch (err) {
      // A failed refresh has already signed the person out; anything else is a blip to ignore.
      if (err instanceof ApiClientError && err.status === 401) get().endSession();
    }
  },

  endSession: () => {
    setStoredRefreshToken(null);
    set({ accessToken: null, user: null });
  },

  hasPermission: (permission) => {
    const perms = get().user?.role.permissions ?? [];
    return perms.includes('*') || perms.includes(permission);
  },
}));

configureApiAuth({
  getAccessToken: () => useAuthStore.getState().accessToken,
  onTokensRefreshed: (accessToken) => useAuthStore.setState({ accessToken }),
  onAuthFailure: () => {
    setStoredRefreshToken(null);
    useAuthStore.setState({ accessToken: null, user: null });
  },
});
