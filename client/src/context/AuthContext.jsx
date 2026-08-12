import { createContext, useContext, useState, useEffect } from 'react';
import { apiFetch } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('token') || '');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Restore authenticated user session on mount
  useEffect(() => {
    const initAuth = async () => {
      const storedToken = localStorage.getItem('token');
      if (storedToken) {
        const res = await apiFetch('/auth/me');
        if (res.ok && res.data?.user) {
          setUser(res.data.user);
          setToken(storedToken);
        } else {
          // Stored token is invalid or expired
          localStorage.removeItem('token');
          setToken('');
          setUser(null);
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  const login = async (email, password) => {
    setError(null);
    setLoading(true);
    const res = await apiFetch('/auth/login', {
      method: 'POST',
      body: { email, password },
    });

    setLoading(false);

    if (!res.ok) {
      setError(res.error);
      return { success: false, error: res.error };
    }

    const { token: newToken, user: userData } = res.data;
    localStorage.setItem('token', newToken);
    setToken(newToken);
    setUser(userData);
    return { success: true, user: userData };
  };

  const register = async (name, email, password, role) => {
    setError(null);
    setLoading(true);
    const res = await apiFetch('/auth/register', {
      method: 'POST',
      body: { name, email, password, role },
    });

    setLoading(false);

    if (!res.ok) {
      setError(res.error);
      return { success: false, error: res.error };
    }

    const { token: newToken, user: userData } = res.data;
    localStorage.setItem('token', newToken);
    setToken(newToken);
    setUser(userData);
    return { success: true, user: userData };
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken('');
    setUser(null);
    setError(null);
  };

  const value = {
    user,
    token,
    loading,
    error,
    isAuthenticated: !!token && !!user,
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
