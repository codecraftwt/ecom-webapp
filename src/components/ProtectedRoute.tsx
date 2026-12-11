import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';

export function ProtectedRoute({ permissions }: { permissions?: string[] }) {
  const { user, isInitialized, hasPermission } = useAuthStore();

  if (!isInitialized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--color-background)] text-[var(--color-text-muted)]">
        Loading session...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (permissions && !permissions.some(hasPermission)) {
    return (
      <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 text-center">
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
