import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import sessionManager, {
  isSessionExpired,
  handleSessionExpired,
  clearSession,
  startSessionWatchdog,
  TOKEN_KEY,
} from './utils/sessionManager';
import {
  getAdminProfile,
  adminLogout,
} from './api/adminService';
import AdminLoginForm from './components/AdminLoginForm';
import AdminProtectedRoute from './components/auth/AdminProtectedRoute';
import AdminNotFoundPage from './components/pages/AdminNotFoundPage';
import StarterPage from './components/pages/StarterPage';

// Import Dedicated Admin Support System Pages
import AdminSupportTicketsPage from './components/support/AdminSupportTicketsPage';
import AdminLiveHelpdeskPage from './components/support/AdminLiveHelpdeskPage';
import AdminContactInquiriesPage from './components/support/AdminContactInquiriesPage';
import AdminKnowledgeBasePage from './components/support/AdminKnowledgeBasePage';
import AdminSendNotificationPage from './components/support/AdminSendNotificationPage';

// Import Separate Business Entity Suite & Products/Services Pages
import AdminCategoryPage from './components/entities/AdminCategoryPage';
import AdminBusinessPage from './components/entities/AdminBusinessPage';
import AdminFreelancerPage from './components/entities/AdminFreelancerPage';
import AdminProductsPage from './components/products/AdminProductsPage';
import AdminServicesPage from './components/products/AdminServicesPage';
import AdminPackagesPage from './components/products/AdminPackagesPage';
import AdminCommissionSettingsPage from './components/products/AdminCommissionSettingsPage';

// Import Orders & Payments Suite Pages
import AdminOrdersPage from './components/sales/AdminOrdersPage';
import AdminPendingOrdersPage from './components/sales/AdminPendingOrdersPage';
import AdminDumpRequestsPage from './components/sales/AdminDumpRequestsPage';
import AdminPaymentHistoryPage from './components/sales/AdminPaymentHistoryPage';

// Import Income & Commissions Reporting Suite Pages
import AdminDirectIncomePage from './components/sales/AdminDirectIncomePage';
import AdminDirectIncomeDetailsPage from './components/sales/AdminDirectIncomeDetailsPage';
import AdminLevelIncomePage from './components/sales/AdminLevelIncomePage';
import AdminLevelIncomeDetailsPage from './components/sales/AdminLevelIncomeDetailsPage';

// Import User Management Suite Pages
import AdminUserDetailsPage from './components/users/AdminUserDetailsPage';
import AdminUserKycPage from './components/users/AdminUserKycPage';
import AdminAdvertiserRequestsPage from './components/users/AdminAdvertiserRequestsPage';
import AdminPayoutRequestsPage from './components/users/AdminPayoutRequestsPage';
import AdminPayoutHistoryPage from './components/users/AdminPayoutHistoryPage';
import AdminPayoutReportsPage from './components/users/AdminPayoutReportsPage';
import AdminRewardsPage from './components/users/AdminRewardsPage';
import AdminRewardsClaimPage from './components/users/AdminRewardsClaimPage';

// Import Content Management Pages
import AdminContentLibraryPage from './components/content/AdminContentLibraryPage';
import AdminContentSupportUploadsPage from './components/content/AdminContentSupportUploadsPage';
import AdminWhatsAppGroupsPage from './components/content/AdminWhatsAppGroupsPage';
import AdminAssociateGroupsPage from './components/content/AdminAssociateGroupsPage';
import AdminSettingsPage from './components/settings/AdminSettingsPage';
import AdminProfilePage from './components/profile/AdminProfilePage';
import AdminDashboardOverview from './components/dashboard/AdminDashboardOverview';
import AdminCentralLeadsPage from './components/leads/AdminCentralLeadsPage';
import AdminStaffRegistrationPage from './components/staff/AdminStaffRegistrationPage';
import AdminStaffDetailsPage from './components/staff/AdminStaffDetailsPage';
import { useBranding } from './utils/branding';

function App() {
  useBranding();
  const navigate = useNavigate();
  const [currentAdmin, setCurrentAdmin] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  // Check existing token on app load, enforce session expiry, and verify via backend /api/admin/me
  useEffect(() => {
    let cleanupWatchdog = null;

    const verifyAuth = async () => {
      const token = localStorage.getItem(TOKEN_KEY);
      if (!token) {
        setCheckingAuth(false);
        return;
      }

      // Check local inactivity or absolute session expiration first
      const { expired, reason } = isSessionExpired();
      if (expired) {
        handleSessionExpired(reason, false);
        setCurrentAdmin(null);
        setCheckingAuth(false);
        return;
      }

      try {
        const response = await getAdminProfile();
        if (response.status === 'success' && response.admin) {
          setCurrentAdmin(response.admin);
          cleanupWatchdog = startSessionWatchdog((expiryReason) => {
            setCurrentAdmin(null);
          });
        } else {
          clearSession('invalid_profile', false);
          setCurrentAdmin(null);
        }
      } catch (err) {
        console.error('Session verification error:', err);
        clearSession('verification_error', false);
        setCurrentAdmin(null);
      } finally {
        setCheckingAuth(false);
      }
    };

    verifyAuth();

    return () => {
      if (typeof cleanupWatchdog === 'function') {
        cleanupWatchdog();
      }
    };
  }, []);

  const handleLogout = () => {
    const activeToken = localStorage.getItem(TOKEN_KEY);
    clearSession('manual', false);
    setCurrentAdmin(null);
    navigate('/login', { replace: true });

    if (activeToken) {
      adminLogout(activeToken).catch(() => {});
    }
  };

  // Compatibility navigation handler for legacy internal components using onNavigate(tabKey)
  const handleNavigate = (target) => {
    const routeMap = {
      dashboard: '/dashboard',
      'staff-registration': '/staff/registration',
      'staff-details': '/staff/details',
      'entities-categories': '/entities/categories',
      'entities-businesses': '/entities/businesses',
      businesses: '/entities/businesses',
      'entities-freelancers': '/entities/freelancers',
      freelancers: '/entities/freelancers',
      'products-commissions': '/products/commission-settings',
      'commission-settings': '/products/commission-settings',
      'products-catalog': '/products/catalog',
      'services-listings': '/products/services',
      'products-packages': '/products/packages',
      'orders-pending': '/orders/pending',
      'orders-management': '/orders',
      'sales-reports': '/orders',
      'sales-create': '/orders',
      'orders-dump-requests': '/orders/dumps',
      'dump-payment-requests': '/orders/dumps',
      'payments-history': '/payments/history',
      'payments-receive': '/payments/history',
      'payments-reports': '/orders',
      'income-direct': '/income/direct-orders',
      'income-direct-orders': '/income/direct-orders',
      'direct-income': '/income/direct-orders',
      'income-level': '/income/level-orders',
      'income-level-orders': '/income/level-orders',
      'level-income': '/income/level-orders',
      'users-details': '/users',
      'users-kyc': '/users/kyc/new',
      'users-kyc-new': '/users/kyc/new',
      'users-kyc-rejected': '/users/kyc/rejected',
      'users-kyc-approved': '/users/kyc/approved',
      'users-advertiser-requests': '/users/advertiser-requests',
      'users-payout-requests': '/payouts/requests',
      'users-payout-history': '/payouts/history',
      'users-payout-reports': '/payouts/reports',
      'users-rewards': '/rewards',
      'users-rewards-claim': '/rewards/claims',
      'content-library': '/content/library',
      'content-upload': '/content/library',
      'content-support-uploads': '/content/support',
      'content-whatsapp-group': '/content/whatsapp-group',
      'content-associate-groups': '/content/associate-groups',
      'support-notifications': '/notifications',
      notifications: '/notifications',
      'support-tickets': '/support/tickets',
      'support-live': '/support/live',
      'support-contact': '/support/contact',
      'support-kb': '/support/kb',
      profile: '/profile',
      settings: '/settings',
      starter: '/starter',
    };

    const destination = routeMap[target] || (target.startsWith('/') ? target : `/${target}`);
    navigate(destination);
  };

  const wrapProtected = (component) => (
    <AdminProtectedRoute
      currentAdmin={currentAdmin}
      checkingAuth={checkingAuth}
      onLogout={handleLogout}
    >
      {component}
    </AdminProtectedRoute>
  );

  return (
    <Routes>
      {/* Root Path Redirect */}
      <Route
        path="/"
        element={
          checkingAuth ? (
            <div className="auth-page-container">
              <div className="spinner" style={{ width: '32px', height: '32px', borderColor: '#3b82f6 transparent transparent transparent' }}></div>
              <p style={{ marginTop: '1rem', color: '#64748b', fontSize: '0.875rem' }}>Loading Admin Session...</p>
            </div>
          ) : currentAdmin ? (
            <Navigate to="/dashboard" replace />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />

      {/* Public Auth Routes */}
      <Route
        path="/login"
        element={
          checkingAuth ? (
            <div className="auth-page-container">
              <div className="spinner" style={{ width: '32px', height: '32px', borderColor: '#3b82f6 transparent transparent transparent' }}></div>
              <p style={{ marginTop: '1rem', color: '#64748b', fontSize: '0.875rem' }}>Loading Admin Session...</p>
            </div>
          ) : currentAdmin ? (
            <Navigate to="/dashboard" replace />
          ) : (
            <AdminLoginForm onLoginSuccess={(admin) => setCurrentAdmin(admin)} />
          )
        }
      />
      <Route
        path="/forgot-password"
        element={
          checkingAuth ? (
            <div className="auth-page-container">
              <div className="spinner" style={{ width: '32px', height: '32px', borderColor: '#3b82f6 transparent transparent transparent' }}></div>
              <p style={{ marginTop: '1rem', color: '#64748b', fontSize: '0.875rem' }}>Loading Admin Session...</p>
            </div>
          ) : currentAdmin ? (
            <Navigate to="/dashboard" replace />
          ) : (
            <AdminLoginForm initialShowForgot={true} onLoginSuccess={(admin) => setCurrentAdmin(admin)} />
          )
        }
      />
      <Route
        path="/reset-password"
        element={
          checkingAuth ? (
            <div className="auth-page-container">
              <div className="spinner" style={{ width: '32px', height: '32px', borderColor: '#3b82f6 transparent transparent transparent' }}></div>
              <p style={{ marginTop: '1rem', color: '#64748b', fontSize: '0.875rem' }}>Loading Admin Session...</p>
            </div>
          ) : currentAdmin ? (
            <Navigate to="/dashboard" replace />
          ) : (
            <AdminLoginForm initialShowForgot={true} onLoginSuccess={(admin) => setCurrentAdmin(admin)} />
          )
        }
      />

      {/* Protected Admin Routes */}
      <Route
        path="/dashboard"
        element={wrapProtected(<AdminDashboardOverview currentAdmin={currentAdmin} onNavigate={handleNavigate} />)}
      />
      <Route
        path="/leads"
        element={wrapProtected(<AdminCentralLeadsPage />)}
      />

      {/* Staff Registration Suite */}
      <Route
        path="/staff/registration"
        element={wrapProtected(<AdminStaffRegistrationPage />)}
      />
      <Route
        path="/staff/details"
        element={wrapProtected(<AdminStaffDetailsPage />)}
      />

      {/* Business Entities Suite */}
      <Route
        path="/entities/categories"
        element={wrapProtected(<AdminCategoryPage onNavigate={handleNavigate} />)}
      />
      <Route
        path="/entities/businesses"
        element={wrapProtected(<AdminBusinessPage onNavigate={handleNavigate} />)}
      />
      <Route
        path="/entities/freelancers"
        element={wrapProtected(<AdminFreelancerPage onNavigate={handleNavigate} />)}
      />

      {/* Products & Services Suite */}
      <Route
        path="/products/catalog"
        element={wrapProtected(<AdminProductsPage />)}
      />
      <Route
        path="/products/services"
        element={wrapProtected(<AdminServicesPage />)}
      />
      <Route
        path="/products/packages"
        element={wrapProtected(<AdminPackagesPage />)}
      />
      <Route
        path="/products/commission-settings"
        element={wrapProtected(<AdminCommissionSettingsPage />)}
      />

      {/* Orders & Payments Suite */}
      <Route
        path="/orders/pending"
        element={wrapProtected(<AdminPendingOrdersPage onNavigate={handleNavigate} />)}
      />
      <Route
        path="/orders"
        element={wrapProtected(<AdminOrdersPage />)}
      />
      <Route
        path="/orders/dumps"
        element={wrapProtected(<AdminDumpRequestsPage onNavigate={handleNavigate} />)}
      />
      <Route
        path="/payments/history"
        element={wrapProtected(<AdminPaymentHistoryPage />)}
      />

      {/* Income & Commissions Reporting Suite */}
      <Route
        path="/income/direct-orders"
        element={wrapProtected(<AdminDirectIncomePage />)}
      />
      <Route
        path="/income/direct-orders/:orderId"
        element={wrapProtected(<AdminDirectIncomeDetailsPage />)}
      />
      <Route
        path="/income/level-orders"
        element={wrapProtected(<AdminLevelIncomePage />)}
      />
      <Route
        path="/income/level-orders/:orderId"
        element={wrapProtected(<AdminLevelIncomeDetailsPage />)}
      />

      {/* User Management Suite */}
      <Route
        path="/users"
        element={wrapProtected(<AdminUserDetailsPage />)}
      />
      <Route
        path="/users/kyc"
        element={<Navigate to="/users/kyc/new" replace />}
      />
      <Route
        path="/users/kyc/new"
        element={wrapProtected(<AdminUserKycPage sectionStatus="pending" />)}
      />
      <Route
        path="/users/kyc/rejected"
        element={wrapProtected(<AdminUserKycPage sectionStatus="rejected" />)}
      />
      <Route
        path="/users/kyc/approved"
        element={wrapProtected(<AdminUserKycPage sectionStatus="verified" />)}
      />
      <Route
        path="/users/advertiser-requests"
        element={wrapProtected(<AdminAdvertiserRequestsPage />)}
      />
      <Route
        path="/payouts/requests"
        element={wrapProtected(<AdminPayoutRequestsPage />)}
      />
      <Route
        path="/payouts/history"
        element={wrapProtected(<AdminPayoutHistoryPage />)}
      />
      <Route
        path="/payouts/reports"
        element={wrapProtected(<AdminPayoutReportsPage />)}
      />
      <Route
        path="/rewards"
        element={wrapProtected(<AdminRewardsPage />)}
      />
      <Route
        path="/rewards/claims"
        element={wrapProtected(<AdminRewardsClaimPage />)}
      />

      {/* Content Management Suite */}
      <Route
        path="/content/library"
        element={wrapProtected(<AdminContentLibraryPage />)}
      />
      <Route
        path="/content/support"
        element={wrapProtected(<AdminContentSupportUploadsPage />)}
      />
      <Route
        path="/content/whatsapp-group"
        element={wrapProtected(<AdminWhatsAppGroupsPage />)}
      />
      <Route
        path="/content/associate-groups"
        element={wrapProtected(<AdminAssociateGroupsPage />)}
      />

      {/* Support System Suite */}
      <Route
        path="/notifications"
        element={wrapProtected(<AdminSendNotificationPage />)}
      />
      <Route
        path="/support/tickets"
        element={wrapProtected(<AdminSupportTicketsPage currentAdmin={currentAdmin} />)}
      />
      <Route
        path="/support/live"
        element={wrapProtected(<AdminLiveHelpdeskPage currentAdmin={currentAdmin} />)}
      />
      <Route
        path="/support/contact"
        element={wrapProtected(<AdminContactInquiriesPage />)}
      />
      <Route
        path="/support/kb"
        element={wrapProtected(<AdminKnowledgeBasePage />)}
      />

      {/* System Settings & Starter Guide */}
      <Route
        path="/profile"
        element={wrapProtected(<AdminProfilePage currentAdmin={currentAdmin} />)}
      />
      <Route
        path="/settings"
        element={wrapProtected(<AdminSettingsPage />)}
      />
      <Route
        path="/starter"
        element={wrapProtected(<StarterPage />)}
      />

      {/* Backward-Compatible Route Aliases */}
      <Route path="/income" element={<Navigate to="/income/direct-orders" replace />} />
      <Route path="/admin/income/direct-orders" element={<Navigate to="/income/direct-orders" replace />} />
      <Route path="/admin/income/direct-orders/:orderId" element={wrapProtected(<AdminDirectIncomeDetailsPage />)} />
      <Route path="/admin/direct-income/:orderId" element={wrapProtected(<AdminDirectIncomeDetailsPage />)} />
      <Route path="/orders/direct-income" element={<Navigate to="/income/direct-orders" replace />} />
      <Route path="/admin/income/level-orders" element={<Navigate to="/income/level-orders" replace />} />
      <Route path="/admin/income/level-orders/:orderId" element={wrapProtected(<AdminLevelIncomeDetailsPage />)} />
      <Route path="/orders/level-income" element={<Navigate to="/income/level-orders" replace />} />
      <Route path="/orders/management" element={<Navigate to="/orders" replace />} />
      <Route path="/orders/dump-requests" element={<Navigate to="/orders/dumps" replace />} />
      <Route path="/sales" element={<Navigate to="/orders" replace />} />
      <Route path="/sales/reports" element={<Navigate to="/orders" replace />} />
      <Route path="/payments/ledger" element={<Navigate to="/payments/history" replace />} />
      <Route path="/payouts" element={<Navigate to="/payouts/requests" replace />} />

      {/* 404 Fallback Route */}
      <Route
        path="*"
        element={wrapProtected(<AdminNotFoundPage currentAdmin={currentAdmin} />)}
      />
    </Routes>
  );
}

export default App;
