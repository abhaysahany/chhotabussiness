import React, { Suspense, lazy, useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Building2 } from 'lucide-react';
import { useBranding } from './utils/branding';
import Layout from './layout/Layout';
import LandingPage from './pages/landing/LandingPage';
import CampaignUserResolver from './components/common/CampaignUserResolver';
import RouteSeo from './seo/RouteSeo';
import { normalizePath } from './seo/seoConfig';
import { CAMPAIGNS } from './config/campaigns';
import publicWatermarkLogo from './assets/vyapar-adnet.png';
import {
  getSystemStatus,
  getUserInfo,
  loginUser,
  registerUser,
  getCurrentUser,
  logoutUser,
  socialLoginUser,
  exchangeAdminImpersonationCode,
} from './api/userService';
import { redirectToSocialProvider, handleSocialOAuthCallback } from './utils/socialOAuth';
import sessionManager, {
  isSessionExpired,
  handleSessionExpired,
  clearSession,
  startSessionWatchdog,
  initSession,
  TOKEN_KEY,
} from './utils/sessionManager';

// Loaded on demand so visitors to the public pages don't download the member panel
const LoginForm = lazy(() => import('./components/LoginForm'));
const RegisterForm = lazy(() => import('./components/RegisterForm'));
const EmptyPage = lazy(() => import('./pages/EmptyPage'));
const DirectConnectionsPage = lazy(() => import('./pages/network/DirectConnectionsPage'));
const TeamConnectionsPage = lazy(() => import('./pages/network/TeamConnectionsPage'));
const GenealogyTreePage = lazy(() => import('./pages/network/GenealogyTreePage'));
const ReferralLinkPage = lazy(() => import('./pages/network/ReferralLinkPage'));
const WhatsAppGroupPage = lazy(() => import('./pages/social/WhatsAppGroupPage'));
const BusinessLinksPage = lazy(() => import('./pages/social/BusinessLinksPage'));
const PersonalProfile = lazy(() => import('./components/settings/PersonalProfile'));
const SecurityPassword = lazy(() => import('./components/settings/SecurityPassword'));
const KycVerification = lazy(() => import('./components/settings/KycVerification'));
const BankAccounts = lazy(() => import('./components/settings/BankAccounts'));
const SupportTickets = lazy(() => import('./components/support/SupportTickets'));
const LiveHelpdesk = lazy(() => import('./components/support/LiveHelpdesk'));
const KnowledgeBase = lazy(() => import('./components/support/KnowledgeBase'));
const ContactSupport = lazy(() => import('./components/support/ContactSupport'));
const PayoutHistory = lazy(() => import('./components/payouts/PayoutHistory'));
const RequestWithdrawal = lazy(() => import('./components/payouts/RequestWithdrawal'));
const RewardDetails = lazy(() => import('./components/payments/RewardDetails'));
const AvailableRewards = lazy(() => import('./components/payments/AvailableRewards'));
const RewardItemDetailPage = lazy(() => import('./components/payments/RewardItemDetailPage'));
const RewardsClaimed = lazy(() => import('./components/payments/RewardsClaimed'));
const BaseCommission = lazy(() => import('./components/payments/BaseCommission'));
const TeamCommission = lazy(() => import('./components/payments/TeamCommission'));
const PaymentTransactions = lazy(() => import('./components/payments/PaymentTransactions'));
const DashboardOverview = lazy(() => import('./components/dashboard/DashboardOverview'));
const BusinessReportsPage = lazy(() => import('./pages/BusinessReportsPage'));
const SalesReportPage = lazy(() => import('./pages/reports/SalesReportPage'));
const RevenueAnalyticsPage = lazy(() => import('./pages/reports/RevenueAnalyticsPage'));
const MlmEarningsPage = lazy(() => import('./pages/reports/MlmEarningsPage'));
const TaxLedgerPage = lazy(() => import('./pages/reports/TaxLedgerPage'));
const UserProductsServicesPage = lazy(() => import('./pages/UserProductsServicesPage'));
const UserSocialPlatformsPage = lazy(() => import('./pages/UserSocialPlatformsPage'));
const UserMediaContentPage = lazy(() => import('./pages/UserMediaContentPage'));
const UserContentSupportPage = lazy(() => import('./pages/UserContentSupportPage'));
const UserNotificationsPage = lazy(() => import('./pages/UserNotificationsPage'));
const TermsAndConditionsPage = lazy(() => import('./pages/TermsAndConditionsPage'));
const PrivacyPolicyPage = lazy(() => import('./pages/PrivacyPolicyPage'));
const DisclaimerPage = lazy(() => import('./pages/DisclaimerPage'));
const DirectIncomePage = lazy(() => import('./pages/income/DirectIncomePage'));
const MemberDirectIncomeDetailsPage = lazy(() => import('./pages/income/MemberDirectIncomeDetailsPage'));
const LevelIncomePage = lazy(() => import('./pages/income/LevelIncomePage'));
const LevelIncomeDetailsPage = lazy(() => import('./pages/income/LevelIncomeDetailsPage'));
const MyIncomePage = lazy(() => import('./pages/income/MyIncomePage'));
const SponsorOnboardingPage = lazy(() => import('./pages/SponsorOnboardingPage'));
const PublicUserProfilePage = lazy(() => import('./pages/PublicUserProfilePage'));
const AdvertiserRequestPage = lazy(() => import('./pages/AdvertiserRequestPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

// Canonical route mapping for legacy keys and aliases
export const pageToRouteMap = {
  // Main
  'onboarding/sponsor': '/onboarding/sponsor',
  'sponsor-onboarding': '/onboarding/sponsor',
  dashboard: '/dashboard',
  sales: '/dashboard',
  'advertiser-request': '/advertiser-request',

  // Income
  'my-income': '/my-income',
  income: '/my-income',
  'income-overview': '/my-income',
  'income-all': '/my-income',
  'direct-income': '/direct-income',
  'income-direct': '/direct-income',
  'user-income-direct': '/direct-income',
  'level-income': '/level-income',
  'level-income-details': '/level-income/details',
  'income-levels': '/level-income',
  'income-levels-details': '/level-income/details',
  'user-income-levels': '/level-income',

  // Network / Connections
  'network/direct': '/network/direct',
  'network-direct': '/network/direct',
  'connections-downlines': '/network/direct',
  'network/team': '/network/team',
  'network-team': '/network/team',
  'connections-team': '/network/team',
  'network/genealogy': '/network/genealogy',
  'network-tree': '/network/genealogy',
  'network-genealogy': '/network/genealogy',
  network: '/network/genealogy',
  'connections-sponsor': '/network/genealogy',
  'network/referral': '/network/referral',
  'network-referral': '/network/referral',
  'connections-referral': '/network/referral',

  // Social Networks
  'social-networks': '/social-networks/whatsapp-group',
  'social-networks/whatsapp-group': '/social-networks/whatsapp-group',
  'social-networks-whatsapp-group': '/social-networks/whatsapp-group',
  'whatsapp-group': '/social-networks/whatsapp-group',
  'social-networks/business-group': '/social-networks/whatsapp-group',
  'social-networks-business-group': '/social-networks/whatsapp-group',
  'business-group': '/social-networks/whatsapp-group',
  'social-networks/social-platform': '/social-networks/social-platform',
  'social-networks-social-platform': '/social-networks/social-platform',
  'social-platform': '/social-networks/social-platform',
  'social-networks/business-links': '/social-networks/business-links',
  'social-networks-business-links': '/social-networks/business-links',
  'business-links': '/social-networks/business-links',

  // Settings & Profile
  profile: '/profile',
  'profile/security': '/profile/security',
  'profile-security': '/profile/security',
  security: '/profile/security',
  'security-password': '/profile/security',
  'profile/kyc': '/profile/kyc',
  'profile-kyc': '/profile/kyc',
  'kyc-verification': '/profile/kyc',
  kyc: '/profile/kyc',
  'profile/bank': '/profile/bank',
  'profile-bank': '/profile/bank',
  bank: '/profile/bank',
  'bank-accounts': '/profile/bank',

  // Payouts
  'payouts/current': '/payouts/history',
  'current-payouts': '/payouts/history',
  'payouts/history': '/payouts/history',
  'payout-history': '/payouts/history',
  'payouts/withdraw': '/payouts/withdraw',
  'payout-withdraw': '/payouts/withdraw',

  // Payments & Rewards
  'payments/rewards': '/payments/rewards',
  'reward-overview': '/payments/rewards',
  'reward-details': '/payments/rewards',
  'payments/rewards/available': '/payments/rewards/available',
  'available-rewards': '/payments/rewards/available',
  'payments-rewards-available': '/payments/rewards/available',
  'payments/rewards-claimed': '/payments/rewards-claimed',
  'payments/rewards/claimed': '/payments/rewards-claimed',
  'rewards-claimed': '/payments/rewards-claimed',
  'payments/base-commission': '/payments/base-commission',
  'base-commission': '/payments/base-commission',
  'payments/team-commission': '/payments/team-commission',
  'team-commission': '/payments/team-commission',
  'payments/transactions': '/payments/transactions',
  'payment-transactions': '/payments/transactions',

  // Business Directory & Entities
  'business/directory': '/business/directory',
  'business-entities': '/business/directory',
  'business-entities-all': '/business/directory',
  'business-reports': '/business/directory',
  'business/registered-businesses': '/business/registered-businesses',
  'business-entities-biz': '/business/registered-businesses',
  'business-reports-biz': '/business/registered-businesses',
  'business/registered-freelancers': '/business/registered-freelancers',
  'business-entities-free': '/business/registered-freelancers',
  'business-reports-free': '/business/registered-freelancers',

  // Reports
  'reports/sales': '/reports/sales',
  'reports-sales': '/reports/sales',
  'reports-sales-performance': '/reports/sales',
  'reports/revenue': '/reports/revenue',
  'reports-revenue': '/reports/revenue',
  'reports-revenue-analytics': '/reports/revenue',
  'reports/mlm': '/reports/mlm',
  'reports-mlm': '/reports/mlm',
  'reports-team-performance': '/reports/mlm',
  'reports/tax': '/reports/tax',
  'reports-tax': '/reports/tax',
  'reports-tax-audit': '/reports/tax',

  // Content Management
  'content/products-services': '/content/products-services',
  'content-products-services': '/content/products-services',
  'products-services': '/content/products-services',
  'content/library': '/content/library',
  'content-library': '/content/library',
  'content-media': '/content/library',
  'content-banners': '/content/library',
  'content-posts': '/content/library',
  'content/social-platforms': '/social-networks/social-platform',
  'content-social-platforms': '/social-networks/social-platform',
  'social-platforms': '/social-networks/social-platform',
  'content/support': '/content/support',
  'content-support': '/content/support',
  'content-faq': '/content/support',

  // Support
  notifications: '/notifications',
  'support-notifications': '/notifications',
  'support/tickets': '/support/tickets',
  'support-tickets': '/support/tickets',
  'support/live': '/support/live',
  'support-live': '/support/live',
  'support/kb': '/support/kb',
  'support-kb': '/support/kb',
  'support/contact': '/support/contact',
  'support-contact': '/support/contact',

  // Public / Informational
  landing: '/',
  home: '/',
  login: '/login',
  register: '/register',
  terms: '/terms',
  'terms-conditions': '/terms',
  privacy: '/privacy',
  'privacy-policy': '/privacy',
  disclaimer: '/disclaimer',
  empty: '/empty',
  notFound: '/404',
  404: '/404',
};

const STATIC_PUBLIC_PATHS = new Set(['/', '/privacy', '/terms', '/disclaimer']);

// Loading Screen Component
function LoadingScreen({ appName }) {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--van-bg-app)', padding: '1rem' }}>
      <div style={{ background: '#ffffff', borderRadius: '10px', padding: '2.5rem 2rem', textAlign: 'center', boxShadow: '0 20px 45px -10px rgba(15, 76, 129, 0.08)', border: '1px solid #E2E8F0', maxWidth: '380px', width: '100%' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.65rem', marginBottom: '1rem' }}>
          <div style={{ width: '42px', height: '42px', borderRadius: '12px', background: 'linear-gradient(135deg, #0F4C81 0%, #1e3a5f 100%)', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(15, 76, 129, 0.2)' }}>
            <Building2 size={24} />
          </div>
          <div style={{ fontFamily: 'Poppins, sans-serif', fontSize: 'var(--van-fs-h2)', fontWeight: 900, color: '#0F4C81', letterSpacing: '-0.03em' }}>
            {appName}
          </div>
        </div>
        <p style={{ color: '#64748B', fontSize: '0.88rem', margin: 0 }}>Connecting to partner portal...</p>
      </div>
    </div>
  );
}

// Protected Route Guard (enforces authenticated user)
function ProtectedRoute({ user, loading, appName }) {
  const location = useLocation();

  if (loading) {
    return <LoadingScreen appName={appName} />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (user.sponsor_onboarding_status === 'pending' || user.has_pending_sponsor_onboarding) {
    return <Navigate to="/onboarding/sponsor" replace />;
  }

  return <Outlet />;
}

// Public Route Guard with Global Floating Background Watermark for All Public Pages
function PublicRoute({ user, loading, appName, logoUrl, redirectIfAuthenticated = true }) {
  if (loading) {
    return <LoadingScreen appName={appName} />;
  }

  if (user && redirectIfAuthenticated) {
    if (user.sponsor_onboarding_status === 'pending' || user.has_pending_sponsor_onboarding) {
      return <Navigate to="/onboarding/sponsor" replace />;
    }
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="van-public-shell">
      {/* Global Floating Centered Background Watermark for All Public Pages */}
      <div className="van-public-watermark-wrap" aria-hidden="true">
        <img
          src={logoUrl || publicWatermarkLogo}
          alt=""
          className="van-public-watermark-logo"
          onError={(e) => {
            if (e.currentTarget.src !== publicWatermarkLogo) {
              e.currentTarget.src = publicWatermarkLogo;
            }
          }}
        />
      </div>
      <div className="van-public-content">
        <Outlet />
      </div>
    </div>
  );
}

// Master Layout Wrapper for User Panel
function UserPanelLayout({ user, onLogout, onNavigate }) {
  const location = useLocation();

  return (
    <Layout
      activePage={location.pathname}
      onNavigate={onNavigate}
      user={user}
      onLogout={onLogout}
    >
      <Suspense fallback={null}>
        <Outlet />
      </Suspense>
    </Layout>
  );
}

// Main App Inner Router Component
export function AppContent() {
  const { appName, logoUrl } = useBranding();
  const navigate = useNavigate();
  const location = useLocation();

  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('user_token'));
  // Static public pages render immediately for guests; everything else waits for the session check
  const [loading, setLoading] = useState(
    () => !STATIC_PUBLIC_PATHS.has(normalizePath(location.pathname)) || Boolean(localStorage.getItem(TOKEN_KEY))
  );
  const [status, setStatus] = useState(null);
  const [userInfo, setUserInfo] = useState(null);
  const [error, setError] = useState(null);

  // General navigation handler supporting canonical paths and legacy keys
  const handleNavigate = (pathOrKey) => {
    if (!pathOrKey) return;
    const cleanKey = pathOrKey.startsWith('/') ? pathOrKey.slice(1) : pathOrKey;
    const target = pageToRouteMap[pathOrKey] || pageToRouteMap[cleanKey] || (pathOrKey.startsWith('/') ? pathOrKey : `/${pathOrKey}`);
    navigate(target);
  };

  // Check auth status, Admin Impersonation Code, & Social OAuth Redirect Callback on mount
  useEffect(() => {
    let isMounted = true;

    const initAuth = async () => {
      try {
        if (window.location.pathname.startsWith('/impersonate')) {
          const params = new URLSearchParams(window.location.search);
          const code = params.get('code');
          if (code) {
            try {
              const res = await exchangeAdminImpersonationCode(code);
              if (!isMounted) return;
              if (res?.token && res?.user) {
                initSession(res.token, { rememberMe: false });
                setToken(res.token);
                setUser(res.user);
                startSessionWatchdog(() => {
                  setUser(null);
                  setToken(null);
                });
                const isPending =
                  res.requires_sponsor_onboarding ||
                  res.user?.sponsor_onboarding_status === 'pending' ||
                  res.user?.has_pending_sponsor_onboarding;
                navigate(isPending ? '/onboarding/sponsor' : '/dashboard', { replace: true });
                setLoading(false);
                return;
              }
            } catch (impErr) {
              console.error('Direct login exchange failed:', impErr);
            }
          }
          if (isMounted) {
            navigate('/login', { replace: true });
            setLoading(false);
          }
          return;
        }
      } catch (impGuardErr) {
        console.error('Impersonation guard error:', impGuardErr);
      }

      try {
        const handled = await handleSocialOAuthCallback(handleSocialLogin, (errMsg) => {
          console.error('Social OAuth Callback Error:', errMsg);
        });
        if (handled) {
          setLoading(false);
          return;
        }
      } catch (oauthErr) {
        console.error('OAuth Callback error:', oauthErr);
      }

      const storedToken = localStorage.getItem(TOKEN_KEY);
      if (storedToken) {
        // 1. Authoritative local idle and absolute expiry check
        const { expired, reason } = isSessionExpired();
        if (expired) {
          handleSessionExpired(reason, false);
          setUser(null);
          setToken(null);
          setLoading(false);
          return;
        }

        try {
          const res = await getCurrentUser();
          setUser(res.user);
          startSessionWatchdog(() => {
            setUser(null);
            setToken(null);
          });
        } catch (err) {
          console.error('Session verification error:', err);
          clearSession('invalid_session', false);
          setUser(null);
          setToken(null);
        }
      }
      if (isMounted) {
        setLoading(false);
      }
    };
    initAuth();
    return () => {
      isMounted = false;
    };
  }, []);

  // Capture and persist referral code across navigation (?ref=, ?sponsor=, ?code=)
  useEffect(() => {
    try {
      const params = new URLSearchParams(location.search || window.location.search);
      const ref =
        params.get('ref') ||
        params.get('sponsor') ||
        params.get('sponsor_id') ||
        params.get('code') ||
        params.get('r');

      if (ref && ref.trim()) {
        const clean = ref.trim();
        sessionStorage.setItem('vyapar_referral_code', clean);
        localStorage.setItem('vyapar_referral_code', clean);
      }
    } catch {
      // ignore
    }
  }, [location.search]);

  // Fetch dashboard info when authenticated
  useEffect(() => {
    if (user) {
      fetchDashboardData();
    }
  }, [user]);

  const fetchDashboardData = async () => {
    setError(null);
    try {
      const [statusRes, userRes] = await Promise.all([
        getSystemStatus(),
        getUserInfo(),
      ]);
      setStatus(statusRes);
      setUserInfo(userRes);
    } catch (err) {
      console.error('Dashboard fetch error:', err);
      setError(err.message || 'Failed to load user portal data');
    }
  };

  const handleLogin = async (credentials) => {
    const res = await loginUser(credentials);
    if (res.token) {
      initSession(res.token, { rememberMe: credentials?.rememberMe });
      setToken(res.token);
      setUser(res.user);
      const from = location.state?.from?.pathname || '/dashboard';
      navigate(from, { replace: true });
    }
  };

  const handleRegister = async (userData) => {
    const res = await registerUser(userData);
    if (res.token) {
      initSession(res.token, { rememberMe: false });
      setToken(res.token);
      setUser(res.user);
      navigate('/dashboard', { replace: true });
    }
  };

  const handleSocialLogin = async (socialData) => {
    const res = await socialLoginUser(socialData);
    if (res.token) {
      initSession(res.token, { rememberMe: false });
      setToken(res.token);
      setUser(res.user);
      navigate('/dashboard', { replace: true });
    }
  };

  const handleOnboardingComplete = (updatedUser) => {
    setUser(updatedUser);
    navigate('/dashboard', { replace: true });
  };

  const handleGoogleAuthSuccess = (res) => {
    if (res?.token) {
      initSession(res.token, { rememberMe: false });
      setToken(res.token);
      setUser(res.user);
      const isPending = res.requires_sponsor_onboarding ||
        res.user?.sponsor_onboarding_status === 'pending' ||
        res.user?.has_pending_sponsor_onboarding;
      if (isPending) {
        navigate('/onboarding/sponsor', { replace: true });
      } else {
        navigate('/dashboard', { replace: true });
      }
    }
  };

  const handleLogout = () => {
    const activeToken = token || localStorage.getItem(TOKEN_KEY);
    clearSession('manual', false);
    setToken(null);
    setUser(null);
    navigate('/login', { replace: true });

    if (activeToken) {
      logoutUser(activeToken).catch(() => {});
    }
  };

  return (
    <Suspense fallback={<LoadingScreen appName={appName} />}>
    <RouteSeo />
    <Routes>
      {/* ============================================================== */}
      {/* PUBLIC ROUTES (Landing, Login, Register)                      */}
      {/* ============================================================== */}
      <Route element={<PublicRoute user={user} loading={loading} appName={appName} logoUrl={logoUrl} redirectIfAuthenticated={false} />}>
        {/* Root Route: Shows Landing Page if guest, redirects to /dashboard if logged in */}
        <Route
          path="/"
          element={
            user ? (
              user.sponsor_onboarding_status === 'pending' || user.has_pending_sponsor_onboarding ? (
                <Navigate to="/onboarding/sponsor" replace />
              ) : (
                <Navigate to="/dashboard" replace />
              )
            ) : (
              <LandingPage
                onLoginClick={() => handleNavigate('/login')}
                onRegisterClick={() => handleNavigate('/register')}
              />
            )
          }
        />
        <Route path="/landing" element={<Navigate to="/" replace />} />
        <Route path="/home" element={<Navigate to="/" replace />} />

        {/* Legal Pages (Accessible publicly or by logged-in users) */}
        <Route
          path="/privacy"
          element={
            <div className="van-legal-shell">
              <div className="van-legal-topbar">
                <div className="van-legal-topbar-actions">
                  <button
                    type="button"
                    onClick={() => handleNavigate(user ? '/dashboard' : '/')}
                    style={{ background: '#0F4C81', color: '#ffffff', border: 'none', padding: '0.6rem 1.2rem', borderRadius: '8px', fontWeight: '700', fontSize: '0.85rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                  >
                    ← {user ? 'Back to Dashboard' : 'Back to Homepage'}
                  </button>
                  {!user && (
                    <button
                      type="button"
                      onClick={() => handleNavigate('/register')}
                      style={{ background: '#FF7A00', color: '#ffffff', border: 'none', padding: '0.6rem 1.2rem', borderRadius: '8px', fontWeight: '700', fontSize: '0.85rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                    >
                      Register as Partner
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleNavigate('/terms')}
                  style={{ background: '#f1f5f9', color: '#334155', border: '1px solid #cbd5e1', padding: '0.6rem 1rem', borderRadius: '8px', fontWeight: '600', fontSize: '0.82rem', cursor: 'pointer' }}
                >
                  View Terms & Conditions →
                </button>
              </div>
              <PrivacyPolicyPage onNavigate={(page) => handleNavigate(page === 'dashboard' ? (user ? '/dashboard' : '/register') : page)} />
            </div>
          }
        />
        <Route path="/privacy-policy" element={<Navigate to="/privacy" replace />} />

        <Route
          path="/terms"
          element={
            <div className="van-legal-shell">
              <div className="van-legal-topbar">
                <div className="van-legal-topbar-actions">
                  <button
                    type="button"
                    onClick={() => handleNavigate(user ? '/dashboard' : '/')}
                    style={{ background: '#0F4C81', color: '#ffffff', border: 'none', padding: '0.6rem 1.2rem', borderRadius: '8px', fontWeight: '700', fontSize: '0.85rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                  >
                    ← {user ? 'Back to Dashboard' : 'Back to Homepage'}
                  </button>
                  {!user && (
                    <button
                      type="button"
                      onClick={() => handleNavigate('/register')}
                      style={{ background: '#FF7A00', color: '#ffffff', border: 'none', padding: '0.6rem 1.2rem', borderRadius: '8px', fontWeight: '700', fontSize: '0.85rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                    >
                      Register as Partner
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleNavigate('/privacy')}
                  style={{ background: '#f1f5f9', color: '#334155', border: '1px solid #cbd5e1', padding: '0.6rem 1rem', borderRadius: '8px', fontWeight: '600', fontSize: '0.82rem', cursor: 'pointer' }}
                >
                  View Privacy Policy →
                </button>
              </div>
              <TermsAndConditionsPage onNavigate={(page) => handleNavigate(page === 'dashboard' ? (user ? '/dashboard' : '/register') : page)} />
            </div>
          }
        />
        <Route path="/terms-conditions" element={<Navigate to="/terms" replace />} />

        <Route
          path="/disclaimer"
          element={
            <div className="van-legal-shell">
              <div className="van-legal-topbar">
                <div className="van-legal-topbar-actions">
                  <button
                    type="button"
                    onClick={() => handleNavigate(user ? '/dashboard' : '/')}
                    style={{ background: '#071B49', color: '#ffffff', border: 'none', padding: '0.6rem 1.2rem', borderRadius: '8px', fontWeight: '700', fontSize: '0.85rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                  >
                    ← {user ? 'Back to Dashboard' : 'Back to Homepage'}
                  </button>
                  {!user && (
                    <button
                      type="button"
                      onClick={() => handleNavigate('/register')}
                      style={{ background: '#13C66A', color: '#06132F', border: 'none', padding: '0.6rem 1.2rem', borderRadius: '8px', fontWeight: '800', fontSize: '0.85rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                    >
                      Get Started
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleNavigate('/terms')}
                  style={{ background: '#f1f5f9', color: '#334155', border: '1px solid #cbd5e1', padding: '0.6rem 1rem', borderRadius: '8px', fontWeight: '600', fontSize: '0.82rem', cursor: 'pointer' }}
                >
                  View Terms & Conditions →
                </button>
              </div>
              <DisclaimerPage onNavigate={(page) => handleNavigate(page === 'dashboard' ? (user ? '/dashboard' : '/register') : `/${page}`)} />
            </div>
          }
        />
      </Route>

      {/* Auth Entry Routes (Redirect to /dashboard if already logged in) */}
      <Route element={<PublicRoute user={user} loading={loading} appName={appName} logoUrl={logoUrl} redirectIfAuthenticated={true} />}>
        <Route
          path="/login"
          element={
            <LoginForm
              onLoginSuccess={handleLogin}
              onGoogleSuccess={handleGoogleAuthSuccess}
              onSwitchToRegister={() => handleNavigate('/register')}
              onBackToHome={() => handleNavigate('/')}
              onSocialClick={(provider) => redirectToSocialProvider(provider, 'login')}
              onOpenLegalPage={(page) => handleNavigate(page === 'terms' ? '/terms' : '/privacy')}
            />
          }
        />
        <Route
          path="/register"
          element={
            <RegisterForm
              onRegisterSuccess={handleRegister}
              onGoogleSuccess={handleGoogleAuthSuccess}
              onSwitchToLogin={() => handleNavigate('/login')}
              onBackToHome={() => handleNavigate('/')}
              onSocialClick={(provider) => redirectToSocialProvider(provider, 'register')}
              onOpenLegalPage={(page) => handleNavigate(page === 'terms' ? '/terms' : '/privacy')}
            />
          }
        />
        <Route
          path="/register/:refCode"
          element={
            <RegisterForm
              onRegisterSuccess={handleRegister}
              onGoogleSuccess={handleGoogleAuthSuccess}
              onSwitchToLogin={() => handleNavigate('/login')}
              onBackToHome={() => handleNavigate('/')}
              onSocialClick={(provider) => redirectToSocialProvider(provider, 'register')}
              onOpenLegalPage={(page) => handleNavigate(page === 'terms' ? '/terms' : '/privacy')}
            />
          }
        />
      </Route>

      {/* Direct Admin-to-User Login Exchange Route */}
      <Route path="/impersonate" element={<LoadingScreen appName={appName} />} />

      {/* Standalone Sponsor ID Onboarding Route */}
      <Route
        path="/onboarding/sponsor"
        element={
          loading ? (
            <LoadingScreen appName={appName} />
          ) : !user ? (
            <Navigate to="/login" replace />
          ) : !(user.sponsor_onboarding_status === 'pending' || user.has_pending_sponsor_onboarding) ? (
            <Navigate to="/dashboard" replace />
          ) : (
            <SponsorOnboardingPage
              user={user}
              onComplete={handleOnboardingComplete}
              onLogout={handleLogout}
            />
          )
        }
      />

      {/* ============================================================== */}
      {/* PROTECTED ROUTES (Requires Active Member Authentication)      */}
      {/* ============================================================== */}
      <Route element={<ProtectedRoute user={user} loading={loading} appName={appName} />}>
        <Route element={<UserPanelLayout user={user} onLogout={handleLogout} onNavigate={handleNavigate} />}>

          {/* 1. Dashboard Overview */}
          <Route path="/dashboard" element={<DashboardOverview user={user} onNavigate={handleNavigate} />} />
          <Route path="/sales" element={<Navigate to="/dashboard" replace />} />
          <Route path="/advertiser-request" element={<AdvertiserRequestPage user={user} onUpdateUser={setUser} />} />

          {/* 2. My Income Suite */}
          <Route path="/my-income" element={<MyIncomePage user={user} onNavigate={handleNavigate} />} />
          <Route path="/income" element={<Navigate to="/my-income" replace />} />
          <Route path="/income-overview" element={<Navigate to="/my-income" replace />} />
          <Route path="/income-all" element={<Navigate to="/my-income" replace />} />

          <Route path="/direct-income" element={<DirectIncomePage user={user} onNavigate={handleNavigate} />} />
          <Route path="/direct-income/:orderId" element={<MemberDirectIncomeDetailsPage user={user} onNavigate={handleNavigate} />} />
          <Route path="/income/direct-orders/:orderId" element={<Navigate to="/direct-income/:orderId" replace />} />
          <Route path="/income-direct" element={<Navigate to="/direct-income" replace />} />
          <Route path="/user-income-direct" element={<Navigate to="/direct-income" replace />} />

          <Route path="/level-income" element={<LevelIncomePage user={user} onNavigate={handleNavigate} />} />
          <Route path="/level-income/details" element={<LevelIncomeDetailsPage user={user} onNavigate={handleNavigate} />} />
          <Route path="/level-income/details/:orderId" element={<LevelIncomeDetailsPage user={user} onNavigate={handleNavigate} />} />
          <Route path="/level-income/:orderId" element={<LevelIncomeDetailsPage user={user} onNavigate={handleNavigate} />} />
          <Route path="/income-levels" element={<Navigate to="/level-income" replace />} />
          <Route path="/user-income-levels" element={<Navigate to="/level-income" replace />} />

          {/* 3. Network & Connections */}
          <Route path="/network/direct" element={<DirectConnectionsPage user={user} onNavigate={handleNavigate} />} />
          <Route path="/network-direct" element={<Navigate to="/network/direct" replace />} />
          <Route path="/connections-downlines" element={<Navigate to="/network/direct" replace />} />

          <Route path="/network/team" element={<TeamConnectionsPage user={user} onNavigate={handleNavigate} />} />
          <Route path="/network-team" element={<Navigate to="/network/team" replace />} />
          <Route path="/connections-team" element={<Navigate to="/network/team" replace />} />

          <Route path="/network/genealogy" element={<GenealogyTreePage user={user} onNavigate={handleNavigate} />} />
          <Route path="/network" element={<Navigate to="/network/genealogy" replace />} />
          <Route path="/network-tree" element={<Navigate to="/network/genealogy" replace />} />
          <Route path="/network-genealogy" element={<Navigate to="/network/genealogy" replace />} />
          <Route path="/connections-sponsor" element={<Navigate to="/network/genealogy" replace />} />

          <Route path="/network/referral" element={<ReferralLinkPage user={user} onNavigate={handleNavigate} />} />
          <Route path="/network-referral" element={<Navigate to="/network/referral" replace />} />
          <Route path="/connections-referral" element={<Navigate to="/network/referral" replace />} />

          {/* 3b. Social Networks */}
          <Route path="/social-networks" element={<Navigate to="/social-networks/whatsapp-group" replace />} />
          <Route path="/social-networks/whatsapp-group" element={<WhatsAppGroupPage user={user} />} />
          <Route path="/social-networks-whatsapp-group" element={<Navigate to="/social-networks/whatsapp-group" replace />} />
          <Route path="/whatsapp-group" element={<Navigate to="/social-networks/whatsapp-group" replace />} />
          <Route path="/social-networks/business-group" element={<Navigate to="/social-networks/whatsapp-group" replace />} />
          <Route path="/social-networks-business-group" element={<Navigate to="/social-networks/whatsapp-group" replace />} />
          <Route path="/business-group" element={<Navigate to="/social-networks/whatsapp-group" replace />} />

          <Route path="/social-networks/social-platform" element={<UserSocialPlatformsPage user={user} onNavigate={handleNavigate} />} />
          <Route path="/social-networks-social-platform" element={<Navigate to="/social-networks/social-platform" replace />} />
          <Route path="/social-networks/social-platforms" element={<Navigate to="/social-networks/social-platform" replace />} />
          <Route path="/social-platform" element={<Navigate to="/social-networks/social-platform" replace />} />

          <Route path="/social-networks/business-links" element={<BusinessLinksPage user={user} />} />
          <Route path="/social-networks-business-links" element={<Navigate to="/social-networks/business-links" replace />} />
          <Route path="/business-links" element={<Navigate to="/social-networks/business-links" replace />} />

          {/* 4. Settings & Profile */}
          <Route path="/profile" element={<PersonalProfile user={user} onNavigate={handleNavigate} onUpdateUser={setUser} />} />
          <Route path="/profile/security" element={<SecurityPassword user={user} onNavigate={handleNavigate} />} />
          <Route path="/security" element={<Navigate to="/profile/security" replace />} />
          <Route path="/security-password" element={<Navigate to="/profile/security" replace />} />
          <Route path="/profile-security" element={<Navigate to="/profile/security" replace />} />

          <Route path="/profile/kyc" element={<KycVerification user={user} onNavigate={handleNavigate} />} />
          <Route path="/kyc" element={<Navigate to="/profile/kyc" replace />} />
          <Route path="/profile-kyc" element={<Navigate to="/profile/kyc" replace />} />
          <Route path="/kyc-verification" element={<Navigate to="/profile/kyc" replace />} />

          <Route path="/profile/bank" element={<BankAccounts user={user} onNavigate={handleNavigate} />} />
          <Route path="/bank" element={<Navigate to="/profile/bank" replace />} />
          <Route path="/bank-accounts" element={<Navigate to="/profile/bank" replace />} />
          <Route path="/profile-bank" element={<Navigate to="/profile/bank" replace />} />

          {/* 5. Payouts & Withdrawals */}
          <Route path="/payouts/current" element={<Navigate to="/payouts/history" replace />} />
          <Route path="/current-payouts" element={<Navigate to="/payouts/history" replace />} />

          <Route path="/payouts/history" element={<PayoutHistory user={user} onNavigate={handleNavigate} />} />
          <Route path="/payout-history" element={<Navigate to="/payouts/history" replace />} />

          <Route path="/payouts/withdraw" element={<RequestWithdrawal user={user} onNavigate={handleNavigate} />} />
          <Route path="/payout-withdraw" element={<Navigate to="/payouts/withdraw" replace />} />

          {/* 6. Payments & Earnings */}
          <Route path="/payments/rewards" element={<RewardDetails user={user} onNavigate={handleNavigate} />} />
          <Route path="/payments/rewards/available" element={<AvailableRewards user={user} onNavigate={handleNavigate} />} />
          <Route path="/available-rewards" element={<Navigate to="/payments/rewards/available" replace />} />
          <Route path="/payments/rewards/:rewardId" element={<RewardItemDetailPage user={user} onNavigate={handleNavigate} />} />
          <Route path="/reward-details" element={<Navigate to="/payments/rewards" replace />} />

          <Route path="/payments/rewards-claimed" element={<RewardsClaimed user={user} onNavigate={handleNavigate} />} />
          <Route path="/payments/rewards/claimed" element={<Navigate to="/payments/rewards-claimed" replace />} />
          <Route path="/rewards-claimed" element={<Navigate to="/payments/rewards-claimed" replace />} />

          <Route path="/payments/base-commission" element={<BaseCommission user={user} />} />
          <Route path="/base-commission" element={<Navigate to="/payments/base-commission" replace />} />

          <Route path="/payments/team-commission" element={<TeamCommission user={user} />} />
          <Route path="/team-commission" element={<Navigate to="/payments/team-commission" replace />} />

          <Route path="/payments/transactions" element={<PaymentTransactions user={user} />} />
          <Route path="/payment-transactions" element={<Navigate to="/payments/transactions" replace />} />

          {/* 7. Business Directory & Registered Entities */}
          <Route path="/business/directory" element={<BusinessReportsPage user={user} initialTypeFilter="all" />} />
          <Route path="/business-entities" element={<Navigate to="/business/directory" replace />} />
          <Route path="/business-entities-all" element={<Navigate to="/business/directory" replace />} />
          <Route path="/business-reports" element={<Navigate to="/business/directory" replace />} />

          <Route path="/business/registered-businesses" element={<BusinessReportsPage user={user} initialTypeFilter="business" />} />
          <Route path="/business-entities-biz" element={<Navigate to="/business/registered-businesses" replace />} />
          <Route path="/business-reports-biz" element={<Navigate to="/business/registered-businesses" replace />} />

          <Route path="/business/registered-freelancers" element={<BusinessReportsPage user={user} initialTypeFilter="freelancer" />} />
          <Route path="/business-entities-free" element={<Navigate to="/business/registered-freelancers" replace />} />
          <Route path="/business-reports-free" element={<Navigate to="/business/registered-freelancers" replace />} />

          {/* 8. Business Reports & Analytics */}
          <Route path="/reports/sales" element={<SalesReportPage user={user} />} />
          <Route path="/reports-sales" element={<Navigate to="/reports/sales" replace />} />
          <Route path="/reports-sales-performance" element={<Navigate to="/reports/sales" replace />} />

          <Route path="/reports/revenue" element={<RevenueAnalyticsPage user={user} />} />
          <Route path="/reports-revenue" element={<Navigate to="/reports/revenue" replace />} />
          <Route path="/reports-revenue-analytics" element={<Navigate to="/reports/revenue" replace />} />

          <Route path="/reports/mlm" element={<MlmEarningsPage user={user} />} />
          <Route path="/reports-mlm" element={<Navigate to="/reports/mlm" replace />} />
          <Route path="/reports-team-performance" element={<Navigate to="/reports/mlm" replace />} />

          <Route path="/reports/tax" element={<TaxLedgerPage user={user} />} />
          <Route path="/reports-tax" element={<Navigate to="/reports/tax" replace />} />
          <Route path="/reports-tax-audit" element={<Navigate to="/reports/tax" replace />} />

          {/* 9. Content Management */}
          <Route path="/content/products-services" element={<UserProductsServicesPage user={user} onNavigate={handleNavigate} />} />
          <Route path="/content-products-services" element={<Navigate to="/content/products-services" replace />} />
          <Route path="/products-services" element={<Navigate to="/content/products-services" replace />} />

          <Route path="/content/library" element={<UserMediaContentPage user={user} />} />
          <Route path="/content-library" element={<Navigate to="/content/library" replace />} />
          <Route path="/content-media" element={<Navigate to="/content/library" replace />} />
          <Route path="/content-banners" element={<Navigate to="/content/library" replace />} />
          <Route path="/content-posts" element={<Navigate to="/content/library" replace />} />

          <Route path="/content/social-platforms" element={<Navigate to="/social-networks/social-platform" replace />} />
          <Route path="/content-social-platforms" element={<Navigate to="/social-networks/social-platform" replace />} />
          <Route path="/social-platforms" element={<Navigate to="/social-networks/social-platform" replace />} />

          <Route path="/content/support" element={<UserContentSupportPage user={user} onNavigate={handleNavigate} />} />
          <Route path="/content-support" element={<Navigate to="/content/support" replace />} />
          <Route path="/content-faq" element={<Navigate to="/content/support" replace />} />

          {/* 10. Support & Notifications */}
          <Route path="/notifications" element={<UserNotificationsPage user={user} onNavigate={handleNavigate} />} />
          <Route path="/support-notifications" element={<Navigate to="/notifications" replace />} />

          <Route path="/support/tickets" element={<SupportTickets user={user} />} />
          <Route path="/support-tickets" element={<Navigate to="/support/tickets" replace />} />

          <Route path="/support/live" element={<LiveHelpdesk user={user} />} />
          <Route path="/support-live" element={<Navigate to="/support/live" replace />} />

          <Route path="/support/kb" element={<KnowledgeBase />} />
          <Route path="/support-kb" element={<Navigate to="/support/kb" replace />} />

          <Route path="/support/contact" element={<ContactSupport user={user} />} />
          <Route path="/support-contact" element={<Navigate to="/support/contact" replace />} />

          {/* Utility / Empty */}
          <Route path="/empty" element={<EmptyPage />} />
        </Route>
      </Route>

      {/* ============================================================== */}
      {/* DYNAMIC PUBLIC USER PROFILE & 404 ROUTES                       */}
      {/* ============================================================== */}
      <Route element={<PublicRoute user={user} loading={loading} appName={appName} logoUrl={logoUrl} redirectIfAuthenticated={false} />}>
        <Route path="/404" element={<NotFoundPage user={user} onNavigate={handleNavigate} />} />
        {CAMPAIGNS.map((campaign) => (
          <Route
            key={campaign.slug}
            path={`/${campaign.slug}/:username`}
            element={
              <CampaignUserResolver
                currentUser={user}
                onNavigate={handleNavigate}
                campaign={campaign}
                Component={campaign.component}
              />
            }
          />
        ))}
        <Route path="/:username" element={<PublicUserProfilePage currentUser={user} onNavigate={handleNavigate} />} />
      </Route>

      {/* ============================================================== */}
      {/* 404 / CATCH-ALL FALLBACK ROUTE                                 */}
      {/* ============================================================== */}
      <Route path="*" element={<Navigate to="/404" replace />} />
    </Routes>
    </Suspense>
  );
}

// Top-Level App with BrowserRouter
export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}
