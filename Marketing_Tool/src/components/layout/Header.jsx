import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  ChevronDown,
  LayoutGrid,
  Menu,
  Plus,
  Search,
  Settings,
  Sparkles,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { getMainPanelUrl } from '../auth/MainPanelRedirect';

export default function Header({ onToggleSidebar }) {
  const { user, isAdmin } = useAuth();
  const { settings } = useSettings();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const initials = (user?.name || 'U')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const mainPanelHomeUrl = getMainPanelUrl(settings, '/dashboard');

  const handleBackToMainPanel = () => {
    setMenuOpen(false);
    window.location.href = mainPanelHomeUrl;
  };

  return (
    <header className="app-header">
      <div className="header-left">
        <button
          type="button"
          className="header-menu-btn"
          onClick={onToggleSidebar}
          aria-label="Toggle sidebar"
        >
          <Menu size={18} />
        </button>

        <div className="header-brand">
          {(() => {
            const mode = settings.header_brand_mode === 'text' ? 'text' : 'logo';
            const displayText = settings.header_brand_text || settings.project_name || 'Marketing Suite';
            if (mode === 'text') {
              return <span>{displayText}</span>;
            }
            return settings.logo_url ? (
              <img
                src={settings.logo_url}
                alt={displayText}
                style={{
                  width: 'auto',
                  maxWidth: 185,
                  height: 32,
                  objectFit: 'contain',
                  borderRadius: 6,
                }}
              />
            ) : (
              <span className="header-brand-icon">
                <Sparkles size={15} strokeWidth={2.2} />
              </span>
            );
          })()}
        </div>
      </div>

      <div className="header-right">
        <a
          href={mainPanelHomeUrl}
          className="header-badge"
          title="Return to Main Panel Dashboard"
          style={{ textDecoration: 'none', color: 'inherit' }}
        >
          <ArrowLeft size={13} />
          <span>Main Panel</span>
        </a>
        <span className="header-badge">
          <span className="header-badge-dot" />
          <span>{user?.main_panel_user_id ? 'SSO Linked' : 'Active'}</span>
        </span>

        <button type="button" className="header-icon-btn" title="Notifications">
          <Bell size={16} />
          <span className="header-notif-dot" />
        </button>

        {isAdmin && (
          <button
            type="button"
            className="header-icon-btn"
            title="Project Settings"
            onClick={() => navigate('/admin/settings')}
          >
            <Settings size={16} />
          </button>
        )}

        <div className="header-user-wrap">
          <button
            type="button"
            className="header-avatar-btn"
            onClick={() => setMenuOpen((prev) => !prev)}
            title={user?.name || 'Account'}
          >
            <span className="header-avatar">{initials}</span>
            <span className="header-avatar-name">{user?.name || 'Account'}</span>
            <ChevronDown size={13} color="var(--text-muted)" />
          </button>

          {menuOpen && (
            <div className="header-dropdown">
              <div className="header-dropdown-info">
                <div className="header-dropdown-name">
                  <span>{user?.name}</span>
                  <span className="header-dropdown-role">{user?.role || 'Marketer'}</span>
                </div>
                <div className="header-dropdown-email">{user?.email}</div>
              </div>

              <button
                type="button"
                className="header-dropdown-item"
                onClick={() => {
                  setMenuOpen(false);
                  navigate('/dashboard');
                }}
              >
                <UserIcon size={15} />
                <span>Workspace Overview</span>
              </button>

              <div className="header-dropdown-sep" />

              <button
                type="button"
                className="header-dropdown-item"
                onClick={handleBackToMainPanel}
              >
                <ArrowLeft size={15} />
                <span>Back to Main Panel</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
