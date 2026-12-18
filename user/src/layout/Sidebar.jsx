import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useBranding } from '../utils/branding';
import BrandLogo from '../components/common/BrandLogo';
import { getMarketingToolSsoUrl } from '../api/userService';

function Sidebar({ collapsed, activePage, onNavigate, onCloseDrawer, user, onLogout }) {
  const { appName, logoUrl, faviconUrl } = useBranding();
  const location = useLocation();
  const navigate = useNavigate();
  const [launchingMarketingTool, setLaunchingMarketingTool] = useState(false);
  const ssoCacheRef = useRef({ url: '', fetchedAt: 0, promise: null });
  const currentPath = location.pathname;

  const [openMenus, setOpenMenus] = useState(() => ({
    contents: Boolean(currentPath?.startsWith('/content') || activePage?.startsWith('content-')),
    connections: Boolean(currentPath?.startsWith('/network') || activePage?.startsWith('connections-') || activePage?.startsWith('network-') || activePage === 'network'),
    socialNetworks: Boolean(
      currentPath?.startsWith('/social-networks') ||
      currentPath === '/whatsapp-group' ||
      currentPath === '/business-group' ||
      currentPath === '/business-links' ||
      currentPath === '/social-platform' ||
      currentPath === '/social-platforms' ||
      activePage?.startsWith('social-networks') ||
      activePage === 'whatsapp-group' ||
      activePage === 'business-group' ||
      activePage === 'business-links' ||
      activePage === 'social-platform' ||
      activePage === 'social-platforms'
    ),
    businessEntities: Boolean(currentPath?.startsWith('/business') || activePage?.startsWith('business-entities') || activePage === 'business-reports' || activePage?.startsWith('business-reports-')),
    businessReports: Boolean(currentPath?.startsWith('/reports') || activePage?.startsWith('reports-')),
    income: Boolean(currentPath?.includes('income') || activePage?.startsWith('income-') || activePage?.startsWith('user-income-') || activePage === 'my-income'),
    rewards: Boolean(currentPath?.startsWith('/payments/reward') || activePage?.startsWith('reward') || activePage === 'rewards' || activePage === 'reward-details' || activePage === 'rewards-claimed'),
    payments: Boolean(currentPath?.startsWith('/payments/transaction') || currentPath === '/payments' || activePage?.startsWith('payment-transaction') || activePage === 'payment-transactions'),
    payouts: Boolean(currentPath?.startsWith('/payouts') || activePage?.startsWith('payout') || activePage === 'current-payouts'),
    settings: Boolean(currentPath?.startsWith('/profile') || activePage?.startsWith('profile')),
    support: Boolean(currentPath?.startsWith('/support') || currentPath === '/notifications' || activePage?.startsWith('support')),
  }));

  // Auto-expand menu categories when route changes
  useEffect(() => {
    if (currentPath?.startsWith('/content') || activePage?.startsWith('content-')) {
      setOpenMenus((prev) => ({ ...prev, contents: true }));
    }
    if (currentPath?.startsWith('/network') || activePage?.startsWith('connections-') || activePage?.startsWith('network-') || activePage === 'network') {
      setOpenMenus((prev) => ({ ...prev, connections: true }));
    }
    if (
      currentPath?.startsWith('/social-networks') ||
      currentPath === '/whatsapp-group' ||
      currentPath === '/business-group' ||
      currentPath === '/business-links' ||
      currentPath === '/social-platform' ||
      currentPath === '/social-platforms' ||
      activePage?.startsWith('social-networks') ||
      activePage === 'whatsapp-group' ||
      activePage === 'business-group' ||
      activePage === 'business-links' ||
      activePage === 'social-platform' ||
      activePage === 'social-platforms'
    ) {
      setOpenMenus((prev) => ({ ...prev, socialNetworks: true }));
    }
    if (currentPath?.startsWith('/business') || activePage?.startsWith('business-entities') || activePage === 'business-reports' || activePage?.startsWith('business-reports-')) {
      setOpenMenus((prev) => ({ ...prev, businessEntities: true }));
    }
    if (currentPath?.startsWith('/reports') || activePage?.startsWith('reports-')) {
      setOpenMenus((prev) => ({ ...prev, businessReports: true }));
    }
    if (currentPath?.includes('income') || activePage?.startsWith('income-') || activePage?.startsWith('user-income-') || activePage === 'my-income') {
      setOpenMenus((prev) => ({ ...prev, income: true }));
    }
    if (currentPath?.startsWith('/payments/reward') || currentPath?.startsWith('/available-rewards') || activePage?.startsWith('reward') || activePage === 'rewards' || activePage === 'reward-details' || activePage === 'rewards-claimed' || activePage === 'available-rewards') {
      setOpenMenus((prev) => ({ ...prev, rewards: true }));
    }
    if (currentPath?.startsWith('/payments/transaction') || currentPath === '/payments' || activePage?.startsWith('payment-transaction') || activePage === 'payment-transactions') {
      setOpenMenus((prev) => ({ ...prev, payments: true }));
    }
    if (currentPath?.startsWith('/payouts') || activePage?.startsWith('payout') || activePage === 'current-payouts') {
      setOpenMenus((prev) => ({ ...prev, payouts: true }));
    }
    if (currentPath?.startsWith('/profile') || activePage?.startsWith('profile')) {
      setOpenMenus((prev) => ({ ...prev, settings: true }));
    }
    if (currentPath?.startsWith('/support') || currentPath === '/notifications' || activePage?.startsWith('support')) {
      setOpenMenus((prev) => ({ ...prev, support: true }));
    }
  }, [currentPath, activePage]);

  const toggleMenu = (menuKey) => {
    setOpenMenus((prev) => ({
      ...prev,
      [menuKey]: !prev[menuKey],
    }));
  };

  const handleNav = (targetPath) => {
    navigate(targetPath);
    if (onNavigate) {
      onNavigate(targetPath);
    }
  };

  const normalizeSsoUrlForCurrentHost = (rawUrl) => {
    if (!rawUrl || typeof window === 'undefined') return rawUrl;
    const host = window.location.hostname.toLowerCase();
    const isLocal = !host || host === 'localhost' || host === '127.0.0.1' || host === '0.0.0.0' || host.endsWith('.local');
    if (!isLocal && /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?/i.test(rawUrl)) {
      const rootHost = host.replace(/^(www|admin|entity|marketing)\./i, '');
      return rawUrl.replace(/^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?/i, `https://marketing.${rootHost}`);
    }
    return rawUrl;
  };

  const prefetchMarketingToolSso = () => {
    const cache = ssoCacheRef.current;
    const isFresh = cache.url && Date.now() - cache.fetchedAt < 25000;
    if (isFresh || cache.promise) return cache.promise;

    const req = getMarketingToolSsoUrl()
      .then((data) => {
        if (data?.sso_url) {
          cache.url = normalizeSsoUrlForCurrentHost(data.sso_url);
          cache.fetchedAt = Date.now();
        }
        return data;
      })
      .catch(() => null)
      .finally(() => {
        cache.promise = null;
      });

    cache.promise = req;
    return req;
  };

  useEffect(() => {
    if (!user) return undefined;
    const timer = setTimeout(() => {
      prefetchMarketingToolSso();
    }, 600);
    return () => clearTimeout(timer);
  }, [user?.id]);

  const handleMarketingToolLaunch = async () => {
    if (launchingMarketingTool) return;

    const cache = ssoCacheRef.current;
    const isFresh = cache.url && Date.now() - cache.fetchedAt < 25000;
    if (isFresh) {
      const targetUrl = cache.url;
      cache.url = '';
      cache.fetchedAt = 0;
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
      return;
    }

    setLaunchingMarketingTool(true);

    // Open the tab synchronously inside the click handler so browsers do not block it
    const newTab = window.open('about:blank', '_blank');
    if (newTab) {
      try {
        newTab.opener = null;
        newTab.document.title = 'Opening Marketing Dashboard...';
        newTab.document.body.innerHTML =
          '<div style="font-family:system-ui,-apple-system,sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;color:#334155;font-size:15px;">Opening Marketing Dashboard...</div>';
      } catch (_) {
        // Ignore cross-origin or DOM write errors on blank popup
      }
    }

    try {
      const data = cache.promise ? await cache.promise : await getMarketingToolSsoUrl();
      cache.url = '';
      cache.fetchedAt = 0;
      const targetUrl = normalizeSsoUrlForCurrentHost(data?.sso_url);
      if (targetUrl) {
        if (newTab && !newTab.closed) {
          newTab.location.replace(targetUrl);
        } else {
          window.open(targetUrl, '_blank', 'noopener,noreferrer');
        }
        return;
      }
      if (newTab && !newTab.closed) newTab.close();
      alert(data?.message || 'Unable to launch Marketing Tool right now.');
    } catch (err) {
      if (newTab && !newTab.closed) newTab.close();
      const msg = err?.response?.data?.message || 'Unable to launch Marketing Tool right now. Please try again.';
      alert(msg);
    } finally {
      setLaunchingMarketingTool(false);
    }
  };

  const isPathActive = (primaryPath, aliases = []) => {
    if (currentPath === primaryPath) return true;
    if (aliases.some((a) => currentPath === a || currentPath === `/${a}`)) return true;
    if (activePage === primaryPath) return true;
    if (aliases.some((a) => activePage === a || activePage === `/${a}`)) return true;
    return false;
  };

  // Modern Chevron SVG Icons
  const ChevronDown = () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="6 9 12 15 18 9"></polyline>
    </svg>
  );

  const ChevronRight = () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 18 15 12 9 6"></polyline>
    </svg>
  );

  const SubDot = () => (
    <svg width="6" height="6" viewBox="0 0 24 24" fill="currentColor">
      <circle cx="12" cy="12" r="10" />
    </svg>
  );

  return (
    <aside className={`pro-sidebar ${collapsed ? 'collapsed' : ''}`}>
      {/* Brand & System Logo Header (Logo-Only Presentation) */}
      <div className="van-sidebar-header">
        <div className="van-sidebar-brand" onClick={() => handleNav('/dashboard')} title={`${appName} Dashboard`} style={{ cursor: 'pointer' }}>
          <BrandLogo
            logoUrl={collapsed ? faviconUrl : logoUrl}
            size={collapsed ? 38 : 54}
            mobileSize={42}
            maxWidth={collapsed ? 42 : 215}
            alt={`${appName} Logo`}
            className="van-sidebar-logo-img"
          />
        </div>
        {!collapsed && (
          <button
            type="button"
            className="sidebar-mobile-close-btn"
            onClick={() => onCloseDrawer && onCloseDrawer()}
            aria-label="Close navigation menu"
            title="Close menu"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <div className="sidebar-nav-container">
        {/* MAIN GROUP */}
        <div className="nav-group-title">{!collapsed && 'MAIN'}</div>

        {/* 1. Dashboard */}
        <div className="nav-item">
          <button
            className={`nav-link ${isPathActive('/dashboard', ['/sales', 'dashboard', 'sales']) ? 'active' : ''}`}
            onClick={() => handleNav('/dashboard')}
            title="Dashboard Overview"
          >
            <span className="nav-icon van-3d-icon-blue">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
                <line x1="8" y1="21" x2="16" y2="21"></line>
                <line x1="12" y1="17" x2="12" y2="21"></line>
              </svg>
            </span>
            {!collapsed && <span className="nav-text">Dashboard</span>}
          </button>
        </div>

        {/* 2. Marketing Tool (SSO Auto-Login) */}
        <div className="nav-item">
          <button
            type="button"
            className="nav-link"
            onMouseEnter={prefetchMarketingToolSso}
            onFocus={prefetchMarketingToolSso}
            onClick={handleMarketingToolLaunch}
            disabled={launchingMarketingTool}
            title="Open Marketing Tool Dashboard in New Tab"
          >
            <span className="nav-icon van-3d-icon-purple">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <path d="m3 11 18-5v12L3 14v-3z"></path>
                <path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"></path>
              </svg>
            </span>
            {!collapsed && (
              <span className="nav-text">
                {launchingMarketingTool ? 'Opening Marketing Tool...' : 'Marketing Tool'}
              </span>
            )}
          </button>
        </div>

        {/* MEDIA & CONTENT GROUP */}
        <div className="nav-group-title">{!collapsed && 'CONTENT MANAGEMENT'}</div>

        {/* 2. Contents Tab */}
        <div className="nav-item">
          <button
            className={`nav-link ${openMenus.contents || currentPath.startsWith('/content') ? 'active-parent-pill' : ''}`}
            onClick={() => toggleMenu('contents')}
            title="Content Management"
            aria-label="Content Management"
          >
            <span className="nav-icon van-3d-icon-purple">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path>
                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path>
              </svg>
            </span>
            {!collapsed && <span className="nav-text">Content Management</span>}
            {!collapsed && <span className="nav-arrow">{openMenus.contents ? <ChevronDown /> : <ChevronRight />}</span>}
          </button>

          {!collapsed && openMenus.contents && (
            <div className="sub-nav-list">
              <button
                className={`sub-nav-link ${isPathActive('/content/products-services', ['products-services', 'content-products-services']) ? 'active' : ''}`}
                onClick={() => handleNav('/content/products-services')}
              >
                <span className="sub-icon"><SubDot /></span>
                <span className="sub-text">Products & Services</span>
              </button>
              <button
                className={`sub-nav-link ${isPathActive('/content/library', ['content-library', 'content-media', 'content-banners', 'content-posts']) ? 'active' : ''}`}
                onClick={() => handleNav('/content/library')}
              >
                <span className="sub-icon"><SubDot /></span>
                <span className="sub-text">Content Library</span>
              </button>
              <button
                className={`sub-nav-link ${isPathActive('/content/support', ['content-support', 'content-faq']) ? 'active' : ''}`}
                onClick={() => handleNav('/content/support')}
              >
                <span className="sub-icon"><SubDot /></span>
                <span className="sub-text">Content Support</span>
              </button>
            </div>
          )}
        </div>

        {/* NETWORK GROUP */}
        <div className="nav-group-title">{!collapsed && 'NETWORK'}</div>

        {/* 3. Connections Tab */}
        <div className="nav-item">
          <button
            className={`nav-link ${openMenus.connections || currentPath.startsWith('/network') ? 'active-parent-pill' : ''}`}
            onClick={() => toggleMenu('connections')}
            title="Network & Connections"
            aria-label="Network & Connections"
          >
            <span className="nav-icon van-3d-icon-cyan">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                <circle cx="9" cy="7" r="4"></circle>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
              </svg>
            </span>
            {!collapsed && <span className="nav-text">Network & Connections</span>}
            {!collapsed && <span className="nav-arrow">{openMenus.connections ? <ChevronDown /> : <ChevronRight />}</span>}
          </button>

          {!collapsed && openMenus.connections && (
            <div className="sub-nav-list">
              <button
                className={`sub-nav-link ${isPathActive('/network/direct', ['network-direct', 'connections-downlines']) ? 'active' : ''}`}
                onClick={() => handleNav('/network/direct')}
              >
                <span className="sub-icon"><SubDot /></span>
                <span className="sub-text">Direct Connections</span>
              </button>
              <button
                className={`sub-nav-link ${isPathActive('/network/team', ['network-team', 'connections-team']) ? 'active' : ''}`}
                onClick={() => handleNav('/network/team')}
              >
                <span className="sub-icon"><SubDot /></span>
                <span className="sub-text">Team Connections</span>
              </button>
              <button
                className={`sub-nav-link ${isPathActive('/network/genealogy', ['network-genealogy', 'network-tree', 'network', 'connections-sponsor']) ? 'active' : ''}`}
                onClick={() => handleNav('/network/genealogy')}
              >
                <span className="sub-icon"><SubDot /></span>
                <span className="sub-text">Genealogy Tree</span>
              </button>
              <button
                className={`sub-nav-link ${isPathActive('/network/referral', ['network-referral', 'connections-referral']) ? 'active' : ''}`}
                onClick={() => handleNav('/network/referral')}
              >
                <span className="sub-icon"><SubDot /></span>
                <span className="sub-text">Referral Link</span>
              </button>
            </div>
          )}
        </div>

        {/* 3b. Social Networks Tab */}
        <div className="nav-item">
          <button
            className={`nav-link ${openMenus.socialNetworks || currentPath.startsWith('/social-networks') || currentPath === '/whatsapp-group' || currentPath === '/business-group' || currentPath === '/business-links' || currentPath === '/social-platform' || currentPath === '/social-platforms' ? 'active-parent-pill' : ''}`}
            onClick={() => toggleMenu('socialNetworks')}
            title="Social Networks"
            aria-label="Social Networks"
          >
            <span className="nav-icon van-3d-icon-sky">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="18" cy="5" r="3"></circle>
                <circle cx="6" cy="12" r="3"></circle>
                <circle cx="18" cy="19" r="3"></circle>
                <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
                <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
              </svg>
            </span>
            {!collapsed && <span className="nav-text">Social Networks</span>}
            {!collapsed && <span className="nav-arrow">{openMenus.socialNetworks ? <ChevronDown /> : <ChevronRight />}</span>}
          </button>

          {!collapsed && openMenus.socialNetworks && (
            <div className="sub-nav-list">
              <button
                className={`sub-nav-link ${isPathActive('/social-networks/whatsapp-group', ['social-networks-whatsapp-group', 'whatsapp-group', 'social-networks/business-group', 'social-networks-business-group', 'business-group']) ? 'active' : ''}`}
                onClick={() => handleNav('/social-networks/whatsapp-group')}
              >
                <span className="sub-icon"><SubDot /></span>
                <span className="sub-text">WhatsApp Group</span>
              </button>
              <button
                className={`sub-nav-link ${isPathActive('/social-networks/social-platform', ['social-networks-social-platform', 'social-platform', 'social-platforms', 'content-social-platforms', 'content/social-platforms']) ? 'active' : ''}`}
                onClick={() => handleNav('/social-networks/social-platform')}
              >
                <span className="sub-icon"><SubDot /></span>
                <span className="sub-text">Social Platform</span>
              </button>
            </div>
          )}
        </div>

        {/*
        <div className="nav-group-title">{!collapsed && 'BUSINESS'}</div>

        <div className="nav-item">
          <button
            className={`nav-link ${openMenus.businessEntities || currentPath.startsWith('/business') ? 'active-parent-pill' : ''}`}
            onClick={() => toggleMenu('businessEntities')}
            title="Business"
            aria-label="Business"
          >
            <span className="nav-icon van-3d-icon-amber">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
                <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
              </svg>
            </span>
            {!collapsed && <span className="nav-text">Business</span>}
            {!collapsed && <span className="nav-arrow">{openMenus.businessEntities ? <ChevronDown /> : <ChevronRight />}</span>}
          </button>

          {!collapsed && openMenus.businessEntities && (
            <div className="sub-nav-list">
              <button
                className={`sub-nav-link ${isPathActive('/business/directory', ['business-entities', 'business-reports']) ? 'active' : ''}`}
                onClick={() => handleNav('/business/directory')}
              >
                <span className="sub-icon"><SubDot /></span>
                <span className="sub-text">Directory & All Entities</span>
              </button>
              <button
                className={`sub-nav-link ${isPathActive('/business/registered-businesses', ['business-entities-biz', 'business-reports-biz']) ? 'active' : ''}`}
                onClick={() => handleNav('/business/registered-businesses')}
              >
                <span className="sub-icon"><SubDot /></span>
                <span className="sub-text">Registered Businesses</span>
              </button>
              <button
                className={`sub-nav-link ${isPathActive('/business/registered-freelancers', ['business-entities-free', 'business-reports-free']) ? 'active' : ''}`}
                onClick={() => handleNav('/business/registered-freelancers')}
              >
                <span className="sub-icon"><SubDot /></span>
                <span className="sub-text">Registered Freelancers</span>
              </button>
            </div>
          )}
        </div>
        */}
      

        {/* 5. Business Reports Tab */}
        <div className="nav-item">
          <button
            className={`nav-link ${openMenus.businessReports || currentPath.startsWith('/reports') ? 'active-parent-pill' : ''}`}
            onClick={() => toggleMenu('businessReports')}
            title="Business Reports"
            aria-label="Business Reports"
          >
            <span className="nav-icon van-3d-icon-rose">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                <polyline points="14 2 14 8 20 8"></polyline>
                <line x1="16" y1="13" x2="8" y2="13"></line>
                <line x1="16" y1="17" x2="8" y2="17"></line>
                <polyline points="10 9 9 9 8 9"></polyline>
              </svg>
            </span>
            {!collapsed && <span className="nav-text">Business Reports</span>}
            {!collapsed && <span className="nav-arrow">{openMenus.businessReports ? <ChevronDown /> : <ChevronRight />}</span>}
          </button>

          {!collapsed && openMenus.businessReports && (
            <div className="sub-nav-list">
              <button className={`sub-nav-link ${isPathActive('/reports/sales', ['reports-sales', 'reports-sales-performance']) ? 'active' : ''}`} onClick={() => handleNav('/reports/sales')}>
                <span className="sub-icon"><SubDot /></span>
                <span className="sub-text">Sales Performance</span>
              </button>
              <button className={`sub-nav-link ${isPathActive('/reports/revenue', ['reports-revenue', 'reports-revenue-analytics']) ? 'active' : ''}`} onClick={() => handleNav('/reports/revenue')}>
                <span className="sub-icon"><SubDot /></span>
                <span className="sub-text">Revenue Analytics</span>
              </button>
              <button className={`sub-nav-link ${isPathActive('/reports/mlm', ['reports-mlm', 'reports-team-performance']) ? 'active' : ''}`} onClick={() => handleNav('/reports/mlm')}>
                <span className="sub-icon"><SubDot /></span>
                <span className="sub-text">Network Commissions</span>
              </button>
            </div>
          )}
        </div>

        {/* FINANCE GROUP */}
        <div className="nav-group-title">{!collapsed && 'FINANCE'}</div>

        {/* 6. My Income Tab */}
        <div className="nav-item">
          <button
            className={`nav-link ${openMenus.income || currentPath.includes('income') ? 'active-parent-pill' : ''}`}
            onClick={() => toggleMenu('income')}
            title="My Income"
            aria-label="My Income"
          >
            <span className="nav-icon van-3d-icon-emerald">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="1" x2="12" y2="23"></line>
                <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
              </svg>
            </span>
            {!collapsed && <span className="nav-text">My Income</span>}
            {!collapsed && <span className="nav-arrow">{openMenus.income ? <ChevronDown /> : <ChevronRight />}</span>}
          </button>

          {!collapsed && openMenus.income && (
            <div className="sub-nav-list">
              <button
                className={`sub-nav-link ${isPathActive('/direct-income', ['income-direct', '/user/income/direct', 'direct-income']) ? 'active' : ''}`}
                onClick={() => handleNav('/direct-income')}
              >
                <span className="sub-icon"><SubDot /></span>
                <span className="sub-text">Direct Income</span>
              </button>
              <button
                className={`sub-nav-link ${isPathActive('/level-income', ['income-levels', '/user/income/levels', 'level-income']) ? 'active' : ''}`}
                onClick={() => handleNav('/level-income')}
              >
                <span className="sub-icon"><SubDot /></span>
                <span className="sub-text">Level Income</span>
              </button>
            </div>
          )}
        </div>

        {/* 7. Rewards Tab */}
        <div className="nav-item">
          <button
            className={`nav-link ${openMenus.rewards || currentPath.startsWith('/payments/reward') || activePage?.startsWith('reward') ? 'active-parent-pill' : ''}`}
            onClick={() => toggleMenu('rewards')}
            title="Rewards"
            aria-label="Rewards"
          >
            <span className="nav-icon van-3d-icon-amber">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 12 20 22 4 22 4 12"></polyline>
                <rect x="2" y="7" width="20" height="5"></rect>
                <line x1="12" y1="22" x2="12" y2="7"></line>
                <path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"></path>
                <path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"></path>
              </svg>
            </span>
            {!collapsed && <span className="nav-text">Rewards</span>}
            {!collapsed && <span className="nav-arrow">{openMenus.rewards ? <ChevronDown /> : <ChevronRight />}</span>}
          </button>

          {!collapsed && openMenus.rewards && (
            <div className="sub-nav-list">
              <button
                className={`sub-nav-link ${isPathActive('/payments/rewards', ['reward-details', 'rewards', 'reward-overview']) && currentPath !== '/payments/rewards/available' && currentPath !== '/payments/rewards-claimed' ? 'active' : ''}`}
                onClick={() => handleNav('/payments/rewards')}
              >
                <span className="sub-icon"><SubDot /></span>
                <span className="sub-text">Reward Overview</span>
              </button>
              <button
                className={`sub-nav-link ${isPathActive('/payments/rewards/available', ['available-rewards', 'rewards-available']) ? 'active' : ''}`}
                onClick={() => handleNav('/payments/rewards/available')}
              >
                <span className="sub-icon"><SubDot /></span>
                <span className="sub-text">Available Rewards</span>
              </button>
              <button
                className={`sub-nav-link ${isPathActive('/payments/rewards-claimed', ['rewards-claimed', 'payments/rewards/claimed']) ? 'active' : ''}`}
                onClick={() => handleNav('/payments/rewards-claimed')}
              >
                <span className="sub-icon"><SubDot /></span>
                <span className="sub-text">Rewards Claimed</span>
              </button>
            </div>
          )}
        </div>

        {/* 8. Payments Tab */}
        <div className="nav-item">
          <button
            className={`nav-link ${openMenus.payments || currentPath.startsWith('/payments/transaction') || currentPath === '/payments' || activePage?.startsWith('payment-transaction') ? 'active-parent-pill' : ''}`}
            onClick={() => toggleMenu('payments')}
            title="Payments"
            aria-label="Payments"
          >
            <span className="nav-icon van-3d-icon-sky">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect>
                <line x1="1" y1="10" x2="23" y2="10"></line>
              </svg>
            </span>
            {!collapsed && <span className="nav-text">Payments</span>}
            {!collapsed && <span className="nav-arrow">{openMenus.payments ? <ChevronDown /> : <ChevronRight />}</span>}
          </button>

          {!collapsed && openMenus.payments && (
            <div className="sub-nav-list">
              <button
                className={`sub-nav-link ${isPathActive('/payments/transactions', ['payment-transactions']) ? 'active' : ''}`}
                onClick={() => handleNav('/payments/transactions')}
              >
                <span className="sub-icon"><SubDot /></span>
                <span className="sub-text">Payment Transactions</span>
              </button>
            </div>
          )}
        </div>

        {/* 9. Payouts Tab */}
        <div className="nav-item">
          <button
            className={`nav-link ${openMenus.payouts || currentPath.startsWith('/payouts') ? 'active-parent-pill' : ''}`}
            onClick={() => toggleMenu('payouts')}
            title="Payouts"
            aria-label="Payouts"
          >
            <span className="nav-icon van-3d-icon-teal">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="1" x2="12" y2="23"></line>
                <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
              </svg>
            </span>
            {!collapsed && <span className="nav-text">Payouts</span>}
            {!collapsed && <span className="nav-arrow">{openMenus.payouts ? <ChevronDown /> : <ChevronRight />}</span>}
          </button>

          {!collapsed && openMenus.payouts && (
            <div className="sub-nav-list">
              <button className={`sub-nav-link ${isPathActive('/payouts/current', ['current-payouts', 'payouts']) ? 'active' : ''}`} onClick={() => handleNav('/payouts/current')}>
                <span className="sub-icon"><SubDot /></span>
                <span className="sub-text">Current Payouts</span>
              </button>
              <button className={`sub-nav-link ${isPathActive('/payouts/history', ['payout-history']) ? 'active' : ''}`} onClick={() => handleNav('/payouts/history')}>
                <span className="sub-icon"><SubDot /></span>
                <span className="sub-text">Payout History</span>
              </button>
              <button className={`sub-nav-link ${isPathActive('/payouts/withdraw', ['payout-withdraw', 'withdraw']) ? 'active' : ''}`} onClick={() => handleNav('/payouts/withdraw')}>
                <span className="sub-icon"><SubDot /></span>
                <span className="sub-text">Request Withdrawal</span>
              </button>
              <button className={`sub-nav-link ${isPathActive('/payouts/tds', ['payout-tds', 'tds']) ? 'active' : ''}`} onClick={() => handleNav('/payouts/tds')}>
                <span className="sub-icon"><SubDot /></span>
                <span className="sub-text">TDS & Tax Summary</span>
              </button>
            </div>
          )}
        </div>

        {/* SYSTEM & SETTINGS GROUP */}
        <div className="nav-group-title">{!collapsed && 'SYSTEM & SUPPORT'}</div>

        {/* 9. Settings Tab */}
        <div className="nav-item">
          <button
            className={`nav-link ${openMenus.settings || currentPath.startsWith('/profile') ? 'active-parent-pill' : ''}`}
            onClick={() => toggleMenu('settings')}
            title="Settings"
            aria-label="Settings"
          >
            <span className="nav-icon van-3d-icon-indigo">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="3"></circle>
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
              </svg>
            </span>
            {!collapsed && <span className="nav-text">Settings</span>}
            {!collapsed && <span className="nav-arrow">{openMenus.settings ? <ChevronDown /> : <ChevronRight />}</span>}
          </button>

          {!collapsed && openMenus.settings && (
            <div className="sub-nav-list">
              <button className={`sub-nav-link ${isPathActive('/profile', ['profile']) ? 'active' : ''}`} onClick={() => handleNav('/profile')}>
                <span className="sub-icon"><SubDot /></span>
                <span className="sub-text">Personal Profile</span>
              </button>
              <button className={`sub-nav-link ${isPathActive('/profile/security', ['profile-security', 'security', 'security-password']) ? 'active' : ''}`} onClick={() => handleNav('/profile/security')}>
                <span className="sub-icon"><SubDot /></span>
                <span className="sub-text">Security & Password</span>
              </button>
              <button className={`sub-nav-link ${isPathActive('/profile/kyc', ['profile-kyc', 'kyc']) ? 'active' : ''}`} onClick={() => handleNav('/profile/kyc')}>
                <span className="sub-icon"><SubDot /></span>
                <span className="sub-text">KYC Verification</span>
              </button>
              <button className={`sub-nav-link ${isPathActive('/profile/bank', ['profile-bank', 'bank-accounts', 'bank']) ? 'active' : ''}`} onClick={() => handleNav('/profile/bank')}>
                <span className="sub-icon"><SubDot /></span>
                <span className="sub-text">Bank & Payout Accounts</span>
              </button>
            </div>
          )}
        </div>

        {/* 10. Support Tab */}
        <div className="nav-item">
          <button
            className={`nav-link ${openMenus.support || currentPath.startsWith('/support') || currentPath === '/notifications' ? 'active-parent-pill' : ''}`}
            onClick={() => toggleMenu('support')}
            title="Support"
            aria-label="Support"
          >
            <span className="nav-icon van-3d-icon-cyan">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"></circle>
                <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path>
                <line x1="12" y1="17" x2="12.01" y2="17"></line>
              </svg>
            </span>
            {!collapsed && <span className="nav-text">Support</span>}
            {!collapsed && <span className="nav-arrow">{openMenus.support ? <ChevronDown /> : <ChevronRight />}</span>}
          </button>

          {!collapsed && openMenus.support && (
            <div className="sub-nav-list">
              <button className={`sub-nav-link ${isPathActive('/notifications', ['support-notifications', 'notifications']) ? 'active' : ''}`} onClick={() => handleNav('/notifications')}>
                <span className="sub-icon"><SubDot /></span>
                <span className="sub-text">Notifications</span>
              </button>
              <button className={`sub-nav-link ${isPathActive('/support/tickets', ['support-tickets']) ? 'active' : ''}`} onClick={() => handleNav('/support/tickets')}>
                <span className="sub-icon"><SubDot /></span>
                <span className="sub-text">Support Tickets</span>
              </button>
              <button className={`sub-nav-link ${isPathActive('/support/kb', ['support-kb']) ? 'active' : ''}`} onClick={() => handleNav('/support/kb')}>
                <span className="sub-icon"><SubDot /></span>
                <span className="sub-text">Knowledge Base & FAQs</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Fixed Bottom Options */}
      <div className="sidebar-bottom-actions">
        <button className="sidebar-bottom-btn logout-btn" onClick={onLogout} title="Log out of session">
          <span className="nav-icon van-3d-icon-red" style={{ width: '28px', height: '28px' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
              <polyline points="16 17 21 12 16 7"></polyline>
              <line x1="21" y1="12" x2="9" y2="12"></line>
            </svg>
          </span>
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;
