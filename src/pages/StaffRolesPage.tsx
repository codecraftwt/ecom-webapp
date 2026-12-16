import { Copy, Eye, LogOut, Pencil, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Badge,
  Button,
  Checkbox,
  DataTable,
  Field,
  FilterBar,
  IconButton,
  Input,
  Modal,
  PageHeader,
  Select,
  Tabs,
} from '../components/ui';
import { confirmDelete, useAction, useResource } from '../hooks/useData';
import { type ListParams, useListParams } from '../hooks/useListParams';
import { apiSend } from '../lib/api';
import { formatDateTime, plural } from '../lib/format';
import { allows, pagesFor, PERMISSION_GROUPS, STAFF_PERMISSIONS } from '../lib/permissions';
import { useAuthStore } from '../stores/authStore';
import { confirmAction } from '../stores/feedbackStore';
import type { Role, StaffUser } from '../types/platform';

const KEYS = ['staff', 'roles'];
/** Filters of the staff tab, emptied when switching tabs so they don't follow along. */
const NO_FILTERS = { q: '', role: '', status: '' };

type RoleDraft = Pick<Role, 'name' | 'description' | 'permissions'>;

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
      <PageHeader
        title="Staff & roles"
        description="Who can sign in to this panel, and which pages and actions each role allows."
      >
        {canCreate ? (
          <Button variant="primary" icon={Plus} onClick={() => setCreating(true)}>
            {tab === 'staff' ? 'Add staff member' : 'New role'}
          </Button>
        ) : null}
      </PageHeader>
      <Tabs value={tab} onChange={(value) => params.set({ ...NO_FILTERS, tab: value })} options={tabs} />
      {tab === 'staff' ? <StaffTable params={params} /> : <RolesTable params={params} />}
      {creating && tab === 'staff' ? <StaffModal onClose={() => setCreating(false)} /> : null}
      {creating && tab === 'roles' ? <RoleModal onClose={() => setCreating(false)} /> : null}
    </div>
  );
}

/** The pages a role opens, as a short list of chips. */
function PageList({ permissions, max = 4 }: { permissions: string[]; max?: number }) {
  if (permissions.includes('*')) return <Badge tone="primary">Every page and action</Badge>;
  const pages = pagesFor(permissions).filter((p) => p !== 'Dashboard');
  if (pages.length === 0) return <span className="text-[var(--color-text-muted)]">Dashboard only</span>;
  const shown = pages.slice(0, max);
  return (
    <div className="flex flex-wrap gap-1">
      {shown.map((p) => (
        <span
          key={p}
          className="rounded-full bg-[var(--color-fill-strong)] px-2 py-px text-[11px] leading-4 font-medium"
        >
          {p}
        </span>
      ))}
      {pages.length > max ? (
        <span className="px-1 text-[11px] leading-4 text-[var(--color-text-muted)]">
          +{pages.length - max} more
        </span>
      ) : null}
    </div>
  );
}

function StaffTable({ params }: { params: ListParams }) {
  const { user: me, hasPermission } = useAuthStore();
  const canWrite = hasPermission('users:write');
  const { data, error, isFetching, refetch } = useResource<StaffUser[]>(['staff'], '/users');
  const [editing, setEditing] = useState<StaffUser | null>(null);
  const q = params.get('q').trim().toLowerCase();
  const roleFilter = params.get('role');
  const status = params.get('status');

  const roleOptions = useMemo(() => {
    const seen = new Map<string, string>();
    for (const u of data ?? []) seen.set(u.role._id, u.role.name);
    return [...seen].map(([value, label]) => ({ value, label }));
  }, [data]);

  // A team fits in one list, so it is filtered here rather than by the API.
  const rows = data?.filter(
    (u) =>
      (!q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)) &&
      (!roleFilter || u.role._id === roleFilter) &&
      (!status || (status === 'active') === u.isActive),
  );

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
      <FilterBar
        params={params}
        search="Search by name or email"
        filters={[
          { type: 'select', key: 'role', label: 'All roles', options: roleOptions },
          {
            type: 'select',
            key: 'status',
            label: 'Any status',
            options: [
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Deactivated' },
            ],
          },
        ]}
      />
      <DataTable
        rows={rows}
        rowId={(u) => u._id}
        loading={isFetching}
        error={error}
        onRetry={() => void refetch()}
        empty={data?.length ? 'Nobody matches these filters.' : 'No staff yet.'}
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
          {
            key: 'role',
            label: 'Role',
            render: (u) => <span className="font-medium">{u.role.name}</span>,
          },
          {
            key: 'access',
            label: 'Can open',
            render: (u) => <PageList permissions={u.role.permissions} max={3} />,
          },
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
            render: (u) =>
              // Nobody can change an account with more access than their own.
              u.role.permissions.every(hasPermission) ? (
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
              ) : null,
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
  const grantable = (roles ?? (user ? [{ ...user.role, description: '' } as Role] : []))
    .filter((r) => r.slug !== 'customer')
    .filter((r) => r._id === user?.role._id || r.permissions.every(hasPermission));
  const chosen = grantable.find((r) => r._id === roleId);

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
      <Field label="Email" hint="They sign in to this panel with it.">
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
              options={[
                { value: '', label: 'Choose a role' },
                ...grantable.map((r) => ({ value: r._id, label: r.name })),
              ]}
            />
          </Field>
          {chosen ? (
            <div className="rounded-[var(--radius-md)] bg-[var(--color-fill)] p-3 text-sm">
              {chosen.description ? (
                <p className="mb-2 text-[var(--color-text-muted)]">{chosen.description}</p>
              ) : null}
              <div className="mb-1 text-xs font-semibold">They will be able to open</div>
              <PageList permissions={chosen.permissions} max={20} />
            </div>
          ) : null}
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
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          <Checkbox
            label="Can sign in"
            hint="Turn off to block access but keep their name on past changes."
            checked={isActive}
            onChange={setIsActive}
          />
        </>
      )}
    </Modal>
  );
}

function RolesTable({ params }: { params: ListParams }) {
  const { user: me, hasPermission } = useAuthStore();
  const canWrite = hasPermission('roles:write');
  const canSeeStaff = hasPermission('users:read');
  const { data, error, isFetching, refetch } = useResource<Role[]>(['roles'], '/roles');
  const [editing, setEditing] = useState<Role | null>(null);
  const [copying, setCopying] = useState<RoleDraft | null>(null);
  const [viewing, setViewing] = useState<Role | null>(null);
  const remove = useAction({
    run: (id: string) => apiSend('DELETE', `/roles/${id}`),
    success: 'Role deleted',
    refresh: KEYS,
  });
  // Customer and full-access roles are fixed, your own role needs someone else, and nobody can
  // edit access above their own.
  const canEdit = (r: Role) =>
    r.slug !== 'customer' &&
    !r.permissions.includes('*') &&
    r._id !== me?.role.id &&
    r.permissions.every(hasPermission);
  const canCopy = (r: Role) =>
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
                <span className="font-medium">{r.name}</span>{' '}
                {r.isSystem ? <Badge>Built in</Badge> : null}{' '}
                {r._id === me?.role.id ? <Badge tone="primary">Your role</Badge> : null}
                <div className="text-xs text-[var(--color-text-muted)]">{r.description}</div>
              </>
            ),
          },
          {
            key: 'access',
            label: 'Can open',
            render: (r) =>
              r.slug === 'customer' ? (
                <span className="text-[var(--color-text-muted)]">Shopping app only</span>
              ) : (
                <PageList permissions={r.permissions} />
              ),
          },
          {
            key: 'people',
            label: 'People',
            right: true,
            render: (r) =>
              canSeeStaff && r.slug !== 'customer' && r.userCount > 0 ? (
                <button
                  type="button"
                  className="font-medium text-[var(--color-primary)] hover:underline"
                  onClick={() => params.set({ ...NO_FILTERS, tab: 'staff', role: r._id })}
                >
                  {plural(r.userCount, 'person', 'people')}
                </button>
              ) : (
                r.userCount
              ),
          },
          {
            key: 'actions',
            label: '',
            right: true,
            render: (r) => (
              <div className="flex justify-end">
                {canWrite && canEdit(r) ? (
                  <IconButton icon={Pencil} label={`Edit ${r.name}`} onClick={() => setEditing(r)} />
                ) : (
                  <IconButton
                    icon={Eye}
                    label={`See what ${r.name} can do`}
                    onClick={() => setViewing(r)}
                  />
                )}
                {canWrite && canCopy(r) ? (
                  <IconButton
                    icon={Copy}
                    label={`New role based on ${r.name}`}
                    onClick={() =>
                      setCopying({
                        name: `${r.name} copy`,
                        description: r.description,
                        permissions: r.permissions,
                      })
                    }
                  />
                ) : null}
                {canWrite && canEdit(r) && !r.isSystem ? (
                  <IconButton
                    icon={Trash2}
                    label={r.userCount ? 'People still have this role' : `Delete ${r.name}`}
                    danger
                    disabled={r.userCount > 0}
                    onClick={async () => {
                      if (await confirmDelete(`the role ${r.name}`)) remove.mutate(r._id);
                    }}
                  />
                ) : null}
              </div>
            ),
          },
        ]}
      />
      {editing ? <RoleModal role={editing} onClose={() => setEditing(null)} /> : null}
      {copying ? <RoleModal draft={copying} onClose={() => setCopying(null)} /> : null}
      {viewing ? <RoleView role={viewing} onClose={() => setViewing(null)} /> : null}
    </>
  );
}

function RoleView({ role, onClose }: { role: Role; onClose: () => void }) {
  const full = role.permissions.includes('*');
  return (
    <Modal title={role.name} wide onClose={onClose}>
      {role.description ? (
        <p className="text-sm text-[var(--color-text-muted)]">{role.description}</p>
      ) : null}
      {role.slug === 'customer' ? (
        <p className="text-sm">
          Every shopper has this role. It only allows the shopping app: browsing, the cart and
          their own orders. It can't be changed.
        </p>
      ) : full ? (
        <p className="text-sm">
          This role can open every page and do everything, including managing staff and roles. It
          can't be changed, so there is always someone who can.
        </p>
      ) : (
        <PermissionGrid permissions={role.permissions} />
      )}
    </Modal>
  );
}

/** Read-only, or editable when onToggle is given. */
function PermissionGrid({
  permissions,
  onToggle,
  canGrant,
}: {
  permissions: string[];
  onToggle?: (value: string, on: boolean) => void;
  canGrant?: (value: string) => boolean;
}) {
  return (
    <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
      {PERMISSION_GROUPS.map((group) => {
        const on = group.items.filter((i) => allows(permissions, i.value)).length;
        return (
          <fieldset
            key={group.title}
            className={`space-y-1.5 rounded-[var(--radius-md)] border p-3 ${
              on
                ? 'border-[color-mix(in_oklab,var(--color-primary)_35%,transparent)] bg-[color-mix(in_oklab,var(--color-primary)_5%,transparent)]'
                : 'border-[var(--color-line)]'
            }`}
          >
            <legend className="sr-only">{group.title}</legend>
            <div className="text-sm font-semibold">{group.title}</div>
            <p className="text-xs text-[var(--color-text-muted)]">{group.hint}</p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1">
              {group.items.map((p) => (
                <Checkbox
                  key={p.value}
                  label={p.label}
                  checked={allows(permissions, p.value)}
                  disabled={!onToggle || !(canGrant?.(p.value) ?? false)}
                  onChange={(checked) => onToggle?.(p.value, checked)}
                />
              ))}
            </div>
          </fieldset>
        );
      })}
    </div>
  );
}

function RoleModal({
  role,
  draft,
  onClose,
}: {
  /** The role being edited. */
  role?: Role;
  /** A starting point for a new role. */
  draft?: RoleDraft;
  onClose: () => void;
}) {
  const { hasPermission } = useAuthStore();
  const start = role ?? draft;
  const [name, setName] = useState(start?.name ?? '');
  const [description, setDescription] = useState(start?.description ?? '');
  const [permissions, setPermissions] = useState<string[]>(start?.permissions ?? []);
  const grantable = STAFF_PERMISSIONS.filter(hasPermission);
  const staffAccess = permissions.filter((p) => STAFF_PERMISSIONS.includes(p));

  const save = useAction({
    run: () =>
      apiSend(role ? 'PATCH' : 'POST', role ? `/roles/${role._id}` : '/roles', {
        name: name.trim(),
        description,
        permissions,
      }),
    success: role ? 'Role saved' : 'Role created',
    refresh: KEYS,
    onDone: onClose,
  });

  /** Changing a section needs "See", so the two are kept consistent. */
  function toggle(value: string, on: boolean) {
    const read = `${value.split(':')[0]}:read`;
    const siblings = PERMISSION_GROUPS.find((g) => g.items.some((i) => i.value === value))!.items;
    // Theme and Settings show no "See" box, but the API still knows the permission.
    const addRead = value !== read && hasPermission(read);
    if (on) {
      setPermissions([...new Set([...permissions, value, ...(addRead ? [read] : [])])]);
    } else {
      const removed = value === read ? [read, ...siblings.map((i) => i.value)] : [value];
      setPermissions(permissions.filter((p) => !removed.includes(p)));
    }
  }

  return (
    <Modal
      title={role ? `Edit ${role.name}` : 'New role'}
      wide
      onClose={onClose}
      onSubmit={() => save.mutate()}
      submitLabel={role ? 'Save role' : 'Create role'}
      submitting={save.isPending}
      submitDisabled={staffAccess.length === 0}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Name">
          <Input
            required
            minLength={2}
            maxLength={50}
            placeholder="For example: Warehouse"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        <Field label="Description (optional)">
          <Input
            maxLength={200}
            placeholder="What people with this role do"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </Field>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm font-semibold">What this role can do</div>
        <div className="flex gap-2">
          <Button
            small
            onClick={() => setPermissions(permissions.filter((p) => !STAFF_PERMISSIONS.includes(p)))}
          >
            Clear all
          </Button>
          <Button
            small
            onClick={() => setPermissions([...new Set([...permissions, ...grantable])])}
          >
            Allow everything I can
          </Button>
        </div>
      </div>

      <PermissionGrid permissions={permissions} onToggle={toggle} canGrant={hasPermission} />

      <div className="rounded-[var(--radius-md)] bg-[var(--color-fill)] p-3 text-sm">
        <div className="mb-1 text-xs font-semibold">People with this role will be able to open</div>
        {staffAccess.length ? (
          <PageList permissions={permissions} max={30} />
        ) : (
          <span className="text-[var(--color-text-muted)]">
            Nothing yet. Choose at least one section above.
          </span>
        )}
        {role && role.userCount > 0 ? (
          <p className="mt-2 text-xs text-[var(--color-text-muted)]">
            Changes apply straight away to the {plural(role.userCount, 'person', 'people')} with
            this role, including anyone signed in right now.
          </p>
        ) : null}
      </div>
    </Modal>
  );
}
