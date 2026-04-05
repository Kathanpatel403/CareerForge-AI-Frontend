import React, { createContext, useContext, useState, useEffect } from 'react';
import { getProfile } from '../api/auth';

interface User {
  id: string;
  email: string;
  full_name: string;
  profile_picture?: string;
  created_at?: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  loginState: (token: string, user: User) => void;
  logoutState: () => void;
  checkAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [isLoading, setIsLoading] = useState(true);

  const checkAuth = async () => {
    setIsLoading(true);
    const storedToken = localStorage.getItem('token');
    
    if (storedToken) {
      try {
        const response = await getProfile();
        if (response.success && response.data) {
          setUser(response.data);
          setToken(storedToken);
        } else {
          logoutState();
        }
      } catch (error) {
        logoutState();
      }
    } else {
      logoutState();
    }
    setIsLoading(false);
  };

  useEffect(() => {
    checkAuth();
  }, []);

  const loginState = (newToken: string, userData: User) => {
    localStorage.setItem('token', newToken);
    setToken(newToken);
    setUser(userData);
  };

  const logoutState = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, loginState, logoutState, checkAuth }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
