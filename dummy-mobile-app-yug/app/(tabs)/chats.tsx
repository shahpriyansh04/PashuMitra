import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useAuth } from '@/context/AuthContext';
import { router } from 'expo-router';
import { API_BASE_URL, API_ENDPOINTS } from '@/lib/config';
import { User, AlertCircle, Search } from 'lucide-react-native';

interface FarmerData {
  _id: string;
  personal_details: {
    name: string;
    phone: string;
    email: string;
    gender: string;
    category: string;
    annual_income: number | null;
  };
  location: {
    village: string;
    district: string;
    state: string;
    pincode: string;
  };
  role: string;
}

interface FarmerDisplay {
  id: string;
  name: string;
  phone: string;
  location: string;
}

export default function ChatsScreen() {
  const { user } = useAuth();
  const [farmers, setFarmers] = useState<FarmerDisplay[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const mapFarmerData = (farmer: FarmerData): FarmerDisplay => {
    const location = farmer.location?.village
      ? `${farmer.location.village}, ${farmer.location.district}`
      : farmer.location?.district || 'Location not specified';
    
    return {
      id: farmer._id,
      name: farmer.personal_details?.name || 'Unknown Farmer',
      phone: farmer.personal_details?.phone || '',
      location: location,
    };
  };

  const fetchFarmers = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };

      if (user?.token) {
        headers['Authorization'] = `Bearer ${user.token}`;
      }

      const response = await fetch(API_ENDPOINTS.farmer.getAll, {
        method: 'GET',
        headers,
      });

      const data = await response.json();

      if (data.success && data.data && Array.isArray(data.data)) {
        const mappedFarmers: FarmerDisplay[] = data.data.map(mapFarmerData);
        // Sort alphabetically by name
        mappedFarmers.sort((a, b) => a.name.localeCompare(b.name));
        setFarmers(mappedFarmers);
      } else {
        throw new Error(data.message || 'Failed to fetch farmers');
      }
    } catch (err: any) {
      console.error('Error fetching farmers:', err);
      setError(err.message || 'Failed to load farmers');
      setFarmers([]);
    } finally {
      setLoading(false);
    }
  }, [user?.token]);

  useEffect(() => {
    fetchFarmers();
  }, [fetchFarmers]);

  const handleFarmerPress = (farmer: FarmerDisplay) => {
    router.push({
      pathname: `/chat/${farmer.id}`,
      params: {
        name: farmer.name,
        phone: farmer.phone,
        location: farmer.location,
      },
    });
  };

  const renderFarmerItem = ({ item }: { item: FarmerDisplay }) => {
    return (
      <TouchableOpacity
        style={styles.farmerItem}
        onPress={() => handleFarmerPress(item)}
        activeOpacity={0.7}
      >
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{item.name.charAt(0).toUpperCase()}</Text>
        </View>
        <View style={styles.farmerInfo}>
          <Text style={styles.farmerName}>{item.name}</Text>
          {item.location && (
            <Text style={styles.farmerLocation} numberOfLines={1}>
              {item.location}
            </Text>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={styles.loadingText}>Loading farmers...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centerContainer}>
        <AlertCircle size={48} color="#ef4444" />
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={fetchFarmers}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (farmers.length === 0) {
    return (
      <View style={styles.centerContainer}>
        <User size={48} color="#9ca3af" />
        <Text style={styles.emptyText}>No farmers found</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={farmers}
        keyExtractor={(item) => item.id}
        renderItem={renderFarmerItem}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    padding: 20,
  },
  listContent: {
    paddingVertical: 8,
  },
  farmerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#2563eb',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#ffffff',
  },
  farmerInfo: {
    flex: 1,
  },
  farmerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  farmerLocation: {
    fontSize: 14,
    color: '#6b7280',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6b7280',
  },
  errorText: {
    marginTop: 12,
    fontSize: 16,
    color: '#ef4444',
    textAlign: 'center',
  },
  emptyText: {
    marginTop: 12,
    fontSize: 16,
    color: '#9ca3af',
  },
  retryButton: {
    marginTop: 16,
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: '#2563eb',
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});

