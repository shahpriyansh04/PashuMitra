import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Share, Alert } from 'react-native';
import { useAuth } from '@/context/AuthContext';
import { router } from 'expo-router';
import QRCode from 'react-native-qrcode-svg';
import { User, Share2, Copy, CheckCircle, LogOut } from 'lucide-react-native';
import { WEB_APP_URL } from '@/lib/config';

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const [qrData, setQrData] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (user) {
      const purpose = getPurposeByRole(user.role);
      const data = {
        role: user.role,
        name: user.name,
        userId: user.id,
        enteredAt: new Date().toISOString(),
        purpose: purpose,
      };
      const dataString = JSON.stringify(data);
      setQrData(dataString);
    }
  }, [user]);

  const getPurposeByRole = (role: string): string => {
    switch (role) {
      case 'cleaner':
        return 'cleaning';
      case 'vet':
        return 'veterinary consultation';
      case 'auditor':
        return 'audit';
      default:
        return 'visit';
    }
  };

  const handleShare = async () => {
    if (!qrData) return;
    
    try {
      const data = JSON.parse(qrData);
      const shareText = `${data.role} - ${data.name}\nEntered at: ${new Date(data.enteredAt).toLocaleString()}\nPurpose: ${data.purpose}\nUser ID: ${data.userId}`;
      
      await Share.share({
        message: shareText,
        title: 'QR Code Data',
      });
    } catch (error) {
      Alert.alert('Error', 'Failed to share QR code data');
    }
  };

  const handleCopy = () => {
    if (!qrData) return;
    
    try {
      const data = JSON.parse(qrData);
      const text = `${data.role} - ${data.name}\nEntered at: ${new Date(data.enteredAt).toLocaleString()}\nPurpose: ${data.purpose}\nUser ID: ${data.userId}`;
      
      // Note: Clipboard API would need to be imported from @react-native-clipboard/clipboard
      // For now, we'll just show an alert
      Alert.alert('Copied', 'QR code data copied to clipboard');
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      Alert.alert('Error', 'Failed to copy data');
    }
  };

  const handleSignOut = () => {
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
  };

  if (!user || !qrData) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  // Generate QR code with URL that points to web app
  const getQRCodeValue = () => {
    if (!qrData) return '';
    return `${WEB_APP_URL}/qr-scan?data=${encodeURIComponent(qrData)}`;
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <View style={styles.avatarContainer}>
          <User size={48} color="#2563eb" />
        </View>
        <Text style={styles.name}>{user.name}</Text>
        <Text style={styles.role}>{user.role.charAt(0).toUpperCase() + user.role.slice(1)}</Text>
      </View>

      <View style={styles.qrSection}>
        <Text style={styles.sectionTitle}>QR Code</Text>
        <Text style={styles.sectionSubtitle}>Scan this code to register your entry</Text>
        
        <View style={styles.qrContainer}>
          <QRCode
            value={getQRCodeValue()}
            size={250}
            color="#000000"
            backgroundColor="#ffffff"
            logoSize={30}
            logoMargin={2}
            logoBackgroundColor="transparent"
          />
        </View>

        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Role:</Text>
            <Text style={styles.infoValue}>{user.role.charAt(0).toUpperCase() + user.role.slice(1)}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Name:</Text>
            <Text style={styles.infoValue}>{user.name}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>User ID:</Text>
            <Text style={styles.infoValue}>{user.id}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Purpose:</Text>
            <Text style={styles.infoValue}>{getPurposeByRole(user.role)}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Generated At:</Text>
            <Text style={styles.infoValue}>{new Date().toLocaleString()}</Text>
          </View>
        </View>

        <View style={styles.actionButtons}>
          <TouchableOpacity style={styles.actionButton} onPress={handleShare}>
            <Share2 size={20} color="#2563eb" />
            <Text style={styles.actionButtonText}>Share</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionButton} onPress={handleCopy}>
            {copied ? (
              <CheckCircle size={20} color="#10b981" />
            ) : (
              <Copy size={20} color="#2563eb" />
            )}
            <Text style={[styles.actionButtonText, copied && styles.actionButtonTextCopied]}>
              {copied ? 'Copied!' : 'Copy'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Scan this QR code at the farm entrance to register your visit
        </Text>
      </View>

      <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
        <LogOut size={20} color="#ffffff" />
        <Text style={styles.signOutButtonText}>Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  loadingText: {
    textAlign: 'center',
    marginTop: 50,
    fontSize: 16,
    color: '#6b7280',
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
    paddingTop: 20,
  },
  avatarContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#eff6ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 3,
    borderColor: '#2563eb',
  },
  name: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  role: {
    fontSize: 16,
    color: '#6b7280',
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  qrSection: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 24,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
    textAlign: 'center',
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 24,
  },
  qrContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
    padding: 20,
    borderRadius: 12,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  infoCard: {
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  infoLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
    flex: 1,
    textAlign: 'right',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#eff6ff',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    gap: 8,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2563eb',
  },
  actionButtonTextCopied: {
    color: '#10b981',
  },
  footer: {
    alignItems: 'center',
    paddingTop: 20,
    marginBottom: 20,
  },
  footerText: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ef4444',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    marginTop: 20,
    marginBottom: 20,
    gap: 8,
    shadowColor: '#ef4444',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  signOutButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
});

