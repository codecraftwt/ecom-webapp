import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { type ComponentType, lazy, useEffect, useRef } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { FeedbackHost } from './components/ui/feedback';
import { AdminLayout } from './layouts/AdminLayout';
import { connectAdminSocket } from './lib/socket';
import { LoginPage } from './pages/LoginPage';
import { useAuthStore } from './stores/authStore';
import { toast } from './stores/feedbackStore';
import { useThemeStore } from './stores/themeStore';

/** Pages are named exports and load when first opened. */
function page<K extends string>(load: () => Promise<Record<K, ComponentType>>, name: K) {
  return lazy(async () => ({ default: (await load())[name] }));
}

const DashboardPage = page(() => import('./pages/DashboardPage'), 'DashboardPage');
const ReportsPage = page(() => import('./pages/ReportsPage'), 'ReportsPage');
const OrdersPage = page(() => import('./pages/OrdersPage'), 'OrdersPage');
const OrderCreatePage = page(() => import('./pages/OrderCreatePage'), 'OrderCreatePage');
const OrderDetailPage = page(() => import('./pages/OrderDetailPage'), 'OrderDetailPage');
const PaymentsPage = page(() => import('./pages/PaymentsPage'), 'PaymentsPage');
const CartsPage = page(() => import('./pages/CartsPage'), 'CartsPage');
const ProductsPage = page(() => import('./pages/ProductsPage'), 'ProductsPage');
const ProductEditPage = page(() => import('./pages/ProductEditPage'), 'ProductEditPage');
const InventoryPage = page(() => import('./pages/InventoryPage'), 'InventoryPage');
const StockMovementsPage = page(() => import('./pages/StockMovementsPage'), 'StockMovementsPage');
const CategoriesPage = page(() => import('./pages/CategoriesPage'), 'CategoriesPage');
const MediaPage = page(() => import('./pages/MediaPage'), 'MediaPage');
const CustomersPage = page(() => import('./pages/CustomersPage'), 'CustomersPage');
const CustomerDetailPage = page(() => import('./pages/CustomerDetailPage'), 'CustomerDetailPage');
const ReviewsPage = page(() => import('./pages/ReviewsPage'), 'ReviewsPage');
const SupportPage = page(() => import('./pages/SupportPage'), 'SupportPage');
const SupportTicketPage = page(() => import('./pages/SupportTicketPage'), 'SupportTicketPage');
const CouponsPage = page(() => import('./pages/CouponsPage'), 'CouponsPage');
const BannersPage = page(() => import('./pages/BannersPage'), 'BannersPage');
const MessagesPage = page(() => import('./pages/MessagesPage'), 'MessagesPage');
const NotificationsPage = page(() => import('./pages/NotificationsPage'), 'NotificationsPage');
const ThemeStudioPage = page(() => import('./pages/ThemeStudioPage'), 'ThemeStudioPage');
const StaffRolesPage = page(() => import('./pages/StaffRolesPage'), 'StaffRolesPage');
const AuditLogsPage = page(() => import('./pages/AuditLogsPage'), 'AuditLogsPage');
const SettingsPage = page(() => import('./pages/SettingsPage'), 'SettingsPage');
const AccountPage = page(() => import('./pages/AccountPage'), 'AccountPage');

const MEDIA_PERMISSIONS = ['products:write', 'categories:write', 'banners:write', 'theme:write'];

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function refresh(...keys: string[]) {
  for (const key of keys) void queryClient.invalidateQueries({ queryKey: [key] });
}

export function App() {
  const loadBootstrap = useThemeStore((s) => s.loadBootstrap);
  const initSession = useAuthStore((s) => s.initSession);
  const accessToken = useAuthStore((s) => s.accessToken);
  const userId = useAuthStore((s) => s.user?.id);
  const reloadUser = useAuthStore((s) => s.reloadUser);
  const endSession = useAuthStore((s) => s.endSession);
  const access = useAuthStore((s) => s.user?.role.permissions.join());

  useEffect(() => {
    void loadBootstrap();
    void initSession();
  }, [loadBootstrap, initSession]);

  // The next person to sign in must not see what the last one had loaded.
  useEffect(() => {
    if (!userId) queryClient.clear();
  }, [userId]);

  // Loaded lists may hold things this person can no longer see, or miss what they now can.
  const lastAccess = useRef(access);
  useEffect(() => {
    if (lastAccess.current !== undefined && access !== undefined && lastAccess.current !== access) {
      void queryClient.invalidateQueries();
    }
    lastAccess.current = access;
  }, [access]);

  // A tab left open for a while checks its access again when it comes back into view, in case
  // a change was made while the live connection was down.
  useEffect(() => {
    if (!userId) return;
    let checkedAt = Date.now();
    const onVisible = () => {
      if (document.visibilityState !== 'visible' || Date.now() - checkedAt < 60_000) return;
      checkedAt = Date.now();
      void reloadUser();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [userId, reloadUser]);

  useEffect(() => {
    if (!accessToken) return;
    return connectAdminSocket(accessToken, {
      onOrderEvent: () => refresh('orders', 'payments', 'inventory', 'dashboard'),
      onNotification: () => refresh('notifications', 'reviews', 'dashboard'),
      onSupportEvent: () => refresh('support', 'dashboard'),
      onThemeUpdated: () => {
        void loadBootstrap();
      },
      onAccessChanged: () => {
        void reloadUser().then(() => {
          if (useAuthStore.getState().user) toast.success('An admin updated your access');
        });
      },
      onSessionEnded: () => {
        endSession();
        toast.error('You were signed out by an admin');
      },
    });
  }, [accessToken, loadBootstrap, reloadUser, endSession]);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<AdminLayout />}>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/account" element={<AccountPage />} />
              <Route element={<ProtectedRoute permissions={['analytics:read']} />}>
                <Route path="/reports" element={<ReportsPage />} />
              </Route>
              <Route element={<ProtectedRoute permissions={['orders:read']} />}>
                <Route path="/orders" element={<OrdersPage />} />
                <Route path="/orders/:id" element={<OrderDetailPage />} />
                <Route path="/payments" element={<PaymentsPage />} />
              </Route>
              <Route element={<ProtectedRoute permissions={['orders:write']} />}>
                <Route path="/orders/new" element={<OrderCreatePage />} />
              </Route>
              <Route element={<ProtectedRoute permissions={['products:read']} />}>
                <Route path="/products" element={<ProductsPage />} />
                <Route path="/products/:id" element={<ProductEditPage />} />
                <Route path="/inventory" element={<InventoryPage />} />
                <Route path="/inventory/movements" element={<StockMovementsPage />} />
              </Route>
              <Route element={<ProtectedRoute permissions={['products:write']} />}>
                <Route path="/products/new" element={<ProductEditPage />} />
              </Route>
              <Route element={<ProtectedRoute permissions={['categories:read']} />}>
                <Route path="/categories" element={<CategoriesPage />} />
              </Route>
              <Route element={<ProtectedRoute permissions={MEDIA_PERMISSIONS} />}>
                <Route path="/media" element={<MediaPage />} />
              </Route>
              <Route element={<ProtectedRoute permissions={['customers:read']} />}>
                <Route path="/customers" element={<CustomersPage />} />
                <Route path="/customers/:id" element={<CustomerDetailPage />} />
                <Route path="/carts" element={<CartsPage />} />
              </Route>
              <Route element={<ProtectedRoute permissions={['reviews:read']} />}>
                <Route path="/reviews" element={<ReviewsPage />} />
              </Route>
              <Route element={<ProtectedRoute permissions={['support:read']} />}>
                <Route path="/support" element={<SupportPage />} />
                <Route path="/support/:id" element={<SupportTicketPage />} />
              </Route>
              <Route element={<ProtectedRoute permissions={['coupons:read']} />}>
                <Route path="/coupons" element={<CouponsPage />} />
              </Route>
              <Route element={<ProtectedRoute permissions={['banners:read']} />}>
                <Route path="/banners" element={<BannersPage />} />
              </Route>
              <Route element={<ProtectedRoute permissions={['notifications:send']} />}>
                <Route path="/messages" element={<MessagesPage />} />
              </Route>
              <Route element={<ProtectedRoute permissions={['theme:write']} />}>
                <Route path="/theme-studio" element={<ThemeStudioPage />} />
              </Route>
              <Route element={<ProtectedRoute permissions={['users:read', 'roles:read']} />}>
                <Route path="/staff" element={<StaffRolesPage />} />
              </Route>
              <Route element={<ProtectedRoute permissions={['audit:read']} />}>
                <Route path="/audit-logs" element={<AuditLogsPage />} />
              </Route>
              <Route element={<ProtectedRoute permissions={['settings:write']} />}>
                <Route path="/settings" element={<SettingsPage />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <FeedbackHost />
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
