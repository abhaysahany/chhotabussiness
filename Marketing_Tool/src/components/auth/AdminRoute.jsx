import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import MainPanelRedirect from './MainPanelRedirect';

export default function AdminRoute({ children }) {
  const { isAuthenticated, isAdmin, loading } = useAuth();

  if (loading) {
    return null;
  }

  if (!isAuthenticated) {
    return <MainPanelRedirect path="/login" requireUnauthenticated={false} />;
  }

  if (!isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
