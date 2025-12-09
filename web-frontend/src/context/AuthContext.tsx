import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Farmer } from '../types';
import { authAPI } from '../services/api';
import api from '../services/api';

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

        // Store the token
        localStorage.setItem('token', token);

        // Fetch full farmer profile to get pincode, location, and other details
        try {
          const profileResponse = await api.get(`/farmer/get-by-id/${id}`);
          const farmerProfile = profileResponse.data?.data || profileResponse.data;

          if (farmerProfile) {
            // Extract data from nested structure
            const location = farmerProfile.location || {};
            const personalDetails = farmerProfile.personal_details || {};
            const species = farmerProfile.species || {};
            const monitoring = farmerProfile.monitoring || {};
            const aadharFields = farmerProfile.aadhar_fields || {};

            // Create complete farmer object with all available data
            const farmerData: Farmer = {
              id: id || farmerProfile._id,
              name: name || personalDetails.name || '',
              phone: phone || personalDetails.phone || '',
              aadharNumber: aadharFields.aadhaar_number || aadharFields.aadhar_phone || phone,
              pincode: location.pincode || aadharFields.aadhar_pincode || '',
              farmLocation: farmerProfile.farm_location || location.farm_location || { lat: 0, lng: 0 },
              farmBoundary: farmerProfile.farm_boundary || location.farm_boundary || [],
              calculatedArea: location.land_size_acres || farmerProfile.calculated_area || 0,
              species: species.species_type || 'poultry',
              sensors: {
                earTag: monitoring.sensors?.includes('ear_tag') || false,
                nfc: monitoring.sensors?.includes('nfc') || false,
                other: monitoring.sensors?.some((s: string) => s !== 'ear_tag' && s !== 'nfc') || false,
              },
              monitoring: {
                cctv: monitoring.monitoring_equipment?.includes('cctv') || false,
                microphones: monitoring.monitoring_equipment?.includes('microphones') || false,
              },
              createdAt: farmerProfile.createdAt || farmerProfile.created_at || new Date().toISOString(),
            };

            setFarmer(farmerData);
            localStorage.setItem('farmer', JSON.stringify(farmerData));
          } else {
            // Fallback: Create farmer object with minimal data if profile fetch fails
            const farmerData: Farmer = {
              id,
              name,
              phone,
              aadharNumber: phone,
              pincode: '',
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
          }
        } catch (profileError: any) {
          console.error('Error fetching farmer profile:', profileError);
          // Fallback: Create farmer object with minimal data if profile fetch fails
          const farmerData: Farmer = {
            id,
            name,
            phone,
            aadharNumber: phone,
            pincode: '',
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
        }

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
