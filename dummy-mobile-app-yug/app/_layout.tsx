import { useEffect, useRef, useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions, Platform } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { LanguageProvider } from '@/context/LanguageContext';
import { API_ENDPOINTS } from '@/lib/config';
import { X, Mic, MessageSquare, Zap } from 'lucide-react-native';
import Animated, { FadeInDown, FadeOutDown, SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { PorcupineManager } from '@picovoice/porcupine-react-native';
import { Asset } from 'expo-asset';
import * as Haptics from 'expo-haptics';
import 'react-native-url-polyfill/auto';
import './globals.css';

// Ensure this path is correct
// require('../assets/model/pashumitra.ppn'); 

const PICOVOICE_ACCESS_KEY = 'gpI5SLIwDFjr3QgMahhnaJgdvBYzgsiUkSimJxJWji9OLIQ9cJzeXQ=='; 
const SCREEN_WIDTH = Dimensions.get('window').width;

// Real-time alerts component (runs globally)
function RealTimeAlertsHandler() {
  const { user } = useAuth();
  const [showRealTimeAlertModal, setShowRealTimeAlertModal] = useState(false);
  const [realTimeAlert, setRealTimeAlert] = useState<any | null>(null);
  const lastRealTimeFetchRef = useRef<number>(0);
  const cooldownUntilRef = useRef<number>(0); // 5-min cooldown after a hit

  // Real-time alerts polling (background)
  const fetchRealTimeAlerts = useCallback(async () => {
    if (!user?.token) return;
    
    const now = Date.now();
    // If we are in cooldown after a hit, skip until cooldown ends
    if (now < cooldownUntilRef.current) {
      return;
    }
    // Prevent refetch within 5 seconds cadence
    if (now - lastRealTimeFetchRef.current < 5 * 1000) {
      return;
    }
    lastRealTimeFetchRef.current = now;

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${user.token}`,
      };

      const response = await fetch(API_ENDPOINTS.sosDiseaseAlerts.getAlertsRealTime, {
        method: 'GET',
        headers,
      });

      const data = await response.json();

      if (data.success && Array.isArray(data.data) && data.data.length > 0) {
        setRealTimeAlert(data.data[0]);
        setShowRealTimeAlertModal(true);
        // Start 5-minute cooldown before polling resumes
        cooldownUntilRef.current = Date.now() + 5 * 60 * 1000;
      }
      // If blank, ignore silently
    } catch (error) {
      console.error('Error fetching real-time alerts:', error);
    }
  }, [user?.token]);

  // Background polling for real-time alerts every 5 seconds
  useEffect(() => {
    if (!user?.token) return;
    
    fetchRealTimeAlerts();
    const intervalId = setInterval(() => {
      fetchRealTimeAlerts();
    }, 5 * 1000);
    return () => clearInterval(intervalId);
  }, [fetchRealTimeAlerts, user?.token]);

  const COLORS = {
    danger: '#EF4444',
    textMain: '#0F172A',
    textSub: '#64748B',
    surface: '#FFFFFF',
    border: '#E2E8F0',
    background: '#F8FAFC',
  };

  return (
    <>
      {showRealTimeAlertModal && realTimeAlert && (
        <View style={realTimeAlertStyles.modalOverlay}>
          <Animated.View entering={SlideInDown.springify()} style={realTimeAlertStyles.modalContainer}>
            <View style={realTimeAlertStyles.modalHeader}>
              <Text style={realTimeAlertStyles.modalTitle}>Disease Alert Nearby</Text>
              <TouchableOpacity 
                onPress={() => {
                  setShowRealTimeAlertModal(false);
                  setRealTimeAlert(null);
                }}
                style={realTimeAlertStyles.modalCloseButton}
              >
                <X size={24} color={COLORS.textMain} />
              </TouchableOpacity>
            </View>

            <View style={{ paddingHorizontal: 24, paddingBottom: 24, gap: 12 }}>
              <View style={[realTimeAlertStyles.severityBadge, { backgroundColor: '#FEF2F2', alignSelf: 'flex-start' }]}>
                <View style={[realTimeAlertStyles.severityDot, { backgroundColor: COLORS.danger }]} />
                <Text style={[realTimeAlertStyles.severityText, { color: COLORS.danger }]}>
                  {realTimeAlert.severity?.toUpperCase?.() || 'ALERT'}
                </Text>
              </View>

              <Text style={realTimeAlertStyles.alertDisease}>
                {realTimeAlert.problem_reported || 'Disease Alert'}
              </Text>

              <View style={realTimeAlertStyles.alertDetails}>
                <View style={realTimeAlertStyles.alertDetailRow}>
                  <Text style={realTimeAlertStyles.alertDetailLabel}>Farm Type:</Text>
                  <Text style={realTimeAlertStyles.alertDetailValue}>{realTimeAlert.farm_type || '-'}</Text>
                </View>
                <View style={realTimeAlertStyles.alertDetailRow}>
                  <Text style={realTimeAlertStyles.alertDetailLabel}>Pincode:</Text>
                  <Text style={realTimeAlertStyles.alertDetailValue}>{realTimeAlert.pincode || '-'}</Text>
                </View>
                <View style={realTimeAlertStyles.alertDetailRow}>
                  <Text style={realTimeAlertStyles.alertDetailLabel}>Reported:</Text>
                  <Text style={realTimeAlertStyles.alertDetailValue}>
                    {realTimeAlert.reported_date
                      ? new Date(realTimeAlert.reported_date).toLocaleString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : '-'}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={[realTimeAlertStyles.modalPrimaryButton, { backgroundColor: COLORS.danger }]}
                onPress={() => {
                  setShowRealTimeAlertModal(false);
                  setRealTimeAlert(null);
                }}
                activeOpacity={0.9}
              >
                <Text style={realTimeAlertStyles.modalPrimaryButtonText}>Stay Alert</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </View>
      )}
    </>
  );
}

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
        {/* Real-time alerts handler (runs globally) */}
        <RealTimeAlertsHandler />
        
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

// Real-time alert modal styles
const realTimeAlertStyles = StyleSheet.create({
  modalOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10000,
  },
  modalContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    width: '90%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
  },
  modalCloseButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: '#F8FAFC',
  },
  severityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    gap: 6,
  },
  severityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  severityText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  alertDisease: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 8,
  },
  alertDetails: {
    gap: 8,
    marginTop: 12,
  },
  alertDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  alertDetailLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  alertDetailValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  modalPrimaryButton: {
    marginTop: 16,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalPrimaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});