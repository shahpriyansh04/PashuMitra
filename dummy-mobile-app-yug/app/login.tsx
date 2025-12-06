import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useAuth, UserRole } from '@/context/AuthContext';
import { Input } from '@/components/Input';
import { 
  Wheat, 
  Stethoscope, 
  ClipboardList, 
  Sparkles, 
  Phone, 
  Mail, 
  Lock, 
  User, 
  AlertTriangle, 
  LogIn, 
  RefreshCw,
  Shield,
  Check
} from 'lucide-react-native';

export default function LoginScreen() {
  const { login } = useAuth();
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const roles: { value: UserRole; label: string; Icon: any; color: string; gradient: string[] }[] = [
    { value: 'farmer', label: 'Farmer', Icon: Wheat, color: '#10b981', gradient: ['#10b981', '#059669'] },
    { value: 'vet', label: 'Veterinarian', Icon: Stethoscope, color: '#3b82f6', gradient: ['#3b82f6', '#2563eb'] },
    { value: 'auditor', label: 'Auditor', Icon: ClipboardList, color: '#8b5cf6', gradient: ['#8b5cf6', '#7c3aed'] },
    { value: 'cleaner', label: 'Cleaner', Icon: Sparkles, color: '#f59e0b', gradient: ['#f59e0b', '#d97706'] },
  ];

  const handleLogin = async () => {
    setError('');

    if (!selectedRole) {
      setError('Please select a role');
      return;
    }

    if (!identifier || !password) {
      setError('Please enter all fields');
      return;
    }

    setLoading(true);
    const success = await login(selectedRole, identifier, password);
    setLoading(false);

    if (success) {
      router.replace('/(tabs)');
    } else {
      setError('Invalid credentials. Please try again.');
    }
  };

  return (
    <LinearGradient
      colors={['#f0f9ff', '#e0f2fe', '#ffffff']}
      style={styles.gradientContainer}
    >
      <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView 
          contentContainerStyle={styles.scrollContent} 
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <View style={styles.logoContainer}>
              <Text style={styles.logoEmoji}>🐷</Text>
            </View>
            <Text style={styles.title}>Farm Biosecurity Manager</Text>
            <Text style={styles.subtitle}>Smart Livestock Health & Safety Platform</Text>
          </View>

          <View style={styles.form}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleContainer}>
                <User size={20} color="#0f172a" style={styles.sectionIcon} />
                <Text style={styles.sectionTitle}>Select Your Role</Text>
              </View>
              <Text style={styles.sectionSubtitle}>Choose how you'll access the platform</Text>
            </View>

            <View style={styles.roleContainer}>
              {roles.map((role) => {
                const isSelected = selectedRole === role.value;
                const IconComponent = role.Icon;
                return (
                  <TouchableOpacity
                    key={role.value}
                    activeOpacity={0.8}
                    onPress={() => {
                      setSelectedRole(role.value);
                      setError('');
                    }}
                    style={styles.roleButtonWrapper}
                  >
                    {isSelected ? (
                      <LinearGradient
                        colors={role.gradient}
                        style={styles.roleButton}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                      >
                        <IconComponent size={32} color="#ffffff" style={styles.roleIcon} />
                        <Text style={styles.roleButtonTextSelected}>{role.label}</Text>
                        <View style={styles.checkmark}>
                          <Check size={16} color="#ffffff" />
                        </View>
                      </LinearGradient>
                    ) : (
                      <View style={styles.roleButton}>
                        <IconComponent size={32} color={role.color} style={styles.roleIcon} />
                        <Text style={styles.roleButtonText}>{role.label}</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>

            {selectedRole && (
              <View style={styles.formFields}>
                <View style={styles.inputWrapper}>
                  <View style={styles.labelContainer}>
                    {selectedRole === 'farmer' ? (
                      <Phone size={18} color="#0f172a" style={styles.labelIcon} />
                    ) : (
                      <Mail size={18} color="#0f172a" style={styles.labelIcon} />
                    )}
                    <Text style={styles.inputLabel}>
                      {selectedRole === 'farmer' ? 'Phone Number' : 'Email Address'}
                    </Text>
                  </View>
                  <Input
                    value={identifier}
                    onChangeText={setIdentifier}
                    placeholder={selectedRole === 'farmer' ? 'Enter your phone number' : 'Enter your email'}
                    keyboardType={selectedRole === 'farmer' ? 'numeric' : 'email-address'}
                    autoCapitalize="none"
                    style={styles.input}
                  />
                </View>

                <View style={styles.inputWrapper}>
                  <View style={styles.labelContainer}>
                    <Lock size={18} color="#0f172a" style={styles.labelIcon} />
                    <Text style={styles.inputLabel}>Password</Text>
                  </View>
                  <Input
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Enter your password"
                    secureTextEntry
                    style={styles.input}
                  />
                </View>
              </View>
            )}

            {error ? (
              <View style={styles.errorContainer}>
                <AlertTriangle size={20} color="#dc2626" />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <TouchableOpacity
              onPress={handleLogin}
              disabled={!selectedRole || loading}
              activeOpacity={0.8}
              style={[
                styles.loginButton,
                (!selectedRole || loading) && styles.loginButtonDisabled,
              ]}
            >
              <LinearGradient
                colors={selectedRole ? ['#2563eb', '#1d4ed8'] : ['#9ca3af', '#6b7280']}
                style={styles.loginButtonGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                {loading ? (
                  <View style={styles.loginButtonContent}>
                    <RefreshCw size={20} color="#ffffff" style={[styles.buttonIcon, styles.spinningIcon]} />
                    <Text style={styles.loginButtonText}>Logging in...</Text>
                  </View>
                ) : (
                  <View style={styles.loginButtonContent}>
                    <LogIn size={20} color="#ffffff" style={styles.buttonIcon} />
                    <Text style={styles.loginButtonText}>Login to Continue</Text>
                  </View>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>

          <View style={styles.footer}>
            <View style={styles.footerContent}>
              <Shield size={16} color="#94a3b8" />
              <Text style={styles.footerText}>Secure & Protected</Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradientContainer: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: 20,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
    paddingTop: 20,
  },
  logoContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  logoEmoji: {
    fontSize: 50,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: '#0f172a',
    textAlign: 'center',
    marginBottom: 8,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 16,
    color: '#64748b',
    textAlign: 'center',
    fontWeight: '500',
  },
  form: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 8,
    marginBottom: 20,
  },
  sectionHeader: {
    marginBottom: 20,
  },
  sectionTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  sectionIcon: {
    marginRight: 8,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0f172a',
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#64748b',
    fontWeight: '400',
  },
  roleContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  roleButtonWrapper: {
    flex: 1,
    minWidth: '47%',
  },
  roleButton: {
    paddingVertical: 20,
    paddingHorizontal: 16,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 110,
    borderWidth: 2,
    borderColor: '#e2e8f0',
    backgroundColor: '#f8fafc',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  roleIcon: {
    marginBottom: 8,
  },
  roleButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#475569',
    textAlign: 'center',
  },
  roleButtonTextSelected: {
    fontSize: 15,
    fontWeight: '700',
    color: '#ffffff',
    textAlign: 'center',
  },
  checkmark: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  formFields: {
    marginTop: 8,
  },
  inputWrapper: {
    marginBottom: 20,
  },
  labelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  labelIcon: {
    marginRight: 6,
  },
  inputLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0f172a',
  },
  input: {
    marginBottom: 0,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fef2f2',
    padding: 14,
    borderRadius: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  errorText: {
    color: '#dc2626',
    fontSize: 14,
    fontWeight: '500',
    flex: 1,
    marginLeft: 10,
  },
  loginButton: {
    borderRadius: 16,
    overflow: 'hidden',
    marginTop: 8,
    shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  loginButtonDisabled: {
    shadowOpacity: 0,
    elevation: 0,
  },
  loginButtonGradient: {
    paddingVertical: 18,
    paddingHorizontal: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonIcon: {
    marginRight: 8,
  },
  spinningIcon: {
    // Animation will be handled by the icon itself if supported
  },
  loginButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  footerContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  footerText: {
    fontSize: 13,
    color: '#94a3b8',
    fontWeight: '500',
    marginLeft: 6,
  },
});
