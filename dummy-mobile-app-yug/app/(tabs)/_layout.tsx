import React, { useState } from 'react';
import { Tabs } from 'expo-router';
import { View, TouchableOpacity, StyleSheet, Text, Alert, Modal, FlatList, Platform } from 'react-native';
import { useAuth } from '@/context/AuthContext';
import { useLanguage, Language } from '@/context/LanguageContext';
import { router } from 'expo-router';
import { Hop as Home, FileText, MessageCircle, Users, GraduationCap, Scan, FileCheck, Bell, Phone, LogOut, Plus, Globe, Stethoscope, User } from 'lucide-react-native';
import { mockAlerts } from '@/data/mockData';

function HeaderRight() {
  const { logout, user } = useAuth();
  const { currentLanguage, setLanguage } = useLanguage();
  const [showLanguageModal, setShowLanguageModal] = useState(false);
  const unreadAlerts = mockAlerts.filter((a) => !a.isRead).length;

  // Only show header icons for farmers
  const isFarmer = user?.role === 'farmer';
  
  // For non-farmers, show only logout button
  if (!isFarmer) {
    return (
      <View style={styles.headerRight}>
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
          <LogOut size={Platform.OS === 'ios' ? 22 : 24} color="#ffffff" />
        </TouchableOpacity>
      </View>
    );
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
        <MessageCircle size={Platform.OS === 'ios' ? 22 : 24} color="#ffffff" />
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.iconButton}
        onPress={() => setShowLanguageModal(true)}
      >
        <Globe size={Platform.OS === 'ios' ? 22 : 24} color="#ffffff" />
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.iconButton}
        onPress={() => router.push('/notifications')}
      >
        <Bell size={Platform.OS === 'ios' ? 22 : 24} color="#ffffff" />
        {unreadAlerts > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{unreadAlerts}</Text>
          </View>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.iconButton}
        onPress={handleTherapyCall}
      >
        <Phone size={Platform.OS === 'ios' ? 22 : 24} color="#ffffff" />
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.iconButton}
        onPress={() => {
          logout();
          router.replace('/login');
        }}
      >
        <LogOut size={Platform.OS === 'ios' ? 22 : 24} color="#ffffff" />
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
        },
        headerTintColor: '#ffffff',
        headerTitleStyle: {
          fontWeight: '700',
          fontSize: Platform.OS === 'ios' ? 17 : 18,
        },
        headerTitleAlign: 'center',
        headerTitleContainerStyle: {
          paddingHorizontal: Platform.OS === 'ios' ? (isFarmer ? 60 : 0) : 0,
        },
        headerBackTitleVisible: false,
        headerRight: () => <HeaderRight />,
        headerRightContainerStyle: {
          paddingRight: Platform.OS === 'ios' ? 8 : 16,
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
          title: 'AR',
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
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: Platform.OS === 'ios' ? 4 : 16,
    gap: Platform.OS === 'ios' ? 8 : 16,
  },
  iconButton: {
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#ef4444',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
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
    borderRadius: 12,
    padding: 20,
    width: '80%',
    maxHeight: '70%',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 16,
    textAlign: 'center',
  },
  languageOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginBottom: 8,
  },
  selectedLanguage: {
    backgroundColor: '#dbeafe',
  },
  languageText: {
    fontSize: 16,
    color: '#374151',
  },
  selectedLanguageText: {
    color: '#2563eb',
    fontWeight: '600',
  },
  checkmark: {
    color: '#2563eb',
    fontSize: 18,
    fontWeight: 'bold',
  },
  cancelButton: {
    marginTop: 16,
    paddingVertical: 12,
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
  },
  cancelButtonText: {
    textAlign: 'center',
    fontSize: 16,
    color: '#6b7280',
    fontWeight: '600',
  },
});
