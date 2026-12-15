import {
  Boxes,
  ChartColumn,
  CreditCard,
  FolderTree,
  GalleryHorizontalEnd,
  History,
  Images,
  Headset,
  LayoutDashboard,
  type LucideIcon,
  Megaphone,
  Package,
  Palette,
  Settings,
  Shield,
  ShoppingBasket,
  ShoppingCart,
  Star,
  Tag,
  Users,
} from 'lucide-react';
import type { Dashboard } from '../types/platform';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Any one of these is enough. */
  permissions?: string[];
  badge?: keyof Dashboard['attention'];
}

export const NAV_GROUPS: Array<{ title?: string; items: NavItem[] }> = [
  {
    items: [
      { to: '/', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/reports', label: 'Reports', icon: ChartColumn, permissions: ['analytics:read'] },
    ],
  },
  {
    title: 'Sales',
    items: [
      {
        to: '/orders',
        label: 'Orders',
        icon: ShoppingCart,
        permissions: ['orders:read'],
        badge: 'toConfirm',
      },
      { to: '/payments', label: 'Payments', icon: CreditCard, permissions: ['orders:read'] },
      { to: '/carts', label: 'Open carts', icon: ShoppingBasket, permissions: ['customers:read'] },
    ],
  },
  {
    title: 'Catalog',
    items: [
      { to: '/products', label: 'Products', icon: Package, permissions: ['products:read'] },
      {
        to: '/inventory',
        label: 'Inventory',
        icon: Boxes,
        permissions: ['products:read'],
        badge: 'outOfStock',
      },
      {
        to: '/categories',
        label: 'Categories',
        icon: FolderTree,
        permissions: ['categories:read'],
      },
      {
        to: '/media',
        label: 'Media library',
        icon: Images,
        permissions: ['products:write', 'categories:write', 'banners:write', 'theme:write'],
      },
    ],
  },
  {
    title: 'Customers',
    items: [
      { to: '/customers', label: 'Customers', icon: Users, permissions: ['customers:read'] },
      {
        to: '/reviews',
        label: 'Reviews',
        icon: Star,
        permissions: ['reviews:read'],
        badge: 'pendingReviews',
      },
      {
        to: '/support',
        label: 'Support requests',
        icon: Headset,
        permissions: ['support:read'],
        badge: 'openTickets',
      },
    ],
  },
  {
    title: 'Marketing',
    items: [
      { to: '/coupons', label: 'Coupons', icon: Tag, permissions: ['coupons:read'] },
      {
        to: '/banners',
        label: 'App banners',
        icon: GalleryHorizontalEnd,
        permissions: ['banners:read'],
      },
      {
        to: '/messages',
        label: 'Customer messages',
        icon: Megaphone,
        permissions: ['notifications:send'],
      },
    ],
  },
  {
    title: 'Administration',
    items: [
      { to: '/theme-studio', label: 'Theme Studio', icon: Palette, permissions: ['theme:write'] },
      {
        to: '/staff',
        label: 'Staff & roles',
        icon: Shield,
        permissions: ['users:read', 'roles:read'],
      },
      { to: '/audit-logs', label: 'Audit logs', icon: History, permissions: ['audit:read'] },
      { to: '/settings', label: 'Settings', icon: Settings, permissions: ['settings:write'] },
    ],
  },
];
