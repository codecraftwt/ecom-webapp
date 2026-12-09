import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Shield, UserPlus } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { ApiClientError, apiFetch } from '../lib/api';
import { useAuthStore } from '../stores/authStore';

interface StaffUser {
  _id: string;
  name: string;
  email: string;
  isActive: boolean;
  role: { _id: string; name: string; slug: string; permissions: string[] };
}

interface RoleItem {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  permissions: string[];
  isSystem: boolean;
}

export function StaffRolesPage() {
  const queryClient = useQueryClient();
  const canWriteUsers = useAuthStore((s) => s.hasPermission('users:write'));

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [roleId, setRoleId] = useState('');
  const [formError, setFormError] = useState('');

  const { data: users = [] } = useQuery({
    queryKey: ['staff-users'],
    queryFn: async () => {
      const res = await apiFetch<{ success: boolean; data: StaffUser[] }>('/users');
      return res.data;
    },
  });

  const { data: roles = [] } = useQuery({
    queryKey: ['roles'],
    queryFn: async () => {
      const res = await apiFetch<{ success: boolean; data: RoleItem[] }>('/roles');
      return res.data;
    },
  });

  const createUserMutation = useMutation({
    mutationFn: () =>
      apiFetch('/users', {
        method: 'POST',
        body: JSON.stringify({ name, email, password, roleId }),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['staff-users'] });
      setModalOpen(false);
    },
    onError: (err) => {
      setFormError(err instanceof ApiClientError ? err.message : 'Failed to create staff user');
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError('');
    createUserMutation.mutate();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Staff & Roles (RBAC)</h1>
          <p className="text-sm text-[var(--color-text-muted)]">
            Manage admin team members and role-based permissions.
          </p>
        </div>

        {canWriteUsers && (
          <button
            type="button"
            onClick={() => {
              setName('');
              setEmail('');
              setPassword('');
              setRoleId(roles[0]?._id || '');
              setFormError('');
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-[var(--radius-sm)] bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-[var(--color-primary-foreground)]"
          >
            <UserPlus className="h-4 w-4" />
            <span>Add Staff Member</span>
          </button>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
          <h2 className="mb-3 text-base font-semibold">Admin Users</h2>
          <div className="space-y-2 text-sm">
            {users.map((u) => (
              <div
                key={u._id}
                className="flex items-center justify-between rounded-[var(--radius-sm)] bg-[var(--color-background)] px-3 py-2.5"
              >
                <div>
                  <div className="font-medium">{u.name}</div>
                  <div className="text-xs text-[var(--color-text-muted)]">{u.email}</div>
                </div>
                <span className="rounded-full bg-[var(--color-primary)]/15 px-2.5 py-0.5 text-xs font-medium text-[var(--color-primary)]">
                  {u.role?.name}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
          <h2 className="mb-3 text-base font-semibold">Roles & Permissions</h2>
          <div className="space-y-2 text-sm">
            {roles.map((r) => (
              <div
                key={r._id}
                className="rounded-[var(--radius-sm)] bg-[var(--color-background)] px-3 py-2.5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-medium">
                    <Shield className="h-4 w-4 text-[var(--color-accent)]" />
                    <span>{r.name}</span>
                  </div>
                  <span className="text-xs text-[var(--color-text-muted)]">
                    {r.permissions.includes('*') ? 'All permissions' : `${r.permissions.length} perms`}
                  </span>
                </div>
                {r.description && (
                  <p className="mt-1 text-xs text-[var(--color-text-muted)]">{r.description}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-md space-y-4 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6"
          >
            <h2 className="text-lg font-bold">New Staff Member</h2>
            {formError && (
              <div className="rounded-[var(--radius-sm)] border border-[var(--color-error)]/30 bg-[var(--color-error)]/10 px-3 py-2 text-xs text-[var(--color-error)]">
                {formError}
              </div>
            )}
            <div>
              <label className="mb-1 block text-sm font-medium">Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Temporary Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Role</label>
              <select
                required
                value={roleId}
                onChange={(e) => setRoleId(e.target.value)}
                className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm"
              >
                {roles.map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-[var(--radius-sm)] border border-[var(--color-border)] px-4 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createUserMutation.isPending}
                className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-[var(--color-primary-foreground)]"
              >
                <Plus className="h-4 w-4" />
                <span>Create</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
