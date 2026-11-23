import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, UserRole, AuthResponse } from '../types';
import { apiClient } from '../lib/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password?: string) => Promise<void>;
  loginWithGoogle: (credential: string) => Promise<void>;
  register: (userData: Partial<User> & { password?: string }) => Promise<void>;
  logout: () => void;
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
    // Restore session on mount
    const savedToken = localStorage.getItem('medifind_token');
    const savedUser = localStorage.getItem('medifind_user');

    if (savedToken && savedUser) {
      try {
        setToken(savedToken);
        setUser(JSON.parse(savedUser));
        apiClient.setToken(savedToken);
      } catch {
        localStorage.removeItem('medifind_user');
        localStorage.removeItem('medifind_token');
      }
    }
    setIsLoading(false);
  }, []);

  const login = async (email: string, password?: string) => {
    setIsLoading(true);
    try {
      // Attempt backend API call
      const res = await apiClient.post<AuthResponse>('/auth/login', { email, password });
      if (res && res.accessToken && res.user) {
        setUser(res.user);
        setToken(res.accessToken);
        apiClient.setToken(res.accessToken);
        localStorage.setItem('medifind_user', JSON.stringify(res.user));
        return;
      }
    } catch {
      // Fallback demo user assignment based on email keyword or default
    }

    // Smart fallback if backend is offline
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
    const mockToken = `mock-jwt-${Date.now()}-${role}`;

    setUser(demoUser);
    setToken(mockToken);
    apiClient.setToken(mockToken);
    localStorage.setItem('medifind_user', JSON.stringify(demoUser));
    setIsLoading(false);
  };

  const loginWithGoogle = async (credential: string) => {
    setIsLoading(true);
    try {
      const res = await apiClient.post<AuthResponse>('/auth/google', { credential });
      if (res?.accessToken) {
        setUser(res.user);
        setToken(res.accessToken);
        apiClient.setToken(res.accessToken);
        localStorage.setItem('medifind_user', JSON.stringify(res.user));
        return;
      }
    } catch {
      // Fallback
      const demoUser = DEMO_USERS.CITIZEN;
      const mockToken = `google-mock-jwt-${Date.now()}`;
      setUser(demoUser);
      setToken(mockToken);
      apiClient.setToken(mockToken);
      localStorage.setItem('medifind_user', JSON.stringify(demoUser));
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (userData: Partial<User> & { password?: string }) => {
    setIsLoading(true);
    try {
      const res = await apiClient.post<AuthResponse>('/auth/register', userData);
      if (res?.accessToken) {
        setUser(res.user);
        setToken(res.accessToken);
        apiClient.setToken(res.accessToken);
        localStorage.setItem('medifind_user', JSON.stringify(res.user));
        return;
      }
    } catch {
      // Fallback
    }

    const newUser: User = {
      id: `user-${Date.now()}`,
      email: userData.email || 'user@example.com',
      fullName: userData.fullName || 'Registered User',
      role: userData.role || 'PHARMACY_OWNER',
      pharmacyId: userData.role === 'PHARMACY_OWNER' ? 'pharm-new-01' : undefined,
    };
    const mockToken = `mock-reg-jwt-${Date.now()}`;
    setUser(newUser);
    setToken(mockToken);
    apiClient.setToken(mockToken);
    localStorage.setItem('medifind_user', JSON.stringify(newUser));
    setIsLoading(false);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    apiClient.setToken(null);
    localStorage.removeItem('medifind_token');
    localStorage.removeItem('medifind_user');
  };

  const setDemoUser = (role: UserRole) => {
    const demo = DEMO_USERS[role];
    const mockToken = `demo-token-${role}`;
    setUser(demo);
    setToken(mockToken);
    apiClient.setToken(mockToken);
    localStorage.setItem('medifind_user', JSON.stringify(demo));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isAuthenticated: !!user,
        login,
        loginWithGoogle,
        register,
        logout,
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
