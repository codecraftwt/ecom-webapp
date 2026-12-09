import { create } from 'zustand';
import { apiFetch, configureApiAuth } from '../lib/api';
import type { AuthUser } from '../types/platform';

interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  isInitialized: boolean;
  initSession: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  hasPermission: (permission: string) => boolean;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  accessToken: null,
  isInitialized: false,

  initSession: async () => {
    try {
      const res = await apiFetch<{
        success: boolean;
        data: { accessToken: string; user: AuthUser };
      }>('/auth/refresh', {
        method: 'POST',
        body: JSON.stringify({}),
        skipAuthRefresh: true,
      });
      set({
        accessToken: res.data.accessToken,
        user: res.data.user,
        isInitialized: true,
      });
    } catch {
      set({ accessToken: null, user: null, isInitialized: true });
    }
  },

  login: async (email, password) => {
    const res = await apiFetch<{
      success: boolean;
      data: { accessToken: string; user: AuthUser };
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
      skipAuthRefresh: true,
    });
    set({
      accessToken: res.data.accessToken,
      user: res.data.user,
      isInitialized: true,
    });
  },

  logout: async () => {
    try {
      await apiFetch('/auth/logout', {
        method: 'POST',
        body: JSON.stringify({}),
        skipAuthRefresh: true,
      });
    } finally {
      set({ accessToken: null, user: null });
    }
  },

  hasPermission: (permission) => {
    const perms = get().user?.role.permissions ?? [];
    return perms.includes('*') || perms.includes(permission);
  },
}));

configureApiAuth({
  getAccessToken: () => useAuthStore.getState().accessToken,
  onTokensRefreshed: (accessToken) => useAuthStore.setState({ accessToken }),
  onAuthFailure: () => useAuthStore.setState({ accessToken: null, user: null }),
});
