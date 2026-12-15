interface PermissionGroup {
  title: string;
  items: Array<{ value: string; label: string }>;
}

function group(title: string, area: string, write?: string): PermissionGroup {
  return {
    title,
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
    items: [
      { value: 'orders:read', label: 'See' },
      { value: 'orders:write', label: 'Create and change' },
      { value: 'orders:refund', label: 'Refund' },
    ],
  },
  group('Products and inventory', 'products', 'Change'),
  group('Categories', 'categories', 'Change'),
  group('Customers and carts', 'customers', 'Change'),
  group('Reviews', 'reviews', 'Approve and answer'),
  group('Support requests', 'support', 'Reply and resolve'),
  group('Coupons', 'coupons', 'Change'),
  group('App banners', 'banners', 'Change'),
  { title: 'Customer messages', items: [{ value: 'notifications:send', label: 'Send' }] },
  group('Dashboard and reports', 'analytics'),
  group('Theme', 'theme', 'Change'),
  group('Settings', 'settings', 'Change'),
  group('Staff', 'users', 'Change'),
  group('Roles', 'roles', 'Change'),
  group('Audit logs', 'audit'),
];
