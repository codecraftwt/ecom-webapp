import { BarChart3, Lock, Mail, Package, ShieldCheck, Store } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Button } from '../components/ui';
import { errorMessage, resolveMediaUrl } from '../lib/api';
import { useAuthStore } from '../stores/authStore';
import { useThemeStore } from '../stores/themeStore';

const HIGHLIGHTS = [
  { icon: BarChart3, text: 'Live sales, reports and stock at a glance' },
  { icon: Package, text: 'Orders, products and customers in one place' },
  { icon: ShieldCheck, text: 'Roles and an audit trail for every change' },
];

const INPUT =
  'h-11 w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] pr-3 pl-10 text-sm shadow-[var(--shadow-xs)] transition-[border-color,box-shadow]';

export function LoginPage() {
  const { user, login } = useAuthStore();
  const { store, theme } = useThemeStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) {
    return <Navigate to="/" replace />;
  }

  const logoUrl = theme?.branding.logoDarkUrl || theme?.branding.logoLightUrl;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen bg-[var(--color-canvas)] lg:grid-cols-[1.05fr_1fr]">
      <aside
        style={{ background: 'var(--gradient-brand)' }}
        className="relative hidden overflow-hidden p-12 text-white lg:flex lg:flex-col lg:justify-between"
      >
        <div
          aria-hidden
          className="pointer-events-none absolute -top-32 -left-24 h-96 w-96 rounded-full bg-white/10 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -bottom-40 h-[28rem] w-[28rem] rounded-full bg-[#0a0e1c]/25 blur-3xl"
        />
        <div className="relative flex items-center gap-3">
          {logoUrl ? (
            <img
              src={resolveMediaUrl(logoUrl)}
              alt=""
              className="h-11 w-11 rounded-[var(--radius-md)] bg-white/15 object-contain p-1 ring-1 ring-white/25"
            />
          ) : (
            <span className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-md)] bg-white/15 ring-1 ring-white/25">
              <Store className="h-5 w-5" />
            </span>
          )}
          <span className="text-lg font-bold tracking-tight">{store?.name || 'Store'}</span>
        </div>

        <div className="relative max-w-md">
          <h2 className="text-4xl leading-tight font-bold tracking-tight">
            Run your whole store from one place.
          </h2>
          <ul className="mt-8 space-y-4">
            {HIGHLIGHTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-white/90">
                <span className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] bg-white/15 ring-1 ring-white/20">
                  <Icon className="h-4 w-4" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-white/60">
          {store?.tagline || 'Admin console'}
        </p>
      </aside>

      <main className="flex items-center justify-center px-4 py-12">
        <div className="animate-rise w-full max-w-[400px]">
          <div className="mb-8 lg:hidden">
            <span
              style={{ background: 'var(--gradient-brand)' }}
              className="flex h-12 w-12 items-center justify-center rounded-[var(--radius-md)] text-white shadow-[var(--shadow-primary)]"
            >
              <Store className="h-6 w-6" />
            </span>
          </div>
          <h1 className="text-[28px] font-bold tracking-tight">Welcome back</h1>
          <p className="mt-1 text-sm text-[var(--color-text-muted)]">
            Sign in to the {store?.name || 'store'} admin console.
          </p>

          {error ? (
            <div
              role="alert"
              className="mt-6 rounded-[var(--radius-sm)] border border-[var(--color-error)]/25 bg-[var(--color-error)]/8 px-3.5 py-2.5 text-sm text-[var(--color-error)]"
            >
              {error}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-medium">Email</span>
              <span className="relative block">
                <Mail className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-[var(--color-text-muted)]" />
                <input
                  type="email"
                  required
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={INPUT}
                />
              </span>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-medium">Password</span>
              <span className="relative block">
                <Lock className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-[var(--color-text-muted)]" />
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={INPUT}
                />
              </span>
            </label>
            <Button type="submit" variant="primary" loading={loading} className="h-11! w-full">
              Sign in
            </Button>
          </form>
          <p className="mt-6 text-center text-xs text-[var(--color-text-muted)]">
            For staff accounts only. Customers sign in through the shopping app.
          </p>
        </div>
      </main>
    </div>
  );
}
