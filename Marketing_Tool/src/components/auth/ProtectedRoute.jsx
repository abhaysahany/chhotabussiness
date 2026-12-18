import { useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import MainPanelRedirect, { getMainPanelUrl } from './MainPanelRedirect';

export default function ProtectedRoute({ children }) {
  const { isAuthenticated, loading, ssoError } = useAuth();
  const { settings } = useSettings();
  const location = useLocation();

  if (loading) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100vh',
          color: 'var(--text-muted)',
          fontSize: '14px',
        }}
      >
        Loading workspace...
      </div>
    );
  }

  if (!isAuthenticated) {
    if (ssoError) {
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
          <h2 style={{ fontSize: 18, fontWeight: 600, margin: 0, color: '#dc2626' }}>
            SSO Login Failed
          </h2>
          <p style={{ fontSize: 14, color: '#525252', maxWidth: 460, margin: 0 }}>
            {ssoError}
          </p>
          <a href={getMainPanelUrl(settings, '/dashboard')} className="btn btn-primary" style={{ marginTop: 4 }}>
            Return to Main Panel
          </a>
        </div>
      );
    }
    return <MainPanelRedirect path="/login" requireUnauthenticated={false} />;
  }

  return children;
}
