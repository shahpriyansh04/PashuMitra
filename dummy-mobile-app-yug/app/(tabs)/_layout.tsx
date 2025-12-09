import React, { useState } from 'react';
import { Tabs } from 'expo-router';
import { View, TouchableOpacity, StyleSheet, Text, Alert, Modal, FlatList, Platform, Dimensions } from 'react-native';
import { useAuth } from '@/context/AuthContext';
import { useLanguage, Language } from '@/context/LanguageContext';
import { router } from 'expo-router';
import { Hop as Home, FileText, MessageCircle, Users, GraduationCap, Scan, FileCheck, Bell, Phone, LogOut, Plus, Globe, Stethoscope, User, AlertCircle } from 'lucide-react-native';
import { mockAlerts } from '@/data/mockData';

const { height: screenHeight } = Dimensions.get('window');
const headerHeight = screenHeight < 700 ? 90 : screenHeight < 800 ? 100 : 100;

function HeaderLeft() {
  const { logout } = useAuth();
  
  return (
    <View style={styles.headerLeft}>
      <TouchableOpacity
        style={styles.iconButton}
        onPress={() => {
          Alert.alert(
            'Sign Out',
            'Are you sure you want to sign out?',
            [
              {
                text: 'Cancel',
                style: 'cancel',
              },
              {
                text: 'Sign Out',
                style: 'destructive',
                onPress: () => {
                  logout();
                  router.replace('/login');
                },
              },
            ]
          );
        }}
      >
        <LogOut size={20} color="#ffffff" />
      </TouchableOpacity>
    </View>
  );
}

function HeaderRight() {
  const { user } = useAuth();
  const { currentLanguage, setLanguage } = useLanguage();
  const [showLanguageModal, setShowLanguageModal] = useState(false);
  // const unreadAlerts = mockAlerts.filter((a) => !a.isRead).length;

  // Only show header icons for farmers
  const isFarmer = user?.role === 'farmer';
  
  // For non-farmers, show minimal header
  if (!isFarmer) {
    return <View style={styles.headerRight} />;
  }

  const languages: Language[] = ['English', 'Hindi', 'Marathi', 'Punjabi', 'Malayalam', 'Bengali'];

  const handleLanguageSelect = (language: Language) => {
    setLanguage(language);
    setShowLanguageModal(false);
    Alert.alert('Language Changed', `Language changed to ${language}`);
  };

  const handleTherapyCall = async () => {
    try {
      const response = await fetch('https://375370ddd186.ngrok-free.app/start-therapy-call', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          phoneNumber: '+918850532989'
        }),
      });

      if (response.ok) {
        const result = await response.json();
        Alert.alert('Call Initiated', 'Call started successfully!');
      } else {
        Alert.alert('Error', 'Failed to start call. Please try again.');
      }
    } catch (error) {
      console.error('Error starting call:', error);
      Alert.alert('Error', 'Network error. Please check your connection and try again.');
    }
  };

  return (
    <View style={styles.headerRight}>
      <TouchableOpacity
        style={styles.iconButton}
        onPress={() => router.push('/assistant')}
      >
        <MessageCircle size={20} color="#ffffff" />
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.iconButton}
        onPress={() => setShowLanguageModal(true)}
      >
        <Globe size={20} color="#ffffff" />
      </TouchableOpacity>

      {/* Notifications - Commented out as requested
      <TouchableOpacity
        style={styles.iconButton}
        onPress={() => router.push('/notifications')}
      >
        <Bell size={20} color="#ffffff" />
        {unreadAlerts > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{unreadAlerts}</Text>
          </View>
        )}
      </TouchableOpacity>
      */}

      <TouchableOpacity
        style={styles.iconButton}
        onPress={handleTherapyCall}
      >
        <Phone size={20} color="#ffffff" />
      </TouchableOpacity>

      {/* Language Selection Modal */}
      <Modal
        visible={showLanguageModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowLanguageModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.languageModal}>
            <Text style={styles.modalTitle}>Select Language</Text>
            <FlatList
              data={languages}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.languageOption,
                    currentLanguage === item && styles.selectedLanguage
                  ]}
                  onPress={() => handleLanguageSelect(item)}
                >
                  <Text style={[
                    styles.languageText,
                    currentLanguage === item && styles.selectedLanguageText
                  ]}>
                    {item}
                  </Text>
                  {currentLanguage === item && (
                    <Text style={styles.checkmark}>✓</Text>
                  )}
                </TouchableOpacity>
              )}
            />
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => setShowLanguageModal(false)}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

export default function TabLayout() {
  const { user } = useAuth();
  const isFarmer = user?.role === 'farmer';
  const isNonFarmer = user && ['vet', 'auditor', 'cleaner'].includes(user.role);
  const isCleaner = user?.role === 'cleaner';

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#2563eb',
        tabBarInactiveTintColor: '#9ca3af',
        tabBarStyle: {
          height: 70,
          paddingBottom: 10,
          paddingTop: 10,
          backgroundColor: '#ffffff',
          borderTopWidth: 1,
          borderTopColor: '#e5e7eb',
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
        headerStyle: {
          backgroundColor: '#2563eb',
          elevation: 0,
          shadowOpacity: 0,
          height: headerHeight,
        },
        headerTintColor: '#ffffff',
        // Remove the title from header
        headerTitle: '',
        headerTitleStyle: {
          fontWeight: '700',
          fontSize: 0,
        },
        headerTitleAlign: 'center',
        // headerBackTitleVisible: false,
        headerLeft: () => <HeaderLeft />,
        headerRight: () => <HeaderRight />,
        headerLeftContainerStyle: {
          paddingLeft: Platform.OS === 'ios' ? 16 : 16,
        },
        headerRightContainerStyle: {
          paddingRight: Platform.OS === 'ios' ? 16 : 16,
        },
      }}
    >
      {/* Dashboard - visible for all */}
      <Tabs.Screen
        name="index"
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ size, color }) => <Home size={size} color={color} />,
          href: user ? undefined : null,
        }}
      />
      
      {/* Chats - visible only for non-farmers */}
      <Tabs.Screen
        name="chats"
        options={{
          title: 'Chats',
          tabBarIcon: ({ size, color }) => <MessageCircle size={size} color={color} />,
          href: isNonFarmer ? undefined : null,
        }}
      />

      {/* Profile - visible only for non-farmers */}
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ size, color }) => <User size={size} color={color} />,
          href: isNonFarmer ? undefined : null,
        }}
      />

      {/* Report - visible for vet and cleaner */}
      <Tabs.Screen
        name="report"
        options={{
          title: 'Report',
          tabBarIcon: ({ size, color }) => <FileText size={size} color={color} />,
          href: (user?.role === 'vet' || user?.role === 'cleaner') ? undefined : null,
        }}
      />

      {/* Farmer-only tabs - hidden for non-farmers */}
      <Tabs.Screen
        name="logs"
        options={{
          title: 'Add Logs',
          tabBarIcon: ({ size, color }) => <Plus size={size} color={color} />,
          href: isFarmer ? undefined : null,
        }}
      />
      <Tabs.Screen
        name="ar"
        options={{
          title: 'Diseases',
          tabBarIcon: ({ size, color }) => <Scan size={size} color={color} />,
          href: isFarmer ? undefined : null,
        }}
      />
      <Tabs.Screen
        name="education"
        options={{
          title: 'Education',
          tabBarIcon: ({ size, color }) => <GraduationCap size={size} color={color} />,
          href: isFarmer ? undefined : null,
        }}
      />
      <Tabs.Screen
        name="community"
        options={{
          title: 'Community',
          tabBarIcon: ({ size, color }) => <Users size={size} color={color} />,
          href: isFarmer ? undefined : null,
        }}
      />
      <Tabs.Screen
        name="schemes"
        options={{
          title: 'Schemes',
          tabBarIcon: ({ size, color }) => <FileCheck size={size} color={color} />,
          href: isFarmer ? undefined : null,
        }}
      />
      <Tabs.Screen
        name="vet"
        options={{
          title: 'Vet',
          tabBarIcon: ({ size, color }) => <Stethoscope size={size} color={color} />,
          href: isFarmer ? undefined : null,
        }}
      />
      
      {/* Hide assistant tab since it's moved to header */}
      <Tabs.Screen
        name="assistant"
        options={{
          href: null, // This hides it from the tab bar
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Platform.OS === 'ios' ? 4 : 8,
  },
  iconButton: {
    position: 'relative',
    padding: 4,
    borderRadius: 8,
  },
  badge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: '#ef4444',
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: '#000000',
  },
  badgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  languageModal: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 24,
    width: '85%',
    maxHeight: '70%',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 20,
    textAlign: 'center',
  },
  languageOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 10,
    marginBottom: 8,
    backgroundColor: '#f9fafb',
  },
  selectedLanguage: {
    backgroundColor: '#dbeafe',
    borderWidth: 2,
    borderColor: '#2563eb',
  },
  languageText: {
    fontSize: 16,
    color: '#374151',
    fontWeight: '500',
  },
  selectedLanguageText: {
    color: '#2563eb',
    fontWeight: '700',
  },
  checkmark: {
    color: '#2563eb',
    fontSize: 20,
    fontWeight: 'bold',
  },
  cancelButton: {
    marginTop: 16,
    paddingVertical: 14,
    backgroundColor: '#f3f4f6',
    borderRadius: 10,
  },
  cancelButtonText: {
    textAlign: 'center',
    fontSize: 16,
    color: '#6b7280',
    fontWeight: '600',
  },
});