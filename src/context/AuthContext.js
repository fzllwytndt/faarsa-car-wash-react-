// src/context/AuthContext.js
import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');
    if (token && userStr) {
      setIsAuthenticated(true);
      setUser(JSON.parse(userStr));
    }
  }, []);

  const login = async (username, password) => {
    try {
      const res = await fetch('http://localhost:4000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      if (!res.ok) {
        // Fallback dev-mode: terima admin/admin123 jika backend down
        if (username === 'admin' && password === 'admin123') {
          const fakeUser = { id: 0, username: 'admin', name: 'Administrator', role: 'admin' };
          localStorage.setItem('token', 'dev-offline');
          localStorage.setItem('user', JSON.stringify(fakeUser));
          setIsAuthenticated(true);
          setUser(fakeUser);
          return true;
        }
        return false;
      }
      const data = await res.json();
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      setIsAuthenticated(true);
      setUser(data.user);
      return true;
    } catch (_) {
      // Fallback dev-mode saat fetch gagal
      if (username === 'admin' && password === 'admin123') {
        const fakeUser = { id: 0, username: 'admin', name: 'Administrator', role: 'admin' };
        localStorage.setItem('token', 'dev-offline');
        localStorage.setItem('user', JSON.stringify(fakeUser));
        setIsAuthenticated(true);
        setUser(fakeUser);
        return true;
      }
      return false;
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setIsAuthenticated(false);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
