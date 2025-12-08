import { useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions, Platform } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';
import { AuthProvider } from '@/context/AuthContext';
import { LanguageProvider } from '@/context/LanguageContext';
import 'react-native-url-polyfill/auto';
import './globals.css';

// --- Imports ---
import { PorcupineManager } from '@picovoice/porcupine-react-native';
import { Asset } from 'expo-asset';
import * as Haptics from 'expo-haptics';

const PICOVOICE_ACCESS_KEY = 'gpI5SLIwDFjr3QgMahhnaJgdvBYzgsiUkSimJxJWji9OLIQ9cJzeXQ=='; 

export default function RootLayout() {
  useFrameworkReady();
  const router = useRouter();
  
  const porcupineManager = useRef<PorcupineManager | null>(null);

  useEffect(() => {
    const initPorcupine = async () => {
      try {
        // 1. Select the correct model file based on the OS
        const modelRef = Platform.select({
          ios: require('../assets/model/pashumitra_ios.ppn'),
          android: require('../assets/model/pashumitra.ppn'),
          default: require('../assets/model/pashumitra.ppn'), 
        });

        const modelAsset = Asset.fromModule(modelRef);
        await modelAsset.downloadAsync();

        if (!modelAsset.localUri) {
          console.error("Could not find localUri for the model file.");
          return;
        }

        let modelPath = modelAsset.localUri;

        if (Platform.OS === 'android' && modelPath.startsWith('file://')) {
            modelPath = modelPath.replace('file://', '');
        }

        // 3. Initialize Manager
        porcupineManager.current = await PorcupineManager.fromKeywordPaths(
          PICOVOICE_ACCESS_KEY,
          [modelPath],
          (keywordIndex) => {
            if (keywordIndex === 0) {
              console.log(`Wake Word Detected (${Platform.OS})`);
              
              // Haptic feedback
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              
              // Navigate to chat tab/screen
              router.push('/assistant');
            }
          }
        );

        await porcupineManager.current.start();
        console.log(`Global Wake Word Listener Started on ${Platform.OS}...`);

      } catch (e) {
        console.error("Porcupine Initialization Error:", e);
      }
    };

    initPorcupine();

    return () => {
      if (porcupineManager.current) {
        try {
          porcupineManager.current.stop();
          porcupineManager.current.delete();
        } catch (err) {
          console.log("Cleanup error:", err);
        }
      }
    };
  }, [router]);

  return (
    <AuthProvider>
      <LanguageProvider>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="login" />
          <Stack.Screen name="register" />
          <Stack.Screen name="qr-scanner" />
          <Stack.Screen name="chat" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="+not-found" />
        </Stack>

        <StatusBar style="auto" />
      </LanguageProvider>
    </AuthProvider>
  );
}