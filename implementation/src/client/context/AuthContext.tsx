import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Address } from '../../server/db/types.js';
import { api } from '../api.js';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, password: string, phone?: string) => Promise<User>;
  logout: () => void;
  updateProfile: (data: {
    name?: string;
    email?: string;
    phone?: string;
    avatar?: string;
    addresses?: Address[];
    currentPassword?: string;
  }) => Promise<string>;
  changePassword: (data: {
    currentPassword: string;
    newPassword?: string;
    newEmail?: string;
  }) => Promise<string>;
  refreshUser: () => Promise<void>;
  isAdmin: boolean;
  isSuperAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const refreshUser = async () => {
    const token = localStorage.getItem('novastore_token');
    if (!token) {
      setUser(null);
      return;
    }
    try {
      const res = await api.auth.me();
      if (res.user) setUser(res.user);
    } catch {
      localStorage.removeItem('novastore_token');
      localStorage.removeItem('novastore_refresh_token');
      setUser(null);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('novastore_token');
    if (token) {
      api.auth
        .me()
        .then(res => {
          if (res.user) setUser(res.user);
        })
        .catch(() => {
          localStorage.removeItem('novastore_token');
          localStorage.removeItem('novastore_refresh_token');
          setUser(null);
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const mergeGuestCartIfAny = async () => {
    const guestId = localStorage.getItem('novastore_guest_id');
    if (guestId) {
      try {
        await api.cart.merge(guestId);
      } catch (e) {
        console.warn('Failed to merge guest cart', e);
      }
    }
  };

  const login = async (email: string, password: string): Promise<User> => {
    const res = await api.auth.login(email, password);
    localStorage.setItem('novastore_token', res.accessToken);
    localStorage.setItem('novastore_refresh_token', res.refreshToken);
    setUser(res.user);
    await mergeGuestCartIfAny();
    return res.user;
  };

  const register = async (name: string, email: string, password: string, phone?: string): Promise<User> => {
    const res = await api.auth.register(name, email, password, phone);
    localStorage.setItem('novastore_token', res.accessToken);
    localStorage.setItem('novastore_refresh_token', res.refreshToken);
    setUser(res.user);
    await mergeGuestCartIfAny();
    return res.user;
  };

  const updateProfile = async (data: {
    name?: string;
    email?: string;
    phone?: string;
    avatar?: string;
    addresses?: Address[];
    currentPassword?: string;
  }): Promise<string> => {
    const res = await api.auth.updateProfile(data);
    localStorage.setItem('novastore_token', res.accessToken);
    localStorage.setItem('novastore_refresh_token', res.refreshToken);
    setUser(res.user);
    return res.message || 'Profile updated successfully.';
  };

  const changePassword = async (data: {
    currentPassword: string;
    newPassword?: string;
    newEmail?: string;
  }): Promise<string> => {
    const res = await api.auth.changePassword(data);
    localStorage.setItem('novastore_token', res.accessToken);
    localStorage.setItem('novastore_refresh_token', res.refreshToken);
    setUser(res.user);
    return res.message || 'Credentials updated successfully.';
  };

  const logout = () => {
    localStorage.removeItem('novastore_token');
    localStorage.removeItem('novastore_refresh_token');
    setUser(null);
  };

  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const isAdmin =
    user?.role === 'SUPER_ADMIN' ||
    user?.role === 'ADMIN' ||
    user?.role === 'MANAGER' ||
    user?.role === 'STAFF';

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        updateProfile,
        changePassword,
        refreshUser,
        isAdmin,
        isSuperAdmin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
