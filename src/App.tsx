import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AdminLayout } from './layouts/AdminLayout';
import { connectAdminSocket } from './lib/socket';
import { AuditLogsPage } from './pages/AuditLogsPage';
import { CategoriesPage } from './pages/CategoriesPage';
import { CouponsPage } from './pages/CouponsPage';
import { CustomersPage } from './pages/CustomersPage';
import { DashboardPage } from './pages/DashboardPage';
import { LoginPage } from './pages/LoginPage';
import { OrdersPage } from './pages/OrdersPage';
import { ProductsPage } from './pages/ProductsPage';
import { SettingsPage } from './pages/SettingsPage';
import { StaffRolesPage } from './pages/StaffRolesPage';
import { ThemeStudioPage } from './pages/ThemeStudioPage';
import { useAuthStore } from './stores/authStore';
import { useThemeStore } from './stores/themeStore';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export function App() {
  const loadBootstrap = useThemeStore((s) => s.loadBootstrap);
  const initSession = useAuthStore((s) => s.initSession);
  const accessToken = useAuthStore((s) => s.accessToken);

  useEffect(() => {
    void loadBootstrap();
    void initSession();
  }, [loadBootstrap, initSession]);

  useEffect(() => {
    if (!accessToken) return;
    return connectAdminSocket(accessToken, {
      onOrderEvent: () => {
        void queryClient.invalidateQueries({ queryKey: ['orders'] });
        void queryClient.invalidateQueries({ queryKey: ['analytics-overview'] });
        void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      },
      onThemeUpdated: () => {
        void loadBootstrap();
      },
    });
  }, [accessToken, loadBootstrap]);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<AdminLayout />}>
              <Route path="/" element={<DashboardPage />} />
              <Route element={<ProtectedRoute permission="orders:read" />}>
                <Route path="/orders" element={<OrdersPage />} />
              </Route>
              <Route element={<ProtectedRoute permission="products:read" />}>
                <Route path="/products" element={<ProductsPage />} />
              </Route>
              <Route element={<ProtectedRoute permission="categories:read" />}>
                <Route path="/categories" element={<CategoriesPage />} />
              </Route>
              <Route element={<ProtectedRoute permission="customers:read" />}>
                <Route path="/customers" element={<CustomersPage />} />
              </Route>
              <Route element={<ProtectedRoute permission="coupons:read" />}>
                <Route path="/coupons" element={<CouponsPage />} />
              </Route>
              <Route element={<ProtectedRoute permission="theme:write" />}>
                <Route path="/theme-studio" element={<ThemeStudioPage />} />
              </Route>
              <Route element={<ProtectedRoute permission="users:read" />}>
                <Route path="/staff" element={<StaffRolesPage />} />
              </Route>
              <Route element={<ProtectedRoute permission="audit:read" />}>
                <Route path="/audit-logs" element={<AuditLogsPage />} />
              </Route>
              <Route element={<ProtectedRoute permission="settings:write" />}>
                <Route path="/settings" element={<SettingsPage />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
