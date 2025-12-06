import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Farmer, FarmDetails } from '@/types';
import { API_ENDPOINTS } from '@/lib/config';

export type UserRole = 'farmer' | 'vet' | 'auditor' | 'cleaner';

export interface AuthUser {
  id: string;
  name: string;
  role: UserRole;
  token: string;
}

interface AuthContextType {
  user: AuthUser | null;
  farmDetails: FarmDetails | null;
  isLoading: boolean;
  login: (role: UserRole, identifier: string, password: string) => Promise<boolean>;
  register: (farmer: Partial<Farmer>, farmDetails: Partial<FarmDetails>, password: string) => Promise<boolean>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const AUTH_STORAGE_KEY = '@auth_user';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [farmDetails, setFarmDetails] = useState<FarmDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const storedAuth = await AsyncStorage.getItem(AUTH_STORAGE_KEY);
      if (storedAuth) {
        const authData = JSON.parse(storedAuth);
        setUser(authData);
      }
    } catch (error) {
      console.error('Error checking auth:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (role: UserRole, identifier: string, password: string): Promise<boolean> => {
    try {
      const endpoint = API_ENDPOINTS[role]?.login;
      if (!endpoint) {
        console.error('Invalid role:', role);
        return false;
      }

      const requestBody = role === 'farmer' 
        ? { phone: identifier, password }
        : { email: identifier, password };

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const data = await response.json();

      if (data.success && data.data) {
        const authUser: AuthUser = {
          id: data.data.id,
          name: data.data.name,
          role: data.data.role,
          token: data.data.token,
        };

        setUser(authUser);
        await AsyncStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(authUser));
        return true;
      } else {
        console.error('Login failed:', data.message || 'Unknown error');
        return false;
      }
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

      setUser(null);
      setFarmDetails(newFarmDetails);
      return true;
    } catch (error) {
      console.error('Registration error:', error);
      return false;
    }
  };

  const logout = async () => {
    try {
      await AsyncStorage.removeItem(AUTH_STORAGE_KEY);
      setUser(null);
      setFarmDetails(null);
    } catch (error) {
      console.error('Logout error:', error);
    }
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
