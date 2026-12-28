import React, { useState, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Grid,
  Building2,
  Package,
  ShoppingCart,
  CreditCard,
  Coins,
  Layers,
  Users,
  ShieldCheck,
  Megaphone,
  Wallet,
  Award,
  Image,
  HelpCircle,
  Bell,
  LifeBuoy,
  Settings,
  LogOut,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  X,
  UserPlus,
} from 'lucide-react';
import { useBranding } from '../../utils/branding';

function AdminSidebar({
  collapsed,
  setCollapsed,
  mobileSidebarOpen,
  setMobileSidebarOpen,
  onLogout,
  currentAdmin,
}) {
  const { appName, logoUrl, faviconUrl } = useBranding();
  const [logoFailed, setLogoFailed] = useState(false);
  const location = useLocation();
  const currentPath = location.pathname;
  const isCollapsed = collapsed && !mobileSidebarOpen;

  const handleMobileNavClick = () => {
    if (mobileSidebarOpen && setMobileSidebarOpen) {
      setMobileSidebarOpen(false);
    }
  };

  useEffect(() => {
    setLogoFailed(false);
  }, [logoUrl, faviconUrl, isCollapsed]);

  const getActiveSection = (path) => {
    if (path.startsWith('/staff')) return 'staff';
    if (path.startsWith('/entities') && !path.includes('/categories')) return 'entities';
    if (path.startsWith('/products')) return 'products';
    if (path.startsWith('/orders')) return 'sales';
    if (path.startsWith('/payments')) return 'payments';
    if (path.startsWith('/users/kyc')) return 'userKyc';
    if (path.startsWith('/payouts')) return 'userPayouts';
    if (path.startsWith('/rewards')) return 'userRewards';
    if (path.startsWith('/support')) return 'support';
    if (path.startsWith('/content')) return 'content';
    return null;
  };

  const [openSection, setOpenSection] = useState(() => getActiveSection(currentPath));

  useEffect(() => {
    setOpenSection(getActiveSection(currentPath));
  }, [currentPath]);

  const toggleSection = (sectionKey) => {
    if (isCollapsed && setCollapsed && !mobileSidebarOpen) {
      setCollapsed(false);
      setOpenSection(sectionKey);
      return;
    }
    setOpenSection((prev) => (prev === sectionKey ? null : sectionKey));
  };

  const staffOpen = openSection === 'staff';
  const entitiesOpen = openSection === 'entities';
  const productsOpen = openSection === 'products';
  const salesOpen = openSection === 'sales';
  const paymentsOpen = openSection === 'payments';
  const userKycOpen = openSection === 'userKyc';
  const userPayoutsOpen = openSection === 'userPayouts';
  const userRewardsOpen = openSection === 'userRewards';
  const supportOpen = openSection === 'support';

  return (
    <aside className={`sidebar-container ${isCollapsed ? 'collapsed' : ''} ${mobileSidebarOpen ? 'mobile-open' : ''}`}>
      {/* Sidebar Top Logo */}
      <div className="sidebar-header" style={{ borderBottom: '1px solid rgba(226, 232, 240, 0.7)' }}>
        <div className="sidebar-brand">
          {(isCollapsed ? (faviconUrl || logoUrl) : logoUrl) && !logoFailed ? (
            <img
              src={isCollapsed ? (faviconUrl || logoUrl) : logoUrl}
              alt={appName}
              style={{
                maxHeight: isCollapsed ? '38px' : '50px',
                height: isCollapsed ? '38px' : '50px',
                width: 'auto',
                maxWidth: isCollapsed ? '42px' : '215px',
                objectFit: 'contain',
                filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.06))',
              }}
              onError={() => setLogoFailed(true)}
            />
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <div
                style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '10px',
                  background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 4px 10px rgba(37, 99, 235, 0.3)',
                  fontWeight: 900,
                  fontSize: '1rem',
                }}
              >
                V
              </div>
              {!isCollapsed && (
                <span className="sidebar-brand-name" style={{ fontWeight: 800, color: '#0f172a' }}>
                  {appName || 'VyaparAdNET'}
                </span>
              )}
            </div>
          )}
        </div>

        <button
          className="sidebar-toggle-btn desktop-only-btn"
          onClick={() => setCollapsed(!collapsed)}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          style={{
            width: '30px',
            height: '30px',
            borderRadius: '8px',
            border: '1px solid #e2e8f0',
            background: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
            transition: 'all 0.2s ease',
          }}
        >
          {collapsed ? (
            <ChevronRight size={15} color="#475569" strokeWidth={2.4} />
          ) : (
            <ChevronLeft size={15} color="#475569" strokeWidth={2.4} />
          )}
        </button>

        {/* Mobile Close Button */}
        <button
          type="button"
          className="sidebar-mobile-close-btn"
          onClick={() => setMobileSidebarOpen && setMobileSidebarOpen(false)}
          title="Close Navigation Menu"
          aria-label="Close Navigation Menu"
        >
          <X size={20} strokeWidth={2.4} />
        </button>
      </div>

      {/* Sidebar Navigation */}
      <div className="sidebar-menu">
        {/* MAIN GROUP */}
        <div className="menu-group">
          {!isCollapsed && <div className="menu-group-title">MAIN</div>}

          <NavLink
            to="/dashboard"
            onClick={handleMobileNavClick}
            className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}
            style={{ textDecoration: 'none' }}
          >
            <div className="adm-nav-pod-3d adm-nav-pod-blue">
              <LayoutDashboard size={16} strokeWidth={2.4} />
            </div>
            {!isCollapsed && <span className="menu-item-label">Dashboard</span>}
          </NavLink>

          <NavLink
            to="/leads"
            onClick={handleMobileNavClick}
            className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}
            style={{ textDecoration: 'none' }}
          >
            <div className="adm-nav-pod-3d adm-nav-pod-indigo">
              <ShieldCheck size={16} strokeWidth={2.4} />
            </div>
            {!isCollapsed && <span className="menu-item-label">Lead Management</span>}
          </NavLink>

          {/* Staff Registration Collapsible Section */}
          <button
            type="button"
            className={`menu-item ${currentPath.startsWith('/staff') ? 'active' : ''}`}
            onClick={(e) => {
              e.preventDefault();
              toggleSection('staff');
            }}
          >
            <div className="adm-nav-pod-3d adm-nav-pod-purple">
              <UserPlus size={16} strokeWidth={2.4} />
            </div>
            {!isCollapsed && <span className="menu-item-label">Staff Registration</span>}
            {!isCollapsed && (
              <ChevronDown
                size={14}
                strokeWidth={2.4}
                className="menu-arrow"
                style={{
                  transform: staffOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 0.25s ease',
                }}
              />
            )}
          </button>

          {!isCollapsed && staffOpen && (
            <div className="submenu-list">
              <NavLink
                to="/staff/registration"
                onClick={handleMobileNavClick}
                className={({ isActive }) => `submenu-item ${isActive ? 'active' : ''}`}
                style={{ textDecoration: 'none' }}
              >
                Staff Registration
              </NavLink>
              <NavLink
                to="/staff/details"
                onClick={handleMobileNavClick}
                className={({ isActive }) => `submenu-item ${isActive ? 'active' : ''}`}
                style={{ textDecoration: 'none' }}
              >
                Staff Details
              </NavLink>
            </div>
          )}
        </div>

        {/* BUSINESS GROUP */}
        <div className="menu-group">
          {!isCollapsed && <div className="menu-group-title">BUSINESS</div>}

          <NavLink
            to="/entities/categories"
            onClick={handleMobileNavClick}
            className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}
            style={{ textDecoration: 'none' }}
          >
            <div className="adm-nav-pod-3d adm-nav-pod-emerald">
              <Grid size={16} strokeWidth={2.4} />
            </div>
            {!isCollapsed && <span className="menu-item-label">Categories</span>}
          </NavLink>

          <button
            type="button"
            className={`menu-item ${currentPath.startsWith('/entities') && !currentPath.includes('/categories') ? 'active' : ''}`}
            onClick={(e) => {
              e.preventDefault();
              toggleSection('entities');
            }}
          >
            <div className="adm-nav-pod-3d adm-nav-pod-purple">
              <Building2 size={16} strokeWidth={2.4} />
            </div>
            {!isCollapsed && <span className="menu-item-label">Business Entities</span>}
            {!isCollapsed && (
              <ChevronDown
                size={14}
                strokeWidth={2.4}
                className="menu-arrow"
                style={{
                  transform: entitiesOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 0.25s ease',
                }}
              />
            )}
          </button>

          {/* Collapsible Submenu */}
          {!isCollapsed && entitiesOpen && (
            <div className="submenu-list">
              <NavLink
                to="/entities/businesses"
                onClick={handleMobileNavClick}
                className={({ isActive }) => `submenu-item ${isActive ? 'active' : ''}`}
                style={{ textDecoration: 'none' }}
              >
                Register Business
              </NavLink>
              <NavLink
                to="/entities/freelancers"
                onClick={handleMobileNavClick}
                className={({ isActive }) => `submenu-item ${isActive ? 'active' : ''}`}
                style={{ textDecoration: 'none' }}
              >
                Register Freelance
              </NavLink>
            </div>
          )}

          {/* Products & Services Collapsible Item */}
          <button
            type="button"
            className={`menu-item ${currentPath.startsWith('/products') ? 'active' : ''}`}
            onClick={(e) => {
              e.preventDefault();
              toggleSection('products');
            }}
          >
            <div className="adm-nav-pod-3d adm-nav-pod-amber">
              <Package size={16} strokeWidth={2.4} />
            </div>
            {!isCollapsed && <span className="menu-item-label">Products &amp; Services</span>}
            {!isCollapsed && (
              <ChevronDown
                size={14}
                strokeWidth={2.4}
                className="menu-arrow"
                style={{
                  transform: productsOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 0.25s ease',
                }}
              />
            )}
          </button>

          {/* Products & Services Collapsible Submenu */}
          {!isCollapsed && productsOpen && (
            <div className="submenu-list">
              <NavLink
                to="/products/catalog"
                onClick={handleMobileNavClick}
                className={({ isActive }) => `submenu-item ${isActive ? 'active' : ''}`}
                style={{ textDecoration: 'none' }}
              >
                Products Catalog
              </NavLink>
              <NavLink
                to="/products/services"
                onClick={handleMobileNavClick}
                className={({ isActive }) => `submenu-item ${isActive ? 'active' : ''}`}
                style={{ textDecoration: 'none' }}
              >
                Services Listings
              </NavLink>
              <NavLink
                to="/products/packages"
                onClick={handleMobileNavClick}
                className={({ isActive }) => `submenu-item ${isActive ? 'active' : ''}`}
                style={{ textDecoration: 'none' }}
              >
                Pricing Packages
              </NavLink>
              <NavLink
                to="/products/commission-settings"
                onClick={handleMobileNavClick}
                className={({ isActive }) => `submenu-item ${isActive ? 'active' : ''}`}
                style={{ textDecoration: 'none' }}
              >
                Commission Settings
              </NavLink>
            </div>
          )}
        </div>

        {/* ORDERS & PAYMENTS GROUP */}
        <div className="menu-group">
          {!isCollapsed && <div className="menu-group-title">ORDERS &amp; PAYMENTS</div>}

          <button
            type="button"
            className={`menu-item ${currentPath.startsWith('/orders') ? 'active' : ''}`}
            onClick={() => toggleSection('sales')}
          >
            <div className="adm-nav-pod-3d adm-nav-pod-indigo">
              <ShoppingCart size={16} strokeWidth={2.4} />
            </div>
            {!isCollapsed && <span className="menu-item-label">Order Management</span>}
            {!isCollapsed && (
              <ChevronDown
                size={14}
                strokeWidth={2.4}
                className="menu-arrow"
                style={{
                  transform: salesOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 0.25s ease',
                }}
              />
            )}
          </button>

          {/* Collapsible Submenu */}
          {!isCollapsed && salesOpen && (
            <div className="submenu-list">
              <NavLink
                to="/orders/pending"
                onClick={handleMobileNavClick}
                className={({ isActive }) => `submenu-item ${isActive ? 'active' : ''}`}
                style={{ textDecoration: 'none' }}
              >
                Pending Orders
              </NavLink>
              <NavLink
                to="/orders"
                end
                onClick={handleMobileNavClick}
                className={({ isActive }) => `submenu-item ${isActive ? 'active' : ''}`}
                style={{ textDecoration: 'none' }}
              >
                Order Management
              </NavLink>
              <NavLink
                to="/orders/dumps"
                onClick={handleMobileNavClick}
                className={({ isActive }) => `submenu-item ${isActive ? 'active' : ''}`}
                style={{ textDecoration: 'none' }}
              >
                Dump Payment Requests
              </NavLink>
            </div>
          )}

          {/* Entity Payments Collapsible Item */}
          <button
            type="button"
            className={`menu-item ${currentPath.startsWith('/payments') ? 'active' : ''}`}
            onClick={() => toggleSection('payments')}
          >
            <div className="adm-nav-pod-3d adm-nav-pod-teal">
              <CreditCard size={16} strokeWidth={2.4} />
            </div>
            {!isCollapsed && <span className="menu-item-label">Entity Payments</span>}
            {!isCollapsed && (
              <ChevronDown
                size={14}
                strokeWidth={2.4}
                className="menu-arrow"
                style={{
                  transform: paymentsOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 0.25s ease',
                }}
              />
            )}
          </button>

          {/* Payments Submenu */}
          {!isCollapsed && paymentsOpen && (
            <div className="submenu-list">
              <NavLink
                to="/payments/history"
                onClick={handleMobileNavClick}
                className={({ isActive }) => `submenu-item ${isActive ? 'active' : ''}`}
                style={{ textDecoration: 'none' }}
              >
                Payment Receipts &amp; History
              </NavLink>
            </div>
          )}
        </div>

        {/* INCOME & COMMISSIONS GROUP */}
        <div className="menu-group">
          {!isCollapsed && <div className="menu-group-title">INCOME &amp; COMMISSIONS</div>}

          {/* Direct Income */}
          <NavLink
            to="/income/direct-orders"
            onClick={handleMobileNavClick}
            className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}
            style={{ textDecoration: 'none' }}
          >
            <div className="adm-nav-pod-3d adm-nav-pod-cyan">
              <Coins size={16} strokeWidth={2.4} />
            </div>
            {!isCollapsed && <span className="menu-item-label">Direct Income</span>}
          </NavLink>

          {/* Level Income */}
          <NavLink
            to="/income/level-orders"
            onClick={handleMobileNavClick}
            className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}
            style={{ textDecoration: 'none' }}
          >
            <div className="adm-nav-pod-3d adm-nav-pod-purple">
              <Layers size={16} strokeWidth={2.4} />
            </div>
            {!isCollapsed && <span className="menu-item-label">Level Income</span>}
          </NavLink>
        </div>

        {/* USER MANAGEMENT GROUP */}
        <div className="menu-group">
          {!isCollapsed && <div className="menu-group-title">USER MANAGEMENT</div>}

          {/* User Details */}
          <NavLink
            to="/users"
            end
            onClick={handleMobileNavClick}
            className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}
            style={{ textDecoration: 'none' }}
          >
            <div className="adm-nav-pod-3d adm-nav-pod-blue">
              <Users size={16} strokeWidth={2.4} />
            </div>
            {!isCollapsed && <span className="menu-item-label">User Details</span>}
          </NavLink>

          {/* User KYC Section Dropdown Tab */}
          <button
            type="button"
            className={`menu-item ${currentPath.startsWith('/users/kyc') ? 'active' : ''}`}
            onClick={() => toggleSection('userKyc')}
          >
            <div className="adm-nav-pod-3d adm-nav-pod-emerald">
              <ShieldCheck size={16} strokeWidth={2.4} />
            </div>
            {!isCollapsed && <span className="menu-item-label">User KYC Section</span>}
            {!isCollapsed && (
              <ChevronDown
                size={14}
                strokeWidth={2.4}
                className="menu-arrow"
                style={{
                  transform: userKycOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 0.25s ease',
                }}
              />
            )}
          </button>

          {!isCollapsed && userKycOpen && (
            <div className="submenu-list">
              <NavLink
                to="/users/kyc/new"
                onClick={handleMobileNavClick}
                className={({ isActive }) => `submenu-item ${isActive ? 'active' : ''}`}
                style={{ textDecoration: 'none' }}
              >
                New KYC
              </NavLink>
              <NavLink
                to="/users/kyc/rejected"
                onClick={handleMobileNavClick}
                className={({ isActive }) => `submenu-item ${isActive ? 'active' : ''}`}
                style={{ textDecoration: 'none' }}
              >
                Rejected KYC
              </NavLink>
              <NavLink
                to="/users/kyc/approved"
                onClick={handleMobileNavClick}
                className={({ isActive }) => `submenu-item ${isActive ? 'active' : ''}`}
                style={{ textDecoration: 'none' }}
              >
                Approved KYC
              </NavLink>
            </div>
          )}

          {/* Advertiser Requests */}
          <NavLink
            to="/users/advertiser-requests"
            onClick={handleMobileNavClick}
            className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}
            style={{ textDecoration: 'none' }}
          >
            <div className="adm-nav-pod-3d adm-nav-pod-cyan">
              <Megaphone size={16} strokeWidth={2.4} />
            </div>
            {!isCollapsed && <span className="menu-item-label">Advertiser Requests</span>}
          </NavLink>

          {/* User Payout Dropdown Tab */}
          <button
            type="button"
            className={`menu-item ${currentPath.startsWith('/payouts') ? 'active' : ''}`}
            onClick={() => toggleSection('userPayouts')}
          >
            <div className="adm-nav-pod-3d adm-nav-pod-amber">
              <Wallet size={16} strokeWidth={2.4} />
            </div>
            {!isCollapsed && <span className="menu-item-label">User Payout</span>}
            {!isCollapsed && (
              <ChevronDown
                size={14}
                strokeWidth={2.4}
                className="menu-arrow"
                style={{
                  transform: userPayoutsOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 0.25s ease',
                }}
              />
            )}
          </button>

          {/* User Payout Collapsible Submenu */}
          {!isCollapsed && userPayoutsOpen && (
            <div className="submenu-list">
              <NavLink
                to="/payouts/requests"
                onClick={handleMobileNavClick}
                className={({ isActive }) => `submenu-item ${isActive ? 'active' : ''}`}
                style={{ textDecoration: 'none' }}
              >
                Payout Requests
              </NavLink>
              <NavLink
                to="/payouts/history"
                onClick={handleMobileNavClick}
                className={({ isActive }) => `submenu-item ${isActive ? 'active' : ''}`}
                style={{ textDecoration: 'none' }}
              >
                Payout History
              </NavLink>
              <NavLink
                to="/payouts/reports"
                onClick={handleMobileNavClick}
                className={({ isActive }) => `submenu-item ${isActive ? 'active' : ''}`}
                style={{ textDecoration: 'none' }}
              >
                Payout Reports
              </NavLink>
            </div>
          )}

          {/* User Rewards Dropdown Tab */}
          <button
            type="button"
            className={`menu-item ${currentPath.startsWith('/rewards') ? 'active' : ''}`}
            onClick={() => toggleSection('userRewards')}
          >
            <div className="adm-nav-pod-3d adm-nav-pod-gold">
              <Award size={16} strokeWidth={2.4} />
            </div>
            {!isCollapsed && <span className="menu-item-label">User Rewards</span>}
            {!isCollapsed && (
              <ChevronDown
                size={14}
                strokeWidth={2.4}
                className="menu-arrow"
                style={{
                  transform: userRewardsOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 0.25s ease',
                }}
              />
            )}
          </button>

          {/* User Rewards Collapsible Submenu */}
          {!isCollapsed && userRewardsOpen && (
            <div className="submenu-list">
              <NavLink
                to="/rewards"
                end
                onClick={handleMobileNavClick}
                className={({ isActive }) => `submenu-item ${isActive ? 'active' : ''}`}
                style={{ textDecoration: 'none' }}
              >
                Rewards
              </NavLink>
              <NavLink
                to="/rewards/claims"
                onClick={handleMobileNavClick}
                className={({ isActive }) => `submenu-item ${isActive ? 'active' : ''}`}
                style={{ textDecoration: 'none' }}
              >
                Rewards Claim
              </NavLink>
            </div>
          )}
        </div>

        {/* CONTENT MANAGEMENT GROUP */}
        <div className="menu-group">
          {!isCollapsed && <div className="menu-group-title">CONTENT MANAGEMENT</div>}

          <NavLink
            to="/content/library"
            onClick={handleMobileNavClick}
            className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}
            style={{ textDecoration: 'none' }}
          >
            <div className="adm-nav-pod-3d adm-nav-pod-rose">
              <Image size={16} strokeWidth={2.4} />
            </div>
            {!isCollapsed && <span className="menu-item-label">Content Library</span>}
          </NavLink>

          <NavLink
            to="/content/support"
            onClick={handleMobileNavClick}
            className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}
            style={{ textDecoration: 'none' }}
          >
            <div className="adm-nav-pod-3d adm-nav-pod-purple">
              <HelpCircle size={16} strokeWidth={2.4} />
            </div>
            {!isCollapsed && <span className="menu-item-label">Content Support</span>}
          </NavLink>

          <NavLink
            to="/content/whatsapp-group"
            onClick={handleMobileNavClick}
            className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}
            style={{ textDecoration: 'none' }}
            title="Social WhatsApp Group"
          >
            <div className="adm-nav-pod-3d adm-nav-pod-emerald">
              <Users size={16} strokeWidth={2.4} />
            </div>
            {!isCollapsed && <span className="menu-item-label">Social WhatsApp Group</span>}
          </NavLink>

          <NavLink
            to="/content/associate-groups"
            onClick={handleMobileNavClick}
            className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}
            style={{ textDecoration: 'none' }}
            title="Associate Groups"
          >
            <div className="adm-nav-pod-3d adm-nav-pod-blue">
              <Users size={16} strokeWidth={2.4} />
            </div>
            {!isCollapsed && <span className="menu-item-label">Associate Groups</span>}
          </NavLink>
        </div>

        {/* SUPPORT SYSTEM GROUP */}
        <div className="menu-group">
          {!isCollapsed && <div className="menu-group-title">SUPPORT SYSTEM</div>}

          <NavLink
            to="/notifications"
            onClick={handleMobileNavClick}
            className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}
            style={{ textDecoration: 'none' }}
          >
            <div className="adm-nav-pod-3d adm-nav-pod-indigo">
              <Bell size={16} strokeWidth={2.4} />
            </div>
            {!isCollapsed && <span className="menu-item-label">Notifications</span>}
          </NavLink>

          <button
            type="button"
            className={`menu-item ${currentPath.startsWith('/support') ? 'active' : ''}`}
            onClick={() => toggleSection('support')}
          >
            <div className="adm-nav-pod-3d adm-nav-pod-teal">
              <LifeBuoy size={16} strokeWidth={2.4} />
            </div>
            {!isCollapsed && <span className="menu-item-label">Support System</span>}
            {!isCollapsed && (
              <ChevronDown
                size={14}
                strokeWidth={2.4}
                className="menu-arrow"
                style={{
                  transform: supportOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 0.25s ease',
                }}
              />
            )}
          </button>

          {/* Collapsible Dropdown Submenu */}
          {!isCollapsed && supportOpen && (
            <div className="submenu-list">
              <NavLink
                to="/support/tickets"
                onClick={handleMobileNavClick}
                className={({ isActive }) => `submenu-item ${isActive ? 'active' : ''}`}
                style={{ textDecoration: 'none' }}
              >
                Support Tickets
              </NavLink>
              <NavLink
                to="/support/live"
                onClick={handleMobileNavClick}
                className={({ isActive }) => `submenu-item ${isActive ? 'active' : ''}`}
                style={{ textDecoration: 'none' }}
              >
                Live Helpdesk
              </NavLink>
              <NavLink
                to="/support/contact"
                onClick={handleMobileNavClick}
                className={({ isActive }) => `submenu-item ${isActive ? 'active' : ''}`}
                style={{ textDecoration: 'none' }}
              >
                Contact Channels
              </NavLink>
              <NavLink
                to="/support/kb"
                onClick={handleMobileNavClick}
                className={({ isActive }) => `submenu-item ${isActive ? 'active' : ''}`}
                style={{ textDecoration: 'none' }}
              >
                Knowledge Base
              </NavLink>
            </div>
          )}
        </div>

        {/* SYSTEM CONFIG GROUP */}
        <div className="menu-group">
          {!isCollapsed && <div className="menu-group-title">SYSTEM CONFIG</div>}

          <NavLink
            to="/settings"
            onClick={handleMobileNavClick}
            className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}
            style={{ textDecoration: 'none' }}
          >
            <div className="adm-nav-pod-3d adm-nav-pod-steel">
              <Settings size={16} strokeWidth={2.4} />
            </div>
            {!isCollapsed && <span className="menu-item-label">Settings</span>}
          </NavLink>
        </div>
      </div>

      {/* Sidebar Footer Logout Action */}
      <div
        className="sidebar-footer"
        style={{
          marginTop: 'auto',
          padding: isCollapsed ? '0.75rem 0.5rem' : '0.85rem 0.85rem',
          borderTop: '1px solid rgba(226, 232, 240, 0.7)',
          background: 'inherit',
        }}
      >
        <button
          type="button"
          onClick={onLogout}
          title={isCollapsed ? 'Logout Admin Session' : ''}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: isCollapsed ? 'center' : 'flex-start',
            gap: '0.65rem',
            padding: '0.55rem 0.75rem',
            borderRadius: '12px',
            border: '1.5px solid rgba(239, 68, 68, 0.25)',
            background: 'rgba(239, 68, 68, 0.05)',
            color: '#dc2626',
            fontWeight: 700,
            fontSize: '0.79rem',
            cursor: 'pointer',
            transition: 'all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1)',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)';
            e.currentTarget.style.color = '#ffffff';
            e.currentTarget.style.borderColor = 'transparent';
            e.currentTarget.style.boxShadow = '0 6px 16px rgba(239, 68, 68, 0.35)';
            e.currentTarget.style.transform = 'translateY(-1.5px)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'rgba(239, 68, 68, 0.05)';
            e.currentTarget.style.color = '#dc2626';
            e.currentTarget.style.border = '1.5px solid rgba(239, 68, 68, 0.25)';
            e.currentTarget.style.boxShadow = 'none';
            e.currentTarget.style.transform = 'translateY(0)';
          }}
        >
          <div className="adm-nav-pod-3d adm-nav-pod-crimson" style={{ width: '26px', height: '26px', borderRadius: '7px' }}>
            <LogOut size={14} strokeWidth={2.4} />
          </div>
          {!isCollapsed && <span>Logout Admin</span>}
        </button>
      </div>
    </aside>
  );
}

export default AdminSidebar;
