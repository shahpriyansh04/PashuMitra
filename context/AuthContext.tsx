import React, { createContext, useContext, useState, useEffect } from 'react';
import { Farmer, FarmDetails } from '@/types';

interface AuthContextType {
  user: Farmer | null;
  farmDetails: FarmDetails | null;
  isLoading: boolean;
  login: (aadharOrPhone: string, password: string) => Promise<boolean>;
  register: (farmer: Partial<Farmer>, farmDetails: Partial<FarmDetails>, password: string) => Promise<boolean>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Farmer | null>(null);
  const [farmDetails, setFarmDetails] = useState<FarmDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    setIsLoading(false);
  };

  const login = async (aadharOrPhone: string, password: string): Promise<boolean> => {
    try {
      const mockUser: Farmer = {
        id: '1',
        name: 'Ramesh Kumar',
        phoneNumber: '9876543210',
        aadharNumber: '123456789012',
        pincode: '673001',
        createdAt: new Date().toISOString(),
      };

      const mockFarmDetails: FarmDetails = {
        id: '1',
        farmerId: '1',
        species: ['Poultry'],
        poultryProductionType: 'Broilers',
        poultryFlockSize: 500,
        poultryHousingType: 'Closed',
        poultryAgeGroups: ['Young', 'Grower'],
        poultryBatchingSystem: 'All-in All-out',
        sensorsAvailable: ['Ear Tag', 'NFC'],
        cctvInstalled: true,
        microphonesInstalled: false,
      };

      setUser(mockUser);
      setFarmDetails(mockFarmDetails);
      return true;
    } catch (error) {
      console.error('Login error:', error);
      return false;
    }
  };

  const register = async (
    farmer: Partial<Farmer>,
    farmDetails: Partial<FarmDetails>,
    password: string
  ): Promise<boolean> => {
    try {
      const newUser: Farmer = {
        id: Date.now().toString(),
        name: farmer.name || '',
        phoneNumber: farmer.phoneNumber || '',
        aadharNumber: farmer.aadharNumber || '',
        pincode: farmer.pincode || '',
        farmLocation: farmer.farmLocation,
        createdAt: new Date().toISOString(),
      };

      const newFarmDetails: FarmDetails = {
        id: Date.now().toString(),
        farmerId: newUser.id,
        species: farmDetails.species || [],
        poultryProductionType: farmDetails.poultryProductionType,
        poultryFlockSize: farmDetails.poultryFlockSize,
        poultryHousingType: farmDetails.poultryHousingType,
        poultryAgeGroups: farmDetails.poultryAgeGroups,
        poultryBatchingSystem: farmDetails.poultryBatchingSystem,
        pigHerdSize: farmDetails.pigHerdSize,
        pigHousingType: farmDetails.pigHousingType,
        pigAgeGroups: farmDetails.pigAgeGroups,
        pigBatchingSystem: farmDetails.pigBatchingSystem,
        sensorsAvailable: farmDetails.sensorsAvailable || [],
        cctvInstalled: farmDetails.cctvInstalled || false,
        microphonesInstalled: farmDetails.microphonesInstalled || false,
      };

      setUser(newUser);
      setFarmDetails(newFarmDetails);
      return true;
    } catch (error) {
      console.error('Registration error:', error);
      return false;
    }
  };

  const logout = () => {
    setUser(null);
    setFarmDetails(null);
  };

  return (
    <AuthContext.Provider value={{ user, farmDetails, isLoading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
