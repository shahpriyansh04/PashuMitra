import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Farmer } from '../types';

interface AuthContextType {
  farmer: Farmer | null;
  isAuthenticated: boolean;
  login: (farmer: Farmer) => void;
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

  useEffect(() => {
    const storedFarmer = localStorage.getItem('farmer');
    if (storedFarmer) {
      setFarmer(JSON.parse(storedFarmer));
    }
  }, []);

  const login = (farmerData: Farmer) => {
    setFarmer(farmerData);
    localStorage.setItem('farmer', JSON.stringify(farmerData));
  };

  const register = (farmerData: Farmer) => {
    setFarmer(farmerData);
    localStorage.setItem('farmer', JSON.stringify(farmerData));
  };

  const logout = () => {
    setFarmer(null);
    localStorage.removeItem('farmer');
  };

  return (
    <AuthContext.Provider
      value={{
        farmer,
        isAuthenticated: !!farmer,
        login,
        logout,
        register,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
