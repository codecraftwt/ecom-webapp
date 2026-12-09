const API_ORIGIN = import.meta.env.VITE_API_ORIGIN || 'http://localhost:5000';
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

async function tryRefresh(): Promise<string | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    if (!res.ok) return null;
    const json = await res.json();
    const newAccessToken = json?.data?.accessToken as string | undefined;
    if (newAccessToken) {
      onTokensRefreshed(newAccessToken);
      return newAccessToken;
    }
    return null;
  } catch {
    return null;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { skipAuthRefresh?: boolean } = {},
): Promise<T> {
  const { skipAuthRefresh, headers: customHeaders, ...rest } = options;
  const token = getAccessToken();

  const headers = new Headers(customHeaders);
  if (!(rest.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let res = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers,
    credentials: 'include',
  });

  if (res.status === 401 && !skipAuthRefresh) {
    const refreshed = await tryRefresh();
    if (refreshed) {
      headers.set('Authorization', `Bearer ${refreshed}`);
      res = await fetch(`${API_BASE_URL}${path}`, {
        ...rest,
        headers,
        credentials: 'include',
      });
    } else {
      onAuthFailure();
    }
  }

  const json = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiClientError(
      res.status,
      json?.error?.message || res.statusText || 'Request failed',
      json?.error?.code || 'ERROR',
    );
  }

  return json as T;
}
