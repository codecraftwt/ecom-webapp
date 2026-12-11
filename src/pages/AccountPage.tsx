import { type FormEvent, useState } from 'react';
import { Badge, Button, Card, Field, Input, PageHeader } from '../components/ui';
import { useAction } from '../hooks/useData';
import { apiSend } from '../lib/api';
import { useAuthStore } from '../stores/authStore';
import { toast } from '../stores/feedbackStore';

export function AccountPage() {
  const { user, logout } = useAuthStore();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [repeat, setRepeat] = useState('');

  const change = useAction({
    run: () => apiSend('POST', '/auth/change-password', { currentPassword, newPassword }),
    success: 'Password changed. Sign in again with the new one.',
    refresh: [],
    onDone: () => void logout().catch(() => undefined),
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (newPassword !== repeat) {
      toast.error("The new passwords don't match");
      return;
    }
    change.mutate();
  }

  return (
    <div className="max-w-xl space-y-4">
      <PageHeader title="My account" />
      <Card>
        <div className="space-y-1 text-sm">
          <div className="text-base font-semibold">{user?.name}</div>
          <div>{user?.email}</div>
          <Badge tone="primary">{user?.role.name}</Badge>
        </div>
      </Card>
      <Card title="Change password">
        <form onSubmit={handleSubmit} className="space-y-3">
          <Field label="Current password">
            <Input
              type="password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </Field>
          <Field label="New password" hint="At least 8 characters.">
            <Input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </Field>
          <Field label="Repeat the new password">
            <Input
              type="password"
              required
              autoComplete="new-password"
              value={repeat}
              onChange={(e) => setRepeat(e.target.value)}
            />
          </Field>
          <Button type="submit" variant="primary" loading={change.isPending}>
            Change password
          </Button>
          <p className="text-xs text-[var(--color-text-muted)]">
            You'll be signed out on every device.
          </p>
        </form>
      </Card>
    </div>
  );
}
