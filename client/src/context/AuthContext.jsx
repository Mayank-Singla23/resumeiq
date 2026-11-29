import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('resumeiq_token');
    if (!token) {
      setLoading(false);
      return;
    }

    api.get('/auth/me')
      .then((response) => setUser(response.data.user))
      .catch(() => {
        localStorage.removeItem('resumeiq_token');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const value = useMemo(() => ({
    user,
    loading,
    setSession(token, nextUser) {
      localStorage.setItem('resumeiq_token', token);
      setUser(nextUser);
    },
    logout() {
      // Tell the server to cancel the token, then forget it here. The local
      // logout happens straight away even if the server cannot be reached.
      // The token is read now and sent explicitly, because it is removed from
      // storage on the next line, before the request actually leaves.
      const token = localStorage.getItem('resumeiq_token');
      if (token) {
        api.post('/auth/logout', null, { headers: { Authorization: `Bearer ${token}` } }).catch(() => {});
      }
      localStorage.removeItem('resumeiq_token');
      setUser(null);
    },
  }), [user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return context;
}
