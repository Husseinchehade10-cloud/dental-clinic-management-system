import React, { createContext, useContext, useState } from 'react';

const UserContext = createContext(null);

const KEYS = { user: 'dcms_user', role: 'dcms_role', token: 'dcms_token' };

// Read from localStorage first, fall back to sessionStorage
const readStorage = (key) => {
  return localStorage.getItem(key) || sessionStorage.getItem(key) || null;
};

const clearStorage = () => {
  [localStorage, sessionStorage].forEach((s) => {
    s.removeItem(KEYS.user);
    s.removeItem(KEYS.role);
    s.removeItem(KEYS.token);
  });
};

export const UserProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(readStorage(KEYS.user)); } catch { return null; }
  });
  const [role, setRole] = useState(() => readStorage(KEYS.role));

  // rememberMe=true → localStorage (persists across sessions)
  // rememberMe=false → sessionStorage (cleared when tab/browser closes)
  const login = (userData, userRole, token, rememberMe = false) => {
    clearStorage();
    const storage = rememberMe ? localStorage : sessionStorage;
    storage.setItem(KEYS.user, JSON.stringify(userData));
    storage.setItem(KEYS.role, userRole);
    storage.setItem(KEYS.token, token);
    setUser(userData);
    setRole(userRole);
  };

  const logout = () => {
    clearStorage();
    setUser(null);
    setRole(null);
    window.location.href = '/';
  };

  return (
    <UserContext.Provider value={{ user, role, login, logout }}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => useContext(UserContext);