import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../services/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('ecotrack_user');
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(false);
  }, []);

  const switchUser = (user) => {
    setCurrentUser(user);
    localStorage.setItem('ecotrack_user', JSON.stringify(user));
    if (user.token) {
      localStorage.setItem('ecotrack_token', user.token);
    }
  };

  const login = async (credentials) => {
    const data = await api.login(credentials);
    if (data.user && data.token) {
      const userWithToken = { ...data.user, token: data.token };
      switchUser(userWithToken);
    }
    return data;
  };

  const register = async (userData) => {
    const data = await api.register(userData);
    if (data.user && data.token) {
      const userWithToken = { ...data.user, token: data.token };
      switchUser(userWithToken);
    }
    return data;
  };

  const logout = () => {
    localStorage.removeItem('ecotrack_user');
    localStorage.removeItem('ecotrack_token');
    setCurrentUser(null);
  };

  const refreshUserData = async () => {
    if (!currentUser?._id && !currentUser?.id) return;
    try {
      const id = currentUser._id || currentUser.id;
      const refreshed = await api.getProfile(id);
      const updated = { ...currentUser, ...refreshed };
      setCurrentUser(updated);
      localStorage.setItem('ecotrack_user', JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (!currentUser?._id) return undefined;
    const syncUser = () => refreshUserData();
    window.addEventListener('ecotrack:data-changed', syncUser);
    const timer = window.setInterval(syncUser, 5000);
    return () => {
      window.removeEventListener('ecotrack:data-changed', syncUser);
      window.clearInterval(timer);
    };
  }, [currentUser?._id]);

  return (
    <AuthContext.Provider value={{
      currentUser,
      switchUser,
      login,
      register,
      logout,
      refreshUserData,
      loading
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
