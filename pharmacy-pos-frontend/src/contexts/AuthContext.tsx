import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, AuthResponse } from '../types';
import { apiService } from '../services/api';
import { AuditLogService } from '../services/auditLogService';

interface AuthContextType {
  user: User | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check if user is logged in on app start
    const userData = localStorage.getItem('user');

    if (userData) {
      try {
        const user = JSON.parse(userData);
        setUser(user);
      } catch (error) {
        console.error('Error parsing user data:', error);
        localStorage.removeItem('user');
      }
    }

    setIsLoading(false);
  }, []);

  const login = async (username: string, password: string) => {
    try {
      console.log('AuthContext: Attempting login for', username);
      const response: AuthResponse = await apiService.login({ username, password });
      console.log('AuthContext: Login successful, response:', response);

      // Get additional user information from localStorage
      const users = JSON.parse(localStorage.getItem('pharmacy_users') || '[]');
      const userData = users.find((u: any) => u.userID === response.UserID);

      const userObject: User = {
        userID: response.UserID.toString(),
        username: response.Username,
        password: userData?.password || '',
        role: response.Role,
        firstName: userData?.firstName,
        lastName: userData?.lastName,
        email: userData?.email,
        phone: userData?.phone,
        isActive: userData?.isActive ?? true
      };

      // Store user data in localStorage
      localStorage.setItem('user', JSON.stringify(userObject));

      console.log('AuthContext: Setting user object:', userObject);
      setUser(userObject);
      console.log('AuthContext: User state should now be set');
    } catch (error) {
      console.error('AuthContext: Login error:', error);
      throw error;
    }
  };

  const logout = async () => {
    // Log logout event
    if (user) {
      try {
        await AuditLogService.logLogout(
          user.userID.toString(),
          user.username
        );
      } catch (error) {
        console.error('Error logging logout event:', error);
      }
    }

    localStorage.removeItem('user');
    setUser(null);
  };

  const value: AuthContextType = {
    user,
    login,
    logout,
    isLoading
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}; 