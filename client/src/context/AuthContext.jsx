import React, {
  createContext,
  useContext,
  useState,
  useEffect,
} from 'react';

import { authService } from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function verifyUser() {
      try {
        const res = await authService.getMe();

        if (isMounted && res.success && res.data?.user) {
          setUser(res.data.user);
        }
      } catch {
        if (isMounted) {
          localStorage.removeItem('token');
          setUser(null);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    verifyUser();

    return () => {
      isMounted = false;
    };
  }, []);

  const login = async (email, password) => {
    const res = await authService.login(email, password);

    if (!res.success || !res.data?.user) {
      throw new Error(res.message || 'Login failed.');
    }

    if (res.data?.token) {
      localStorage.setItem('token', res.data.token);
    }

    setUser(res.data.user);
    return res.data.user;
  };

  const register = async (name, email, password) => {
    const res = await authService.register(name, email, password);

    if (!res.success || !res.data?.user) {
      throw new Error(res.message || 'Registration failed.');
    }

    if (res.data?.token) {
      localStorage.setItem('token', res.data.token);
    }

    setUser(res.data.user);
    return res.data.user;
  };

  const registerAdmin = async (name, email, password, adminKey) => {
    const res = await authService.registerAdmin(
      name,
      email,
      password,
      adminKey
    );

    if (!res.success || !res.data?.user) {
      throw new Error(res.message || 'Admin registration failed.');
    }

    if (res.data?.token) {
      localStorage.setItem('token', res.data.token);
    }

    setUser(res.data.user);
    return res.data.user;
  };

  const logout = async () => {
    try {
      await authService.logout();
    } finally {
      localStorage.removeItem('token');
      setUser(null);
    }
  };

  const updateUser = (updated) => {
    setUser((prev) => (prev ? { ...prev, ...updated } : prev));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        loading,
        login,
        register,
        registerAdmin,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return context;
}
