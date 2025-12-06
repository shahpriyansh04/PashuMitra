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
import { Mic, X, MessageSquare, Zap } from 'lucide-react-native';
import Animated, { FadeInDown, FadeOutDown, SlideInDown, SlideOutDown } from 'react-native-reanimated';

// Ensure this path is correct
// require('../assets/model/pashumitra.ppn'); 

const PICOVOICE_ACCESS_KEY = 'gpI5SLIwDFjr3QgMahhnaJgdvBYzgsiUkSimJxJWji9OLIQ9cJzeXQ=='; 
const SCREEN_WIDTH = Dimensions.get('window').width;

export default function RootLayout() {
  useFrameworkReady();
  
  // State for the Global Assistant
  const [isAssistantActive, setIsAssistantActive] = useState(false);
  const porcupineManager = useRef<PorcupineManager | null>(null);

  useEffect(() => {
    const initPorcupine = async () => {
      try {
        // 1. Select the correct model file based on the OS
        // require() must be static, so we use Platform.select inside the variable assignment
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
              
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              
              setIsAssistantActive(true);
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
  }, []);

  return (
    <AuthProvider>
      <LanguageProvider>
        {/* The Main App Stack */}
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="login" />
          <Stack.Screen name="register" />
          <Stack.Screen name="qr-scanner" />
          <Stack.Screen name="chat" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="+not-found" />
        </Stack>

        {/* --- GLOBAL ASSISTANT OVERLAY --- */}
        {isAssistantActive && (
          <View style={styles.overlayContainer} pointerEvents="box-none">
            
            {/* Dark Backdrop (Optional - Tap to dismiss) */}
            <TouchableOpacity 
              style={styles.backdrop} 
              activeOpacity={1} 
              onPress={() => setIsAssistantActive(false)}
            />

            {/* The Floating Assistant Card */}
            <Animated.View 
              entering={SlideInDown.springify().damping(15)} 
              exiting={SlideOutDown}
              style={styles.assistantCard}
            >
              {/* Header */}
              <View style={styles.cardHeader}>
                <View style={styles.assistantIcon}>
                   <Zap size={20} color="#FFF" fill="#FFF" />
                </View>
                <View>
                  <Text style={styles.cardTitle}>PashuMitra</Text>
                  <Text style={styles.cardSubtitle}>Listening...</Text>
                </View>
                <TouchableOpacity 
                  onPress={() => setIsAssistantActive(false)}
                  style={styles.closeBtn}
                >
                  <X size={20} color="#64748B" />
                </TouchableOpacity>
              </View>

              {/* Content / Waveform Placeholder */}
              <View style={styles.waveformContainer}>
                 <View style={[styles.bar, { height: 16 }]} />
                 <View style={[styles.bar, { height: 32 }]} />
                 <View style={[styles.bar, { height: 24 }]} />
                 <View style={[styles.bar, { height: 40 }]} />
                 <View style={[styles.bar, { height: 20 }]} />
              </View>

              {/* Action Buttons */}
              <View style={styles.actionRow}>
                 <TouchableOpacity style={styles.actionBtn}>
                    <MessageSquare size={18} color="#2563EB" />
                    <Text style={styles.actionText}>Chat</Text>
                 </TouchableOpacity>
                 <TouchableOpacity style={[styles.actionBtn, styles.primaryBtn]}>
                    <Mic size={18} color="#FFF" />
                    <Text style={[styles.actionText, { color: '#FFF' }]}>Speak</Text>
                 </TouchableOpacity>
              </View>

            </Animated.View>
          </View>
        )}

        <StatusBar style="auto" />
      </LanguageProvider>
    </AuthProvider>
  );
}

// --- STYLES ---
const styles = StyleSheet.create({
  overlayContainer: {
    ...StyleSheet.absoluteFillObject, // Covers entire screen
    zIndex: 9999, // Ensures it sits on top of Tabs
    justifyContent: 'flex-end', // Aligns card to bottom
    elevation: 10,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.2)', // Slight dim effect
  },
  assistantCard: {
    backgroundColor: '#FFF',
    margin: 16,
    marginBottom: 90, // <--- Pushes it up ABOVE the Tab Bar (approx 80-90px)
    borderRadius: 24,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  assistantIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#2563EB', // Primary Blue
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  cardSubtitle: {
    fontSize: 12,
    color: '#2563EB',
    fontWeight: '600',
  },
  closeBtn: {
    marginLeft: 'auto',
    padding: 4,
  },
  waveformContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    height: 60,
    gap: 6,
    marginBottom: 16,
  },
  bar: {
    width: 6,
    backgroundColor: '#E2E8F0',
    borderRadius: 3,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    gap: 8,
  },
  primaryBtn: {
    backgroundColor: '#2563EB',
  },
  actionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
  },
});