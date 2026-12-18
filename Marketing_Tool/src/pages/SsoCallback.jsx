import { Navigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { getMainPanelUrl } from '../components/auth/MainPanelRedirect';

export default function SsoCallback() {
  const [searchParams] = useSearchParams();
  const { isAuthenticated, loading, ssoError } = useAuth();
  const { settings } = useSettings();

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const hasParams = Boolean(searchParams.get('payload') && searchParams.get('sig'));
  const showError = (!loading && ssoError) || (!loading && !hasParams);
  const message = showError
    ? ssoError || 'Missing SSO session parameters. Please launch Marketing Tool from your Main Panel sidebar.'
    : 'Opening your Marketing Dashboard...';

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--bg-canvas, #F4F5F7)',
        padding: 24,
        textAlign: 'center',
        gap: 14,
      }}
    >
      {showError ? (
        <AlertCircle size={36} color="var(--danger, #dc2626)" />
      ) : (
        <Loader2 size={32} color="var(--primary, #2563eb)" className="spin-icon" />
      )}

      <div style={{ fontSize: 15, fontWeight: 500, color: 'var(--text-primary, #111827)', maxWidth: 420 }}>
        {message}
      </div>

      {showError && (
        <a
          href={getMainPanelUrl(settings, '/dashboard')}
          className="btn btn-primary"
          style={{ marginTop: 6 }}
        >
          Return to Main Panel
        </a>
      )}

      <style>{`
        .spin-icon {
          animation: spinSso 0.85s linear infinite;
        }
        @keyframes spinSso {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
