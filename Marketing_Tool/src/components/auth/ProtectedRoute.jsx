import { useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import MainPanelRedirect from './MainPanelRedirect';

export default function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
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
    return <MainPanelRedirect path="/login" requireUnauthenticated={false} />;
  }

  return children;
}
