import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, UserRole, AuthResponse } from '../types';
import { apiClient } from '../lib/api';

const IS_DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isDemoMode: boolean;
  login: (email: string, password?: string) => Promise<void>;
  loginWithGoogle: (credential: string) => Promise<void>;
  register: (userData: Partial<User> & { password?: string }) => Promise<void>;
  logout: () => void;
  updateUser: (patch: Partial<User>) => void;
  setDemoUser: (role: UserRole) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const DEMO_USERS: Record<UserRole, User> = {
  CITIZEN: {
    id: 'user-cit-01',
    email: 'citizen@example.com',
    fullName: 'Aarav Sharma',
    role: 'CITIZEN',
  },
  PHARMACY_OWNER: {
    id: 'user-pharm-01',
    email: 'owner@sanjeevanimedicos.in',
    fullName: 'Rajesh Kumar Gupta',
    role: 'PHARMACY_OWNER',
    pharmacyId: 'pharm-apollo-koramangala',
  },
  PHARMACY_STAFF: {
    id: 'user-staff-01',
    email: 'staff@sanjeevanimedicos.in',
    fullName: 'Vikas Verma',
    role: 'PHARMACY_STAFF',
    pharmacyId: 'pharm-apollo-koramangala',
  },
  CLINICAL_REVIEWER: {
    id: 'user-rev-01',
    email: 'reviewer.sharma@medifind.in',
    fullName: 'Dr. Suresh Sharma',
    role: 'CLINICAL_REVIEWER',
    registrationNumber: 'DL-PH-4921',
  },
  ADMIN: {
    id: 'user-admin-01',
    email: 'admin@medifind.gov.in',
    fullName: 'MediFind Administrator',
    role: 'ADMIN',
  },
};

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    let active = true;
    const restoreSession = async () => {
      const savedUser = localStorage.getItem('medifind_user');
      if (!savedUser) {
        if (active) setIsLoading(false);
        return;
      }

      try {
        const parsedUser: User = JSON.parse(savedUser);
        if (IS_DEMO_MODE) {
          if (active) {
            setUser(parsedUser);
            const demoToken = `demo-token-${parsedUser.role}`;
            setToken(demoToken);
            apiClient.setToken(demoToken);
          }
          return;
        }

        const refreshed = await apiClient.refreshSession();
        if (!active) return;

        if (refreshed?.accessToken && refreshed?.user) {
          setUser(refreshed.user);
          setToken(refreshed.accessToken);
          apiClient.setToken(refreshed.accessToken);
          localStorage.setItem('medifind_user', JSON.stringify(refreshed.user));
        } else {
          localStorage.removeItem('medifind_user');
          setUser(null);
          setToken(null);
        }
      } catch {
        localStorage.removeItem('medifind_user');
      } finally {
        if (active) setIsLoading(false);
      }
    };

    void restoreSession();
    return () => {
      active = false;
    };
  }, []);

  const persistSession = (sessionUser: User, accessToken: string) => {
    setUser(sessionUser);
    setToken(accessToken);
    apiClient.setToken(accessToken);
    localStorage.setItem('medifind_user', JSON.stringify(sessionUser));
  };

  const login = async (email: string, password?: string) => {
    setIsLoading(true);
    try {
      const res = await apiClient.post<AuthResponse>('/auth/login', { email, password });
      if (res?.accessToken && res?.user) {
        persistSession(res.user, res.accessToken);
        return;
      }
      throw new Error('Authentication failed. Invalid server response.');
    } catch (err) {
      if (!IS_DEMO_MODE) {
        throw err;
      }

      let role: UserRole = 'CITIZEN';
      if (email.includes('pharmacy') || email.includes('owner') || email.includes('chemist')) {
        role = 'PHARMACY_OWNER';
      } else if (email.includes('reviewer') || email.includes('doc')) {
        role = 'CLINICAL_REVIEWER';
      } else if (email.includes('admin')) {
        role = 'ADMIN';
      }

      const demoUser: User = {
        ...DEMO_USERS[role],
        email,
        fullName: email.split('@')[0].replace(/[._]/g, ' '),
      };
      persistSession(demoUser, `mock-jwt-${Date.now()}-${role}`);
    } finally {
      setIsLoading(false);
    }
  };

  const loginWithGoogle = async (credential: string) => {
    setIsLoading(true);
    try {
      const res = await apiClient.post<AuthResponse>('/auth/google', { idToken: credential });
      if (res?.accessToken && res?.user) {
        persistSession(res.user, res.accessToken);
        return;
      }
      throw new Error('Google authentication failed.');
    } catch (err) {
      if (!IS_DEMO_MODE) {
        throw err;
      }
      persistSession(DEMO_USERS.CITIZEN, `google-mock-jwt-${Date.now()}`);
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (userData: Partial<User> & { password?: string }) => {
    setIsLoading(true);
    try {
      const res = await apiClient.post<AuthResponse>('/auth/register', userData);
      if (res?.accessToken && res?.user) {
        persistSession(res.user, res.accessToken);
        return;
      }
      throw new Error('Registration failed.');
    } catch (err) {
      if (!IS_DEMO_MODE) {
        throw err;
      }

      const newUser: User = {
        id: `user-${Date.now()}`,
        email: userData.email || 'user@example.com',
        fullName: userData.fullName || 'Registered User',
        role: userData.role || 'CITIZEN',
      };
      persistSession(newUser, `mock-reg-jwt-${Date.now()}`);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    void apiClient.post('/auth/logout').catch(() => {
      // Clear local session even if network logout fails
    });
    setUser(null);
    setToken(null);
    apiClient.setToken(null);
    localStorage.removeItem('medifind_token');
    localStorage.removeItem('medifind_user');
  };

  const updateUser = (patch: Partial<User>) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, ...patch };
      localStorage.setItem('medifind_user', JSON.stringify(updated));
      return updated;
    });
  };

  const setDemoUser = (role: UserRole) => {
    if (!IS_DEMO_MODE) return;
    const demo = DEMO_USERS[role];
    persistSession(demo, `demo-token-${role}`);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isAuthenticated: !!user,
        isDemoMode: IS_DEMO_MODE,
        login,
        loginWithGoogle,
        register,
        logout,
        updateUser,
        setDemoUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
