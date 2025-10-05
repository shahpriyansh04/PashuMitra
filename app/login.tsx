import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, Image } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';

export default function LoginScreen() {
  const { login } = useAuth();
  const [aadharOrPhone, setAadharOrPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    setError('');

    // if (!aadharOrPhone || !password) {
    //   setError('Please enter both fields');
    //   return;
    // }

    setLoading(true);
    const success = await login(aadharOrPhone, password);
    setLoading(false);

    if (success) {
      router.replace('/(tabs)');
    } else {
      setError('Invalid credentials. Please try again.');
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Image
            source={{ uri: 'https://images.pexels.com/photos/1459505/pexels-photo-1459505.jpeg?w=400' }}
            style={styles.logo}
          />
          <Text style={styles.title}>Farm Biosecurity Manager</Text>
          <Text style={styles.subtitle}>Smart Livestock Health & Safety</Text>
        </View>

        <View style={styles.form}>
          <Input
            label="Aadhar Number / Phone Number"
            value={aadharOrPhone}
            onChangeText={setAadharOrPhone}
            placeholder="Enter Aadhar or Phone"
            keyboardType="numeric"
          />

          <Input
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder="Enter your password"
            secureTextEntry
          />

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <Button title="Login" onPress={handleLogin} loading={loading} size="large" style={styles.loginButton} />

          <Button
            title="New User? Register Here"
            onPress={() => router.push('/register')}
            variant="outline"
            size="medium"
            style={styles.registerButton}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logo: {
    width: 100,
    height: 100,
    borderRadius: 20,
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
  },
  form: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 14,
    marginBottom: 12,
    textAlign: 'center',
  },
  loginButton: {
    marginTop: 8,
  },
  registerButton: {
    marginTop: 16,
  },
  note: {
    marginTop: 24,
    textAlign: 'center',
    fontSize: 12,
    color: '#9ca3af',
    fontStyle: 'italic',
  },
});
