/**
 * AuthContext — Minimal authentication context for the Poker Platform.
 *
 * Provides login/register via the backend REST API, persists JWT + user
 * to localStorage, and exposes user state to all components via React Context.
 */

import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';

const API_BASE = '/api';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  // ─── Restore from localStorage on mount ────────────
  useEffect(() => {
    try {
      const savedToken = localStorage.getItem('poker_token');
      const savedUser = localStorage.getItem('poker_user');
      if (savedToken && savedUser) {
        setToken(savedToken);
        setUser(JSON.parse(savedUser));
      }
    } catch {
      // Invalid stored data — clear it
      localStorage.removeItem('poker_token');
      localStorage.removeItem('poker_user');
    }
    setLoading(false);
  }, []);

  // ─── Login ─────────────────────────────────────────
  const login = useCallback(async (username, password) => {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error || data.message || 'Login failed');

    const { user: userData, token: jwt } = data.data;
    setUser(userData);
    setToken(jwt);
    localStorage.setItem('poker_token', jwt);
    localStorage.setItem('poker_user', JSON.stringify(userData));
    return userData;
  }, []);

  // ─── Register ──────────────────────────────────────
  const register = useCallback(async (username, email, password, role = 'PLAYER') => {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, email, password, role }),
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error || data.message || 'Registration failed');

    const { user: userData, token: jwt } = data.data;
    setUser(userData);
    setToken(jwt);
    localStorage.setItem('poker_token', jwt);
    localStorage.setItem('poker_user', JSON.stringify(userData));
    return userData;
  }, []);

  // ─── Logout ────────────────────────────────────────
  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('poker_token');
    localStorage.removeItem('poker_user');
  }, []);

  const value = {
    user,
    token,
    loading,
    isAuthenticated: !!user,
    login,
    register,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
