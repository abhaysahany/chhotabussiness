import { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest, getStoredToken, setStoredToken } from '../services/api';

const AuthContext = createContext(null);
const inflightSsoRequests = new Map();

function verifySsoOnce(payload, sig) {
  const key = `${payload}:${sig}`;
  if (!inflightSsoRequests.has(key)) {
    const req = apiRequest('/auth/sso-verify', {
      method: 'POST',
      body: JSON.stringify({ payload, sig }),
    }).finally(() => {
      setTimeout(() => inflightSsoRequests.delete(key), 5000);
    });
    inflightSsoRequests.set(key, req);
  }
  return inflightSsoRequests.get(key);
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [ssoError, setSsoError] = useState('');

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(window.location.search);
    const ssoPayload = params.get('payload');
    const ssoSig = params.get('sig');

    if (ssoPayload && ssoSig) {
      verifySsoOnce(ssoPayload, ssoSig)
        .then((res) => {
          setStoredToken(res.token);
          if (active) {
            setUser(res.user);
            setSsoError('');
          }
          params.delete('payload');
          params.delete('sig');
          const nextQuery = params.toString();
          const cleanUrl = `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ''}${window.location.hash || ''}`;
          window.history.replaceState({}, '', cleanUrl);
        })
        .catch((err) => {
          if (active) {
            setSsoError(err.message || 'SSO verification failed.');
          }
          const existingToken = getStoredToken();
          if (existingToken) {
            return apiRequest('/auth/me')
              .then((res) => {
                if (active) setUser(res.user);
              })
              .catch(() => {
                setStoredToken(null);
                if (active) setUser(null);
              });
          }
          if (active) setUser(null);
        })
        .finally(() => {
          if (active) setLoading(false);
        });

      return () => {
        active = false;
      };
    }

    const token = getStoredToken();
    if (!token) {
      setLoading(false);
      return;
    }

    apiRequest('/auth/me')
      .then((res) => {
        if (active) setUser(res.user);
      })
      .catch(() => {
        setStoredToken(null);
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const login = async (credentials) => {
    const res = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
    setStoredToken(res.token);
    setUser(res.user);
    return res;
  };

  const register = async (payload) => {
    const res = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setStoredToken(res.token);
    setUser(res.user);
    return res;
  };

  const verifySso = async (payload, sig) => {
    const res = await verifySsoOnce(payload, sig);
    setStoredToken(res.token);
    setUser(res.user);
    setSsoError('');
    return res;
  };

  const logout = async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network errors on logout
    } finally {
      setStoredToken(null);
      setUser(null);
    }
  };

  const hasPermission = (permission) => {
    if (!user?.is_admin) return false;
    return Array.isArray(user.permissions) && user.permissions.includes(permission);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        ssoError,
        isAuthenticated: Boolean(user),
        isAdmin: Boolean(user?.is_admin),
        hasPermission,
        login,
        register,
        verifySso,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
