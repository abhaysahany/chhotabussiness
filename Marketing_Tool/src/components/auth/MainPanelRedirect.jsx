import { useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';

const DEFAULT_MAIN_PANEL_URL = 'http://localhost:5174';

function isLocalHostname(hostname = '') {
  const h = String(hostname).toLowerCase();
  return !h || h === 'localhost' || h === '127.0.0.1' || h === '0.0.0.0' || h.endsWith('.local');
}

function pointsToLocalhost(url = '') {
  return /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?(\/|$)/i.test(String(url).trim());
}

export function getMainPanelUrl(settings, path = '/login') {
  let base = (settings?.main_panel_url || import.meta.env.VITE_MAIN_PANEL_URL || '')
    .toString()
    .trim()
    .replace(/\/+$/, '');

  if (typeof window !== 'undefined' && !isLocalHostname(window.location.hostname)) {
    if (!base || pointsToLocalhost(base)) {
      const mainHost = window.location.hostname.replace(/^marketing\./i, '');
      base = `https://${mainHost}`;
    }
  } else if (!base) {
    base = DEFAULT_MAIN_PANEL_URL;
  }

  if (!path) return base;
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

export default function MainPanelRedirect({ path = '/login', requireUnauthenticated = true }) {
  const { isAuthenticated, loading } = useAuth();
  const { settings } = useSettings();

  const targetUrl = getMainPanelUrl(settings, path);

  useEffect(() => {
    if (loading) return;
    if (requireUnauthenticated && isAuthenticated) return;
    window.location.replace(targetUrl);
  }, [loading, isAuthenticated, requireUnauthenticated, targetUrl]);

  if (requireUnauthenticated && !loading && isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 14,
        background: '#F4F5F7',
        color: '#171717',
        padding: 24,
        textAlign: 'center',
      }}
    >
      <div className="spinner" style={{ width: 28, height: 28 }} />
      <h2 style={{ fontSize: 18, fontWeight: 600, margin: 0 }}>
        Redirecting to Main Panel...
      </h2>
      <p style={{ fontSize: 14, color: '#525252', maxWidth: 420, margin: 0 }}>
        Marketing Tool accounts are managed through the Vyapar AdNET Main Panel.
      </p>
      <a href={targetUrl} className="btn btn-primary" style={{ marginTop: 4 }}>
        Continue to Main Panel
      </a>
    </div>
  );
}
