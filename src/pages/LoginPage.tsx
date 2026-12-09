import { Lock, Mail, Store } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { ApiClientError, resolveMediaUrl } from '../lib/api';
import { useAuthStore } from '../stores/authStore';
import { useThemeStore } from '../stores/themeStore';

export function LoginPage() {
  const { user, login } = useAuthStore();
  const { store, theme, mode } = useThemeStore();

  const [email, setEmail] = useState('admin@ecom.local');
  const [password, setPassword] = useState('Admin@123456');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) {
    return <Navigate to="/" replace />;
  }

  const logoUrl =
    mode === 'dark'
      ? theme?.branding.logoDarkUrl || theme?.branding.logoLightUrl
      : theme?.branding.logoLightUrl;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to sign in');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--color-background)] px-4">
      <div className="w-full max-w-md rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8 shadow-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          {logoUrl ? (
            <img
              src={resolveMediaUrl(logoUrl)}
              alt={store?.name || 'Store Logo'}
              className="mb-3 h-12 w-12 rounded-[var(--radius-md)] object-contain"
            />
          ) : (
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] text-[var(--color-primary-foreground)]">
              <Store className="h-6 w-6" />
            </div>
          )}
          <h1 className="text-xl font-bold text-[var(--color-text)]">
            {store?.name || 'E-Commerce Admin'}
          </h1>
          <p className="mt-1 text-sm text-[var(--color-text-muted)]">
            {store?.tagline || 'Sign in to manage your store'}
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-[var(--radius-sm)] border border-[var(--color-error)]/30 bg-[var(--color-error)]/10 px-3 py-2 text-sm text-[var(--color-error)]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium">Email</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[var(--color-text-muted)]" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-background)] py-2 pr-3 pl-9 text-sm outline-none focus:border-[var(--color-primary)]"
                placeholder="admin@ecom.local"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Password</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[var(--color-text-muted)]" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-background)] py-2 pr-3 pl-9 text-sm outline-none focus:border-[var(--color-primary)]"
                placeholder="••••••••"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-[var(--radius-sm)] bg-[var(--color-primary)] py-2.5 text-sm font-semibold text-[var(--color-primary-foreground)] transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
