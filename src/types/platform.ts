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
    razorpayEnabled: boolean;
  };
  paymentConfig?: {
    razorpayKeyId?: string;
  };
  taxConfig: {
    enabled: boolean;
    ratePercent: number;
    pricesIncludeTax: boolean;
  };
  shippingConfig?: {
    flatFee: number;
    freeAbove: number;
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
  productCount?: number;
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

export type ProductStatus = 'draft' | 'active' | 'archived';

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
  status: ProductStatus;
  seo?: { metaTitle?: string; metaDescription?: string };
  createdAt: string;
}

export type InventoryReason = 'restock' | 'sale' | 'damaged' | 'returned' | 'adjustment';

export interface InventoryLog {
  _id: string;
  product?: { _id: string; title: string } | null;
  sku: string;
  delta: number;
  previousQty: number;
  newQty: number;
  reason: InventoryReason;
  note?: string;
  actor?: { name: string; email: string };
  createdAt: string;
}

export interface Address {
  name: string;
  phone?: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface CustomerAddress extends Address {
  id?: string;
  label: string;
  isDefault: boolean;
}

export interface Customer {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  dateOfBirth?: string;
  gender?: 'female' | 'male' | 'other' | 'unspecified';
  addresses: CustomerAddress[];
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

export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded' | 'partially_refunded';

export interface Order {
  _id: string;
  orderNumber: string;
  customer: { _id: string; name: string; email: string; phone?: string } | null;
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
  couponCode?: string;
  channel?: 'app' | 'admin';
  shippingAddress: Address;
  payment: {
    method: 'cod' | 'razorpay';
    status: PaymentStatus;
    transactionId?: string;
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
    failureReason?: string;
    paidAt?: string;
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
    actor?: { name: string } | string;
    createdAt: string;
  }>;
  internalNotes?: string;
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
  perCustomerLimit?: number;
  usedCount: number;
  startsAt?: string;
  endsAt?: string;
  isActive: boolean;
  revenue: number;
  discountGiven: number;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Paginated<T> {
  items: T[];
  pagination: Pagination;
}

export interface BulkResult {
  updated: number;
  failed: Array<{ id: string; message: string }>;
}

interface PeriodTotals {
  revenue: number;
  orders: number;
  units: number;
  averageOrderValue: number;
  newCustomers: number;
}

export interface Dashboard {
  from: string;
  to: string;
  current: PeriodTotals;
  previous: PeriodTotals;
  revenueByDay: Array<{ date: string; revenue: number; orders: number }>;
  ordersByStatus: Array<{ status: OrderStatus; count: number }>;
  topProducts: Array<{
    _id: string;
    title: string;
    imageUrl?: string;
    unitsSold: number;
    revenue: number;
  }>;
  recentOrders: Order[];
  attention: {
    toConfirm: number;
    toShip: number;
    paymentsDue: number;
    pendingReviews: number;
    openTickets: number;
    lowStock: number;
    outOfStock: number;
    expiringCoupons: number;
  };
}

export interface ReportColumn {
  key: string;
  label: string;
  type: 'text' | 'number' | 'money' | 'percent' | 'date';
  total?: boolean;
}

export interface Report {
  columns: ReportColumn[];
  rows: Array<Record<string, string | number | null>>;
  totals: Record<string, number>;
}

export interface StockRow {
  _id: string;
  productId: string;
  title: string;
  status: ProductStatus;
  imageUrl?: string;
  sku: string;
  variantTitle: string;
  price: number;
  costPrice?: number;
  stockQty: number;
  lowStockThreshold: number;
  barcode?: string;
}

export interface Cart {
  _id: string;
  user: { _id: string; name: string; email: string; customerProfile?: string } | null;
  updatedAt: string;
  value: number;
  items: Array<{
    productId: string;
    title: string;
    variantTitle?: string;
    sku: string;
    quantity: number;
    price: number;
    available: boolean;
  }>;
}

export type ReviewStatus = 'pending' | 'approved' | 'rejected';

export interface Review {
  _id: string;
  product: { _id: string; title: string; images?: string[] } | null;
  customer: { _id: string; name: string; email: string } | null;
  rating: number;
  title?: string;
  body?: string;
  status: ReviewStatus;
  reply?: string;
  createdAt: string;
}

export interface Banner {
  _id: string;
  title: string;
  subtitle?: string;
  ctaLabel: string;
  imageUrl?: string;
  color: 'violet' | 'teal' | 'orange' | 'blue';
  linkType: 'none' | 'product' | 'category' | 'offers' | 'search';
  linkValue?: string;
  isActive: boolean;
  startsAt?: string;
  endsAt?: string;
}

export interface NotificationItem {
  _id: string;
  type: string;
  title: string;
  body: string;
  data?: { orderId?: string; productId?: string; ticketId?: string };
  isRead: boolean;
  createdAt: string;
}

export interface Broadcast {
  _id: string;
  title: string;
  body: string;
  segment?: string;
  sentBy?: { name: string } | null;
  /** null means every customer. */
  recipientCount: number | null;
  readCount: number;
  createdAt: string;
}

export interface MediaFile {
  id: string;
  filename: string;
  contentType: string;
  size: number;
  url: string;
  uploadedAt: string;
  usedBy: string[];
}

export interface Role {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  permissions: string[];
  isSystem: boolean;
  userCount: number;
}

export interface StaffUser {
  _id: string;
  name: string;
  email: string;
  isActive: boolean;
  lastLoginAt?: string;
  createdAt: string;
  role: { _id: string; name: string; slug: string; permissions: string[] };
}

export interface AuditLog {
  _id: string;
  action: string;
  resource: string;
  resourceId?: string;
  summary: string;
  metadata?: Record<string, unknown>;
  ip?: string;
  actor?: { _id: string; name: string; email: string } | null;
  createdAt: string;
}

export type TicketStatus = 'open' | 'in_progress' | 'awaiting_customer' | 'resolved' | 'closed';
export type TicketPriority = 'low' | 'normal' | 'high' | 'urgent';
export type TicketCategory =
  | 'order'
  | 'delivery'
  | 'payment'
  | 'return'
  | 'product'
  | 'account'
  | 'other';

export interface TicketMessage {
  _id: string;
  author: 'customer' | 'staff';
  authorName: string;
  authorUser?: string;
  body: string;
  internal: boolean;
  createdAt: string;
}

export interface SupportTicket {
  _id: string;
  ticketNumber: string;
  customer: {
    _id: string;
    name: string;
    email: string;
    phone?: string;
    stats?: { ordersCount: number; totalSpent: number };
    createdAt?: string;
  } | null;
  subject: string;
  category: TicketCategory;
  order?: {
    _id: string;
    orderNumber: string;
    status: OrderStatus;
    payment?: { status: PaymentStatus };
    pricing?: { grandTotal: number };
    createdAt: string;
  } | null;
  orderNumber?: string;
  status: TicketStatus;
  priority: TicketPriority;
  assignedTo?: { _id: string; name: string; email?: string } | null;
  /** In lists only the latest message is sent. */
  messages: TicketMessage[];
  lastMessageAt: string;
  staffUnread: boolean;
  customerUnread: boolean;
  resolvedAt?: string;
  closedAt?: string;
  createdAt: string;
}

export interface Assignee {
  _id: string;
  name: string;
  email: string;
}
