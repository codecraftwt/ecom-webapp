export interface ThemeColorTokens {
  primary: string;
  primaryForeground: string;
  secondary: string;
  accent: string;
  background: string;
  surface: string;
  text: string;
  textMuted: string;
  border: string;
  success: string;
  warning: string;
  error: string;
}

export interface StoreTheme {
  branding: {
    logoLightUrl?: string;
    logoDarkUrl?: string;
    iconUrl?: string;
    faviconUrl?: string;
  };
  colors: {
    light: ThemeColorTokens;
    dark: ThemeColorTokens;
  };
  typography: {
    fontFamily: string;
    headingFontFamily: string;
  };
  radius: {
    sm: string;
    md: string;
    lg: string;
  };
  defaultMode: 'light' | 'dark' | 'system';
}

export interface StoreConfig {
  name: string;
  tagline?: string;
  supportEmail?: string;
  supportPhone?: string;
  currency: string;
  currencySymbol: string;
  timezone: string;
  locale: string;
  featureFlags: {
    reviews: boolean;
    coupons: boolean;
    inventoryAlerts: boolean;
    codEnabled: boolean;
    stripeEnabled: boolean;
    razorpayEnabled: boolean;
  };
  taxConfig: {
    enabled: boolean;
    ratePercent: number;
    pricesIncludeTax: boolean;
  };
}

export interface BootstrapPayload {
  store: StoreConfig;
  theme: StoreTheme;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: {
    id: string;
    name: string;
    slug: string;
    permissions: string[];
  };
}

export interface Category {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  parentId?: { _id: string; name: string; slug: string } | null;
  imageUrl?: string;
  sortOrder: number;
  isActive: boolean;
}

export interface ProductVariant {
  sku: string;
  title: string;
  options: Record<string, string>;
  price: number;
  compareAtPrice?: number;
  costPrice?: number;
  stockQty: number;
  lowStockThreshold: number;
  barcode?: string;
  imageUrl?: string;
  isActive: boolean;
}

export interface Product {
  _id: string;
  title: string;
  slug: string;
  description?: string;
  categories: Array<{ _id: string; name: string; slug: string }>;
  tags: string[];
  images: string[];
  hasVariants: boolean;
  variants: ProductVariant[];
  status: 'draft' | 'active' | 'archived';
  createdAt: string;
}

export interface InventoryLog {
  _id: string;
  sku: string;
  delta: number;
  previousQty: number;
  newQty: number;
  reason: 'restock' | 'sale' | 'damaged' | 'returned' | 'adjustment';
  note?: string;
  actor?: { name: string; email: string };
  createdAt: string;
}

export interface Customer {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  tags: string[];
  notes?: string;
  isActive: boolean;
  stats: {
    ordersCount: number;
    totalSpent: number;
    lastOrderAt?: string;
  };
  createdAt: string;
}

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'refunded';

export interface Order {
  _id: string;
  orderNumber: string;
  customer: { _id: string; name: string; email: string; phone?: string };
  items: Array<{
    product: string;
    sku: string;
    title: string;
    variantTitle: string;
    price: number;
    quantity: number;
    subtotal: number;
    imageUrl?: string;
  }>;
  pricing: {
    subtotal: number;
    discountTotal: number;
    taxTotal: number;
    shippingTotal: number;
    grandTotal: number;
  };
  shippingAddress: {
    name: string;
    phone?: string;
    line1: string;
    line2?: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  payment: {
    method: 'cod' | 'stripe' | 'razorpay';
    status: 'pending' | 'paid' | 'failed' | 'refunded' | 'partially_refunded';
    refundedAmount: number;
  };
  fulfillment: {
    carrier?: string;
    trackingNumber?: string;
    shippedAt?: string;
    deliveredAt?: string;
  };
  status: OrderStatus;
  timeline: Array<{
    status: OrderStatus;
    note?: string;
    createdAt: string;
  }>;
  createdAt: string;
}

export interface Coupon {
  _id: string;
  code: string;
  description?: string;
  type: 'percentage' | 'fixed' | 'free_shipping';
  value: number;
  minOrderAmount: number;
  maxDiscountAmount?: number;
  usageLimit?: number;
  usedCount: number;
  isActive: boolean;
}

export interface AnalyticsOverview {
  kpis: {
    totalRevenue: number;
    totalOrders: number;
    averageOrderValue: number;
    totalCustomers: number;
    totalProducts: number;
    lowStockProducts: number;
  };
  ordersByStatus: Array<{ status: string; count: number }>;
  revenueByDay: Array<{ date: string; revenue: number; orders: number }>;
  topProducts: Array<{ sku: string; title: string; unitsSold: number; revenue: number }>;
}
