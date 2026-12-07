import { createContext, useContext, useEffect, useState, useCallback, useMemo, type ReactNode } from 'react';
import { apiClient } from '../lib/api';
import type { User, LoginRequest, RegisterRequest } from '../types/api';
import toast from 'react-hot-toast';

// The API sends tiers in uppercase ("FREE"); the app compares lowercase ("free").
const normalizeUser = (user: User): User => ({
  ...user,
  subscription_tier: (user.subscription_tier?.toLowerCase() ?? 'free') as User['subscription_tier'],
});

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (data: LoginRequest) => Promise<void>;
  register: (data: RegisterRequest) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const isAuthenticated = useMemo(() => {
    return !!user;
  }, [user]);

  // Initialize auth state on mount
  useEffect(() => {
    const initAuth = async () => {
      try {
        // Only try to get user data if we have tokens
        if (apiClient.isAuthenticated()) {
          try {
            const userData = await apiClient.getCurrentUser();
            setUser(normalizeUser(userData));
          } catch (error) {
            console.error('Failed to get current user, clearing tokens:', error);
            // Clear invalid tokens
            await apiClient.logout();
          }
        }
      } catch (error) {
        console.error('Failed to initialize auth:', error);
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();
  }, []);

  const login = useCallback(async (data: LoginRequest) => {
    // Don't set loading state for login attempts to prevent unnecessary re-renders
    try {
      const authResponse = await apiClient.login(data);
      setUser(normalizeUser(authResponse.user));
      toast.success('Login successful!');
    } catch (error: any) {
      console.error('Login error:', error);
      // Don't show toast here - let the form component handle error display
      throw error;
    }
  }, []);

  const register = useCallback(async (data: RegisterRequest) => {
    // Don't set loading state for register attempts to prevent unnecessary re-renders
    try {
      const authResponse = await apiClient.register(data);
      setUser(normalizeUser(authResponse.user));
      toast.success('Registration successful! Please check your email for verification.');
    } catch (error: any) {
      console.error('Register error:', error);
      // Don't show toast here - let the form component handle error display
      throw error;
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiClient.logout();
      setUser(null);
      toast.success('Logged out successfully');
    } catch (error) {
      console.error('Logout error:', error);
      // Still clear user state even if API call fails
      setUser(null);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      if (apiClient.isAuthenticated()) {
        const userData = await apiClient.getCurrentUser();
        setUser(normalizeUser(userData));
      }
    } catch (error) {
      console.error('Failed to refresh user:', error);
      // If refresh fails, user might need to log in again
      setUser(null);
    }
  }, []);

  const value: AuthContextType = useMemo(() => ({
    user,
    isLoading,
    isAuthenticated,
    login,
    register,
    logout,
    refreshUser,
  }), [user, isLoading, isAuthenticated, login, register, logout, refreshUser]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

// Remove default export for Fast Refresh compatibility