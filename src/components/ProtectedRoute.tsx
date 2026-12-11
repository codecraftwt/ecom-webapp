import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';

export function ProtectedRoute({ permissions }: { permissions?: string[] }) {
  const { user, isInitialized, hasPermission } = useAuthStore();

  if (!isInitialized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--color-canvas)] text-[var(--color-text-muted)]">
        <span className="mr-3 h-5 w-5 animate-spin rounded-full border-2 border-[var(--color-fill-strong)] border-t-[var(--color-primary)]" />
        Loading session...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (permissions && !permissions.some(hasPermission)) {
    return (
      <div className="mx-auto mt-10 max-w-md rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-8 text-center shadow-[var(--shadow-card)]">
        <h2 className="text-lg font-semibold">No access</h2>
        <p className="mt-1 text-sm text-[var(--color-text-muted)]">
          Your role doesn't include this page. Ask an administrator for the{' '}
          {permissions.join(' or ')} permission.
        </p>
      </div>
    );
  }

  return <Outlet />;
}
