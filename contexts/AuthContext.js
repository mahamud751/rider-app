import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem('auth:user');
        if (raw) setUser(JSON.parse(raw));
      } catch {}
      setLoading(false);
    })();
  }, []);

  const register = async ({ email, password, name }) => {
    // Simple local demo auth: persist a single user
    const newUser = { id: Date.now().toString(), email, name: name || email };
    await AsyncStorage.setItem('auth:user', JSON.stringify(newUser));
    setUser(newUser);
  };

  const login = async ({ email, password }) => {
    // Accept any credentials for demo; attach to stored user or create one
    const raw = await AsyncStorage.getItem('auth:user');
    if (raw) {
      const saved = JSON.parse(raw);
      setUser(saved);
    } else {
      const newUser = { id: Date.now().toString(), email, name: email };
      await AsyncStorage.setItem('auth:user', JSON.stringify(newUser));
      setUser(newUser);
    }
  };

  const logout = async () => {
    await AsyncStorage.removeItem('auth:user');
    setUser(null);
  };

  const value = useMemo(() => ({ user, loading, login, register, logout }), [user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}