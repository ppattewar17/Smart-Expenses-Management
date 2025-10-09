// hooks/useAuth.tsx
import { AuthError } from 'firebase/auth';
import React, { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import {
  getAuthErrorMessage,
  loginUser,
  logoutUser,
  registerUser,
  subscribeToAuthState
} from '../services/firebaseService';
import { AuthState, LoginCredentials, RegisterCredentials, User } from '../types';

interface AuthContextType extends AuthState {
  login: (credentials: LoginCredentials) => Promise<void>;
  register: (credentials: RegisterCredentials) => Promise<void>;
  logout: () => Promise<void>;
  error: string | null;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    isLoading: true,
    isAuthenticated: false,
  });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToAuthState((user: User | null) => {
      setAuthState({
        user,
        isLoading: false,
        isAuthenticated: !!user,
      });
    });

    return () => unsubscribe();
  }, []);

  const login = async (credentials: LoginCredentials): Promise<void> => {
    try {
      setError(null);
      setAuthState(prev => ({ ...prev, isLoading: true }));
      await loginUser(credentials);
    } catch (err) {
      const errorMessage = getAuthErrorMessage(err as AuthError);
      setError(errorMessage);
      throw err;
    } finally {
      setAuthState(prev => ({ ...prev, isLoading: false }));
    }
  };

  const register = async (credentials: RegisterCredentials): Promise<void> => {
    try {
      setError(null);
      setAuthState(prev => ({ ...prev, isLoading: true }));
      await registerUser(credentials);
    } catch (err) {
      const errorMessage = getAuthErrorMessage(err as AuthError);
      setError(errorMessage);
      throw err;
    } finally {
      setAuthState(prev => ({ ...prev, isLoading: false }));
    }
  };

  const logout = async (): Promise<void> => {
    try {
      setError(null);
      await logoutUser();
    } catch (err) {
      const errorMessage = getAuthErrorMessage(err as AuthError);
      setError(errorMessage);
      throw err;
    }
  };

  const clearError = () => {
    setError(null);
  };

  return (
    <AuthContext.Provider
      value={{
        ...authState,
        login,
        register,
        logout,
        error,
        clearError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
