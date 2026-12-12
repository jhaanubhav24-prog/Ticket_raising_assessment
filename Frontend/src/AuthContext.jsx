import { createContext, useContext, useEffect, useState } from 'react';
import { api } from './api.js';

// Context is data that any component can read without passing props around.
// Here it holds "who is logged in right now".
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);       // null means nobody is logged in
  const [loading, setLoading] = useState(true); // true while we check the cookie on page load
  const [authError, setAuthError] = useState('');

  async function refreshUser() {
    setLoading(true);
    setAuthError('');
    try {
      const data = await api.get('/user/me');
      setUser(data.user);
    } catch (err) {
      if (err.status === 401) {
        setUser(null);
      } else {
        setAuthError(err.message);
      }
    } finally {
      setLoading(false);
    }
  }

  // On page load (or refresh), ask the backend whether the cookie is still valid.
  useEffect(() => {
    refreshUser();
  }, []);

  // api.js sends this event whenever the backend answers 401
  useEffect(() => {
    const handleExpired = () => {
      setUser(null);
      setAuthError('');
    };
    window.addEventListener('session-expired', handleExpired);
    return () => window.removeEventListener('session-expired', handleExpired);
  }, []);

  // The login response does not include the user's role, so after logging in
  // we call /user/me, which returns the full user (id, name, email, role).
  async function login(email, password) {
    await api.post('/user/login', { email, password });
    const data = await api.get('/user/me');
    setUser(data.user);
    setAuthError('');
  }

  async function register(name, email, password) {
    await api.post('/user/register', { name, email, password });
    const data = await api.get('/user/me');
    setUser(data.user);
    setAuthError('');
  }

  // In this backend logout is a GET request. It also blocks the old token in Redis.
  async function logout() {
    try {
      await api.get('/user/logout');
    } catch (err) {
      // Even if the request fails (for example the token already expired),
      // we still clear the user on screen.
    }
    setUser(null);
    setAuthError('');
  }

  const value = { user, loading, authError, refreshUser, login, register, logout };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Used in other components like this:  const { user } = useAuth();
export function useAuth() {
  return useContext(AuthContext);
}
