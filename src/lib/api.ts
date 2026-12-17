import type { AuthUser } from '../types/platform';

const API_ORIGIN = import.meta.env.VITE_API_ORIGIN || 'https://ecom-api-ashen.vercel.app';
export const API_BASE_URL = `${API_ORIGIN}/api/v1`;

export function resolveMediaUrl(url?: string): string {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `${API_ORIGIN}${url}`;
}

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, message: string, code = 'ERROR') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

let getAccessToken: () => string | null = () => null;
let onTokensRefreshed: (accessToken: string) => void = () => {};
let onAuthFailure: () => void = () => {};

export function configureApiAuth(handlers: {
  getAccessToken: () => string | null;
  onTokensRefreshed: (accessToken: string) => void;
  onAuthFailure: () => void;
}) {
  getAccessToken = handlers.getAccessToken;
  onTokensRefreshed = handlers.onTokensRefreshed;
  onAuthFailure = handlers.onAuthFailure;
}

export interface Session {
  accessToken: string;
  refreshToken?: string;
  user: AuthUser;
}

const REFRESH_STORAGE_KEY = 'em_refresh_token';

export function getStoredRefreshToken(): string | null {
  try {
    return localStorage.getItem(REFRESH_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredRefreshToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(REFRESH_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(REFRESH_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota/privacy mode errors
  }
}

async function requestSession(): Promise<Session | null> {
  // A dropped connection rejects here. Only an answer from the server may end the session.
  const storedRefreshToken = getStoredRefreshToken();
  const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(storedRefreshToken ? { refreshToken: storedRefreshToken } : {}),
  });
  if (res.status >= 500 || res.status === 429) {
    throw new ApiClientError(res.status, 'The server is having trouble. Try again in a moment.');
  }
  const json = res.ok ? await res.json() : null;
  if (!json?.data?.accessToken) {
    if (res.status === 401) setStoredRefreshToken(null);
    return null;
  }
  if (json.data.refreshToken) {
    setStoredRefreshToken(json.data.refreshToken);
  }
  return json.data as Session;
}

let refreshInFlight: Promise<Session | null> | null = null;

/**
 * Refresh tokens are single-use, so requests that expire together must share one refresh;
 * a second attempt with the spent token would sign the user out everywhere.
 */
export function refreshSession(): Promise<Session | null> {
  refreshInFlight ??= requestSession()
    .then((session) => {
      if (session) onTokensRefreshed(session.accessToken);
      return session;
    })
    .finally(() => {
      refreshInFlight = null;
    });
  return refreshInFlight;
}

async function send(
  path: string,
  options: RequestInit & { skipAuthRefresh?: boolean } = {},
): Promise<Response> {
  const { skipAuthRefresh, headers: customHeaders, ...rest } = options;
  const token = getAccessToken();

  const headers = new Headers(customHeaders);
  if (!(rest.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const request = () =>
    fetch(`${API_BASE_URL}${path}`, { ...rest, headers, credentials: 'include' });
  let res = await request();

  if (res.status === 401 && !skipAuthRefresh) {
    const session = await refreshSession();
    if (session) {
      headers.set('Authorization', `Bearer ${session.accessToken}`);
      res = await request();
    } else {
      onAuthFailure();
    }
  }

  if (!res.ok) {
    const json = await res.json().catch(() => null);
    throw new ApiClientError(
      res.status,
      json?.error?.message || res.statusText || 'Request failed',
      json?.error?.code || 'ERROR',
    );
  }
  return res;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { skipAuthRefresh?: boolean } = {},
): Promise<T> {
  const res = await send(path, options);
  return (await res.json().catch(() => null)) as T;
}

/** The `data` part of a read. */
export async function apiGet<T>(path: string): Promise<T> {
  return (await apiFetch<{ data: T }>(path)).data;
}

/** The `data` part of a write. */
export async function apiSend<T = unknown>(
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  path: string,
  body?: unknown,
): Promise<T> {
  const res = await apiFetch<{ data: T }>(path, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return res.data;
}

export async function uploadImage(file: File): Promise<string> {
  const body = new FormData();
  body.append('file', file);
  const res = await apiFetch<{ data: { url: string } }>('/media/upload', { method: 'POST', body });
  return res.data.url;
}

/** Downloads need the Authorization header, so a plain link can't be used. */
export async function downloadFile(path: string, filename: string): Promise<void> {
  const res = await send(path);
  const url = URL.createObjectURL(await res.blob());
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export function errorMessage(err: unknown): string {
  return err instanceof ApiClientError
    ? err.message
    : "Can't reach the server. Check the connection and try again.";
}
