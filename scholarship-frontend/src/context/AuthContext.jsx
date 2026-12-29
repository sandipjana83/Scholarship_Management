import React, { createContext, useContext, useState } from 'react';
import { authApi } from '../api/authApi';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('mota_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const persistSession = (data) => {
    localStorage.setItem('mota_access_token', data.access);
    localStorage.setItem('mota_refresh_token', data.refresh);
    localStorage.setItem('mota_user', JSON.stringify(data.user));
    setUser(data.user);
  };

  const login = async (credentials) => {
    const data = await authApi.login(credentials);
    persistSession(data);
    return data.user;
  };

  const registerStudent = async (payload) => {
    const data = await authApi.registerStudent(payload);
    persistSession(data);
    return data.user;
  };

  const logout = async () => {
    const refresh = localStorage.getItem('mota_refresh_token');
    try {
      await authApi.logout(refresh);
    } finally {
      localStorage.removeItem('mota_access_token');
      localStorage.removeItem('mota_refresh_token');
      localStorage.removeItem('mota_user');
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: Boolean(user), login, registerStudent, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
