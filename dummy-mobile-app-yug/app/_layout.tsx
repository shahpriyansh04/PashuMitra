import { useEffect, useRef } from 'react';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';
import { AuthProvider } from '@/context/AuthContext';
import { LanguageProvider } from '@/context/LanguageContext';
import 'react-native-url-polyfill/auto';
import './globals.css';
// --- 1. Picovoice Imports ---
import { PorcupineManager } from '@picovoice/porcupine-react-native';
import { Asset } from 'expo-asset';
import * as Haptics from 'expo-haptics';
import '../assets/model/pashumitra.ppn'
import { Platform } from 'react-native';
// REPLACE THIS WITH YOUR ACTUAL ACCESS KEY
const PICOVOICE_ACCESS_KEY = 'gpI5SLIwDFjr3QgMahhnaJgdvBYzgsiUkSimJxJWji9OLIQ9cJzeXQ=='; 

export default function RootLayout() {
  useFrameworkReady();
  
  const router = useRouter();
  const porcupineManager = useRef<PorcupineManager | null>(null);

  useEffect(() => {
    const initPorcupine = async () => {
      try {
        const modelAsset = Asset.fromModule(require('../assets/model/pashumitra.ppn'));
        await modelAsset.downloadAsync();

        if (!modelAsset.localUri) {
          console.error("Could not find localUri for the model file.");
          return;
        }
        console.log("INSIDE USE EFFECT")
        let modelPath = modelAsset.localUri;
        if (Platform.OS === 'android' && modelPath.startsWith('file://')) {
            modelPath = modelPath.replace('file://', '');
        }
        porcupineManager.current = await PorcupineManager.fromKeywordPaths(
          PICOVOICE_ACCESS_KEY,
          [modelPath],
          (keywordIndex) => {
            if (keywordIndex === 0) {
              console.log("Wake Word Detected!");
              
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              

              router.push({
                pathname: '/(tabs)/ar', 
                params: { autoTrigger: 'true', timestamp: Date.now() } 
              });
            }
          }
        );

        await porcupineManager.current.start();
        console.log("Global Wake Word Listener Started...");

      } catch (e) {
        console.error("Porcupine Initialization Error:", e);
      }
    };

    initPorcupine();
    console.log("OUTSIDE USE EFFECT")
    return () => {
      if (porcupineManager.current) {
        porcupineManager.current.stop();
        porcupineManager.current.delete();
      }
    };
  }, []);

  return (
    <AuthProvider>
      <LanguageProvider>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="login" />
          <Stack.Screen name="register" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="+not-found" />
        </Stack>
        <StatusBar style="auto" />
      </LanguageProvider>
    </AuthProvider>
  );
}