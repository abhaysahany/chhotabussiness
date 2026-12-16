import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Home, SearchX, UserPlus } from 'lucide-react';
import { useBranding } from '../utils/branding';

function NotFoundPage({ user, onNavigate }) {
  const navigate = useNavigate();
  const { appName } = useBranding();

  const handleGo = (path) => {
    if (onNavigate) {
      onNavigate(path);
    } else {
      navigate(path);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.5rem',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '520px',
          background: '#ffffff',
          borderRadius: '20px',
          border: '1px solid #E2E8F0',
          boxShadow: '0 20px 45px -12px rgba(15, 76, 129, 0.12)',
          padding: '2.5rem 2rem',
          textAlign: 'center',
          position: 'relative',
          zIndex: 2,
        }}
      >
        <div
          style={{
            width: '76px',
            height: '76px',
            borderRadius: '22px',
            background: 'linear-gradient(135deg, #FEF2F2 0%, #FEE2E2 100%)',
            border: '1px solid #FECACA',
            color: '#DC2626',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 1.25rem',
          }}
        >
          <SearchX size={36} strokeWidth={2} />
        </div>

        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            background: '#F1F5F9',
            color: '#0F4C81',
            padding: '0.3rem 0.85rem',
            borderRadius: '999px',
            fontSize: '0.75rem',
            fontWeight: 800,
            letterSpacing: '0.06em',
            marginBottom: '0.85rem',
          }}
        >
          ERROR 404 • NOT FOUND
        </div>

        <h1
          style={{
            fontFamily: 'Poppins, Plus Jakarta Sans, sans-serif',
            fontSize: '1.65rem',
            fontWeight: 800,
            color: '#0F172A',
            margin: '0 0 0.65rem 0',
            letterSpacing: '-0.02em',
          }}
        >
          User or Page Not Found
        </h1>

        <p
          style={{
            color: '#64748B',
            fontSize: '0.92rem',
            lineHeight: 1.6,
            margin: '0 0 1.75rem 0',
          }}
        >
          This partner profile is not registered on <strong>{appName}</strong>, or the page link you entered does not exist.
        </p>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '0.75rem',
            justifyContent: 'center',
          }}
        >
          <button
            type="button"
            onClick={() => handleGo(user ? '/dashboard' : '/')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              background: 'linear-gradient(105deg, #0B192C 0%, #1E40AF 100%)',
              color: '#ffffff',
              border: 'none',
              padding: '0.75rem 1.35rem',
              borderRadius: '10px',
              fontWeight: 700,
              fontSize: '0.88rem',
              cursor: 'pointer',
              boxShadow: '0 6px 16px rgba(15, 76, 129, 0.22)',
            }}
          >
            <Home size={16} />
            {user ? 'Back to Dashboard' : 'Go to Homepage'}
          </button>

          {!user ? (
            <button
              type="button"
              onClick={() => handleGo('/register')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                background: 'linear-gradient(105deg, #D97706 0%, #F59E0B 100%)',
                color: '#ffffff',
                border: 'none',
                padding: '0.75rem 1.35rem',
                borderRadius: '10px',
                fontWeight: 700,
                fontSize: '0.88rem',
                cursor: 'pointer',
              }}
            >
              <UserPlus size={16} />
              Register Partner
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate(-1)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                background: '#F8FAFC',
                color: '#334155',
                border: '1px solid #CBD5E1',
                padding: '0.75rem 1.35rem',
                borderRadius: '10px',
                fontWeight: 600,
                fontSize: '0.88rem',
                cursor: 'pointer',
              }}
            >
              <ArrowLeft size={16} />
              Go Back
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default NotFoundPage;
