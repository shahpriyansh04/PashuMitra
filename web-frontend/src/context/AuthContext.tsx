import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Farmer } from '../types';
import { authAPI } from '../services/api';

interface AuthContextType {
  farmer: Farmer | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isInitializing: boolean;
  login: (phone: string, password: string) => Promise<{ success: boolean; message?: string }>;
  logout: () => void;
  register: (farmer: Farmer) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [farmer, setFarmer] = useState<Farmer | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    // Check localStorage for existing auth
    const token = localStorage.getItem('token');
    const storedFarmer = localStorage.getItem('farmer');
    if (token && storedFarmer) {
      setFarmer(JSON.parse(storedFarmer));
    }
    setIsInitializing(false);
  }, []);

  const login = async (phone: string, password: string): Promise<{ success: boolean; message?: string }> => {
    setIsLoading(true);
    try {
      const response = await authAPI.login(phone, password);

      if (response.success) {
        const { token, name, id } = response.data;

        // Store the token and user data
        localStorage.setItem('token', token);

        // Create farmer object with the data we have
        const farmerData: Farmer = {
          id,
          name,
          phone,
          aadharNumber: phone, // Using phone as placeholder since we don't get aadhar from login
          pincode: '', // We'll need to fetch this from user profile later
          farmLocation: { lat: 0, lng: 0 },
          farmBoundary: [],
          calculatedArea: 0,
          species: 'poultry',
          sensors: { earTag: false, nfc: false, other: false },
          monitoring: { cctv: false, microphones: false },
          createdAt: new Date().toISOString(),
        };

        setFarmer(farmerData);
        localStorage.setItem('farmer', JSON.stringify(farmerData));

        return { success: true };
      } else {
        return { success: false, message: response.message || 'Login failed' };
      }
    } catch (error: any) {
      console.error('Login error:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Network error. Please try again.'
      };
    } finally {
      setIsLoading(false);
    }
  };

  const register = (farmerData: Farmer) => {
    setFarmer(farmerData);
    localStorage.setItem('farmer', JSON.stringify(farmerData));
  };

  const logout = () => {
    setFarmer(null);
    localStorage.removeItem('farmer');
    localStorage.removeItem('token');
    // The API interceptor will handle removing the auth header
  };

  return (
    <AuthContext.Provider
      value={{
        farmer,
        isAuthenticated: !!farmer,
        isLoading,
        isInitializing,
        login,
        logout,
        register,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
