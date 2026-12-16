import { NAV_GROUPS } from '../layouts/navigation';

export interface PermissionGroup {
  title: string;
  /** What the section covers, so whoever builds a role knows what they are handing out. */
  hint: string;
  items: Array<{ value: string; label: string }>;
}

function group(title: string, hint: string, area: string, write?: string): PermissionGroup {
  return {
    title,
    hint,
    items: [
      { value: `${area}:read`, label: 'See' },
      ...(write ? [{ value: `${area}:write`, label: write }] : []),
    ],
  };
}

/** For the role editor. Shopper permissions are left out: staff don't need them. */
export const PERMISSION_GROUPS: PermissionGroup[] = [
  {
    title: 'Orders and payments',
    hint: 'Orders, Payments. Creating orders, changing status, refunds.',
    items: [
      { value: 'orders:read', label: 'See' },
      { value: 'orders:write', label: 'Create and change' },
      { value: 'orders:refund', label: 'Refund' },
    ],
  },
  group('Products and inventory', 'Products, Inventory, stock movements.', 'products', 'Change'),
  group('Categories', 'Categories.', 'categories', 'Change'),
  group('Customers and carts', 'Customers, Open carts. Includes contact details.', 'customers', 'Change'),
  group('Reviews', 'Reviews. Approving, hiding and answering them.', 'reviews', 'Approve and answer'),
  group('Support requests', 'Support requests from the Help Center.', 'support', 'Reply and resolve'),
  group('Coupons', 'Coupons.', 'coupons', 'Change'),
  group('App banners', 'Banners in the shopping app.', 'banners', 'Change'),
  {
    title: 'Customer messages',
    hint: 'Sending messages to customers in the app.',
    items: [{ value: 'notifications:send', label: 'Send' }],
  },
  group('Dashboard and reports', 'Sales figures on the dashboard, Reports.', 'analytics'),
  // Both pages are for making changes; there is nothing to only look at.
  {
    title: 'Theme',
    hint: 'Theme Studio: colours, logo and app look.',
    items: [{ value: 'theme:write', label: 'Change' }],
  },
  {
    title: 'Settings',
    hint: 'Store settings: name, contact, tax, shipping.',
    items: [{ value: 'settings:write', label: 'Change' }],
  },
  group('Staff', 'Staff accounts: adding people, passwords, deactivating.', 'users', 'Change'),
  group('Roles', 'Roles and what each one can do.', 'roles', 'Change'),
  group('Audit logs', 'The history of who changed what.', 'audit'),
];

export const STAFF_PERMISSIONS = PERMISSION_GROUPS.flatMap((g) => g.items.map((i) => i.value));

export function allows(permissions: string[], permission: string): boolean {
  return permissions.includes('*') || permissions.includes(permission);
}

/** The admin pages these permissions open, in menu order. Dashboard is open to all staff. */
export function pagesFor(permissions: string[]): string[] {
  return NAV_GROUPS.flatMap((g) => g.items)
    .filter((item) => !item.permissions || item.permissions.some((p) => allows(permissions, p)))
    .map((item) => item.label);
}
