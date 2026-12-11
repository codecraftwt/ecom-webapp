import { LogOut, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import {
  Badge,
  Button,
  Checkbox,
  DataTable,
  Field,
  IconButton,
  Input,
  Modal,
  PageHeader,
  Select,
  Tabs,
} from '../components/ui';
import { confirmDelete, useAction, useResource } from '../hooks/useData';
import { useListParams } from '../hooks/useListParams';
import { apiSend } from '../lib/api';
import { formatDateTime, plural } from '../lib/format';
import { PERMISSION_GROUPS } from '../lib/permissions';
import { useAuthStore } from '../stores/authStore';
import { confirmAction } from '../stores/feedbackStore';
import type { Role, StaffUser } from '../types/platform';

const KEYS = ['staff', 'roles'];

export function StaffRolesPage() {
  const { hasPermission } = useAuthStore();
  const params = useListParams();
  const tabs = [
    ...(hasPermission('users:read') ? [{ value: 'staff', label: 'Staff' }] : []),
    ...(hasPermission('roles:read') ? [{ value: 'roles', label: 'Roles' }] : []),
  ];
  const tab = tabs.find((t) => t.value === params.get('tab'))?.value ?? tabs[0].value;
  const [creating, setCreating] = useState(false);
  const canCreate =
    tab === 'staff'
      ? hasPermission('users:write') && hasPermission('roles:read')
      : hasPermission('roles:write');

  return (
    <div className="space-y-4">
      <PageHeader title="Staff & roles" description="Who can sign in here and what they can do.">
        {canCreate ? (
          <Button variant="primary" icon={Plus} onClick={() => setCreating(true)}>
            {tab === 'staff' ? 'Add staff member' : 'New role'}
          </Button>
        ) : null}
      </PageHeader>
      <Tabs value={tab} onChange={(value) => params.set({ tab: value })} options={tabs} />
      {tab === 'staff' ? <StaffTable /> : <RolesTable />}
      {creating && tab === 'staff' ? <StaffModal onClose={() => setCreating(false)} /> : null}
      {creating && tab === 'roles' ? <RoleModal onClose={() => setCreating(false)} /> : null}
    </div>
  );
}

function StaffTable() {
  const { user: me, hasPermission } = useAuthStore();
  const canWrite = hasPermission('users:write');
  const { data, error, isFetching, refetch } = useResource<StaffUser[]>(['staff'], '/users');
  const [editing, setEditing] = useState<StaffUser | null>(null);

  const signOut = useAction({
    run: (u: StaffUser) => apiSend('POST', `/users/${u._id}/sign-out`),
    success: (_, u) => `${u.name} was signed out`,
    refresh: KEYS,
  });
  const remove = useAction({
    run: (id: string) => apiSend('DELETE', `/users/${id}`),
    success: 'Staff member deleted',
    refresh: KEYS,
  });

  async function confirmSignOut(u: StaffUser) {
    const ok = await confirmAction({
      title: `Sign ${u.name} out?`,
      message: 'They have to sign in again on every device.',
      confirmLabel: 'Sign out',
    });
    if (ok) signOut.mutate(u);
  }

  async function confirmRemove(u: StaffUser) {
    const ok = await confirmDelete(
      u.name,
      "Their name disappears from history entries. Deactivating keeps it. This can't be undone.",
    );
    if (ok) remove.mutate(u._id);
  }

  return (
    <>
      <DataTable
        rows={data}
        rowId={(u) => u._id}
        loading={isFetching}
        error={error}
        onRetry={() => void refetch()}
        empty="No staff yet."
        columns={[
          {
            key: 'name',
            label: 'Name',
            render: (u) => (
              <>
                <span className="font-medium">
                  {u.name} {u._id === me?.id ? '(you)' : ''}
                </span>
                <div className="text-xs text-[var(--color-text-muted)]">{u.email}</div>
              </>
            ),
          },
          { key: 'role', label: 'Role', render: (u) => u.role.name },
          {
            key: 'status',
            label: 'Status',
            render: (u) =>
              u.isActive ? <Badge tone="success">Active</Badge> : <Badge>Deactivated</Badge>,
          },
          { key: 'login', label: 'Last signed in', render: (u) => formatDateTime(u.lastLoginAt) },
          canWrite && {
            key: 'actions',
            label: '',
            right: true,
            render: (u) => (
              <div className="flex justify-end">
                <IconButton icon={Pencil} label={`Edit ${u.name}`} onClick={() => setEditing(u)} />
                {u._id !== me?.id ? (
                  <>
                    <IconButton
                      icon={LogOut}
                      label={`Sign ${u.name} out everywhere`}
                      onClick={() => void confirmSignOut(u)}
                    />
                    <IconButton
                      icon={Trash2}
                      label={`Delete ${u.name}`}
                      danger
                      onClick={() => void confirmRemove(u)}
                    />
                  </>
                ) : null}
              </div>
            ),
          },
        ]}
      />
      {editing ? <StaffModal user={editing} onClose={() => setEditing(null)} /> : null}
    </>
  );
}

function StaffModal({ user, onClose }: { user?: StaffUser; onClose: () => void }) {
  const { user: me, hasPermission } = useAuthStore();
  const isSelf = user !== undefined && user._id === me?.id;
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [password, setPassword] = useState('');
  const [roleId, setRoleId] = useState(user?.role._id ?? '');
  const [isActive, setIsActive] = useState(user?.isActive ?? true);
  const { data: roles } = useResource<Role[]>(['roles'], '/roles', hasPermission('roles:read'));
  // Nobody can hand out more access than they have.
  const options = (roles ?? (user ? [user.role] : []))
    .filter((r) => r.slug !== 'customer')
    .filter((r) => r._id === user?.role._id || r.permissions.every(hasPermission))
    .map((r) => ({ value: r._id, label: r.name }));

  const save = useAction({
    run: () =>
      apiSend(user ? 'PATCH' : 'POST', user ? `/users/${user._id}` : '/users', {
        name: name.trim(),
        email: email.trim(),
        ...(isSelf ? {} : { roleId, isActive, password: password || undefined }),
      }),
    success: user ? 'Staff member saved' : 'Staff member added',
    refresh: KEYS,
    onDone: onClose,
  });

  return (
    <Modal
      title={user ? `Edit ${user.name}` : 'Add staff member'}
      onClose={onClose}
      onSubmit={() => save.mutate()}
      submitting={save.isPending}
    >
      <Field label="Name">
        <Input
          required
          minLength={2}
          maxLength={100}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </Field>
      <Field label="Email">
        <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      {isSelf ? (
        <p className="text-sm text-[var(--color-text-muted)]">
          Change your password under My account. Someone else has to change your role.
        </p>
      ) : (
        <>
          <Field label="Role">
            <Select
              required
              value={roleId}
              onChange={(e) => setRoleId(e.target.value)}
              options={[{ value: '', label: 'Choose a role' }, ...options]}
            />
          </Field>
          <Field
            label={user ? 'New password (optional)' : 'Password'}
            hint={
              user
                ? 'Leave empty to keep the current one. A new one signs them out.'
                : 'At least 8 characters. Pass it on to them yourself.'
            }
          >
            <Input
              required={!user}
              minLength={8}
              maxLength={100}
              autoComplete="off"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          <Checkbox label="Can sign in" checked={isActive} onChange={setIsActive} />
        </>
      )}
    </Modal>
  );
}

function RolesTable() {
  const { hasPermission } = useAuthStore();
  const canWrite = hasPermission('roles:write');
  const { data, error, isFetching, refetch } = useResource<Role[]>(['roles'], '/roles');
  const [editing, setEditing] = useState<Role | null>(null);
  const remove = useAction({
    run: (id: string) => apiSend('DELETE', `/roles/${id}`),
    success: 'Role deleted',
    refresh: KEYS,
  });
  // Customer and Super Admin are fixed, and nobody can edit access above their own.
  const canEdit = (r: Role) =>
    r.slug !== 'customer' && !r.permissions.includes('*') && r.permissions.every(hasPermission);

  return (
    <>
      <DataTable
        rows={data}
        rowId={(r) => r._id}
        loading={isFetching}
        error={error}
        onRetry={() => void refetch()}
        empty="No roles yet."
        columns={[
          {
            key: 'name',
            label: 'Role',
            render: (r) => (
              <>
                <span className="font-medium">{r.name}</span>
                <div className="text-xs text-[var(--color-text-muted)]">{r.description}</div>
              </>
            ),
          },
          {
            key: 'access',
            label: 'Access',
            render: (r) => {
              if (r.slug === 'customer') return 'Shopping app only';
              if (r.permissions.includes('*')) return 'Everything';
              return plural(r.permissions.length, 'permission');
            },
          },
          { key: 'people', label: 'People', right: true, render: (r) => r.userCount },
          canWrite && {
            key: 'actions',
            label: '',
            right: true,
            render: (r) =>
              canEdit(r) ? (
                <div className="flex justify-end">
                  <IconButton icon={Pencil} label={`Edit ${r.name}`} onClick={() => setEditing(r)} />
                  {r.isSystem ? null : (
                    <IconButton
                      icon={Trash2}
                      label={r.userCount ? 'People still have this role' : `Delete ${r.name}`}
                      danger
                      disabled={r.userCount > 0}
                      onClick={async () => {
                        if (await confirmDelete(`the role ${r.name}`)) remove.mutate(r._id);
                      }}
                    />
                  )}
                </div>
              ) : null,
          },
        ]}
      />
      {editing ? <RoleModal role={editing} onClose={() => setEditing(null)} /> : null}
    </>
  );
}

function RoleModal({ role, onClose }: { role?: Role; onClose: () => void }) {
  const { hasPermission } = useAuthStore();
  const [name, setName] = useState(role?.name ?? '');
  const [description, setDescription] = useState(role?.description ?? '');
  const [permissions, setPermissions] = useState<string[]>(role?.permissions ?? []);

  const save = useAction({
    run: () =>
      apiSend(role ? 'PATCH' : 'POST', role ? `/roles/${role._id}` : '/roles', {
        name: name.trim(),
        description,
        permissions,
      }),
    success: 'Role saved',
    refresh: KEYS,
    onDone: onClose,
  });

  /** Changing a section needs "See", so the two are kept consistent. */
  function toggle(value: string, on: boolean) {
    const read = `${value.split(':')[0]}:read`;
    const siblings = PERMISSION_GROUPS.find((g) => g.items.some((i) => i.value === value))!.items;
    const hasRead = siblings.some((i) => i.value === read) && hasPermission(read);
    if (on) {
      setPermissions([...new Set([...permissions, value, ...(hasRead ? [read] : [])])]);
    } else {
      const removed = value === read ? siblings.map((i) => i.value) : [value];
      setPermissions(permissions.filter((p) => !removed.includes(p)));
    }
  }

  return (
    <Modal
      title={role ? `Edit ${role.name}` : 'New role'}
      wide
      onClose={onClose}
      onSubmit={() => save.mutate()}
      submitting={save.isPending}
      submitDisabled={permissions.length === 0}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Name">
          <Input
            required
            minLength={2}
            maxLength={50}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        <Field label="Description (optional)">
          <Input
            maxLength={200}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </Field>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {PERMISSION_GROUPS.map((group) => (
          <fieldset key={group.title} className="space-y-1.5">
            <legend className="mb-1 text-sm font-semibold">{group.title}</legend>
            {group.items.map((p) => (
              <Checkbox
                key={p.value}
                label={p.label}
                checked={permissions.includes(p.value)}
                disabled={!hasPermission(p.value)}
                onChange={(on) => toggle(p.value, on)}
              />
            ))}
          </fieldset>
        ))}
      </div>
    </Modal>
  );
}
