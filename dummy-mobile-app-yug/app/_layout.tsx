import { useEffect, useRef, useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions, Platform } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Audio } from 'expo-av';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { LanguageProvider } from '@/context/LanguageContext';
import { API_ENDPOINTS } from '@/lib/config';
import { Hop as Home, FileText, MessageCircle, Users, GraduationCap, Scan, FileCheck, Bell, Phone, LogOut, Plus, Globe, Stethoscope, User, AlertCircle, X, Mic, MessageSquare, Zap } from 'lucide-react-native';
import Animated, { FadeInDown, FadeOutDown, SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { PorcupineManager } from '@picovoice/porcupine-react-native';
import { Asset } from 'expo-asset';
import * as Haptics from 'expo-haptics';
import 'react-native-url-polyfill/auto';
import './globals.css';

// Ensure this path is correct
// require('../assets/model/pashumitra.ppn'); 

const PICOVOICE_ACCESS_KEY = 'gpI5SLIwDFjr3QgMahhnaJgdvBYzgsiUkSimJxJWji9OLIQ9cJzeXQ=='; 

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

      if (!response.ok) {
        // Only log if it's a server error (5xx), not client errors (4xx)
        if (response.status >= 500) {
          console.error(`SOS alerts API server error: ${response.status}`);
        }
        return;
      }

      let data;
      try {
        data = await response.json();
      } catch (jsonError) {
        // If response is not valid JSON, log and return
        console.error('Invalid JSON response from SOS alerts API:', jsonError);
        return;
      }

      if (data.success && Array.isArray(data.data) && data.data.length > 0) {
        setRealTimeAlert(data.data[0]);
        setShowRealTimeAlertModal(true);
        // Start 5-minute cooldown before polling resumes
        cooldownUntilRef.current = Date.now() + 5 * 60 * 1000;
      }
      // If blank, ignore silently
    } catch (error) {
      // Only log if it's not a network error (network errors are expected if server is temporarily down)
      if (error instanceof TypeError && error.message === 'Network request failed') {
        // Silently ignore network errors - server might be temporarily unreachable
        return;
      }
      // Log other errors (JSON parsing errors, etc.)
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

// Real-time CCTV alerts component (runs globally)
function RealTimeCctvAlertsHandler() {
  const { user } = useAuth();
  const [showCctvAlertModal, setShowCctvAlertModal] = useState(false);
  const [cctvAlert, setCctvAlert] = useState<any | null>(null);
  const lastFetchRef = useRef<number>(0);
  const cooldownUntilRef = useRef<number>(0);
  const soundRef = useRef<Audio.Sound | null>(null);

  const playAlertSound = useCallback(async () => {
    try {
      const { sound } = await Audio.Sound.createAsync(require('../assets/sos-alert.mp3'), { shouldPlay: true });
      soundRef.current = sound;
      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          sound.unloadAsync().catch(() => {});
          soundRef.current = null;
        }
      });
    } catch (error) {
      console.error('Error playing CCTV alert sound:', error);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (soundRef.current) {
        soundRef.current.unloadAsync().catch(() => {});
        soundRef.current = null;
      }
    };
  }, []);

  // Background polling for CCTV alerts
  const fetchCctvAlerts = useCallback(async () => {
    if (!user?.token) return;

    const now = Date.now();
    if (now < cooldownUntilRef.current) return;
    if (now - lastFetchRef.current < 5 * 1000) return;
    lastFetchRef.current = now;

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${user.token}`,
      };

      const response = await fetch(API_ENDPOINTS.cctvAlerts.getRealTime, {
        method: 'GET',
        headers,
      });

      if (!response.ok) {
        if (response.status >= 500) {
          console.error(`CCTV alerts API server error: ${response.status}`);
        }
        return;
      }

      let data;
      try {
        data = await response.json();
      } catch (jsonError) {
        console.error('Invalid JSON response from CCTV alerts API:', jsonError);
        return;
      }

      if (data.success && Array.isArray(data.data) && data.data.length > 0) {
        setCctvAlert(data.data[0]);
        setShowCctvAlertModal(true);
        cooldownUntilRef.current = Date.now() + 5 * 60 * 1000; // 5-minute cooldown
        playAlertSound();
      }
    } catch (error) {
      if (error instanceof TypeError && error.message === 'Network request failed') {
        return;
      }
      console.error('Error fetching CCTV alerts:', error);
    }
  }, [user?.token]);

  useEffect(() => {
    if (!user?.token) return;
    fetchCctvAlerts();
    const intervalId = setInterval(() => {
      fetchCctvAlerts();
    }, 5 * 1000);
    return () => clearInterval(intervalId);
  }, [fetchCctvAlerts, user?.token]);

  const COLORS = {
    info: '#2563EB',
    textMain: '#0F172A',
    textSub: '#64748B',
  };

  return (
    <>
      {showCctvAlertModal && cctvAlert && (
        <View style={realTimeAlertStyles.modalOverlay}>
          <Animated.View entering={SlideInDown.springify()} style={realTimeAlertStyles.modalContainer}>
            <View style={realTimeAlertStyles.modalHeader}>
              <Text style={realTimeAlertStyles.modalTitle}>New CCTV Alert</Text>
              <TouchableOpacity 
                onPress={() => {
                  setShowCctvAlertModal(false);
                  setCctvAlert(null);
                }}
                style={realTimeAlertStyles.modalCloseButton}
              >
                <X size={24} color={COLORS.textMain} />
              </TouchableOpacity>
            </View>

            <View style={{ paddingHorizontal: 24, paddingBottom: 24, gap: 12 }}>
              <View style={[realTimeAlertStyles.severityBadge, { backgroundColor: '#EFF6FF', alignSelf: 'flex-start' }]}>
                <View style={[realTimeAlertStyles.severityDot, { backgroundColor: COLORS.info }]} />
                <Text style={[realTimeAlertStyles.severityText, { color: COLORS.info }]}>
                  {(cctvAlert.alertType || 'CCTV ALERT').toString().toUpperCase()}
                </Text>
              </View>

              <Text style={realTimeAlertStyles.alertDisease}>
                {cctvAlert.alertDesc || 'CCTV alert detected'}
              </Text>

              <View style={realTimeAlertStyles.alertDetails}>
                {cctvAlert.createdAt && (
                  <View style={realTimeAlertStyles.alertDetailRow}>
                    <Text style={realTimeAlertStyles.alertDetailLabel}>Detected:</Text>
                    <Text style={realTimeAlertStyles.alertDetailValue}>
                      {new Date(cctvAlert.createdAt).toLocaleString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </Text>
                  </View>
                )}
              </View>

              <TouchableOpacity
                style={[realTimeAlertStyles.modalPrimaryButton, { backgroundColor: COLORS.info }]}
                onPress={() => {
                  setShowCctvAlertModal(false);
                  setCctvAlert(null);
                }}
                activeOpacity={0.9}
              >
                <Text style={realTimeAlertStyles.modalPrimaryButtonText}>Acknowledge</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </View>
      )}
    </>
  );
}

// Real-time disease concern component (runs globally)
function RealTimeDiseaseConcernHandler() {
  const { user } = useAuth();
  const [showDiseaseConcernModal, setShowDiseaseConcernModal] = useState(false);
  const [diseaseConcern, setDiseaseConcern] = useState<any | null>(null);
  const lastDiseaseConcernFetchRef = useRef<number>(0);
  const cooldownUntilRef = useRef<number>(0); // 5-min cooldown after a hit

  // Real-time disease concern polling (background)
  const fetchDiseaseConcernRealTime = useCallback(async () => {
    if (!user?.token) return;
    // Only show alerts to farmers
    if (user?.role !== 'farmer') return;
    
    const now = Date.now();
    // If we are in cooldown after a hit, skip until cooldown ends
    if (now < cooldownUntilRef.current) {
      return;
    }
    // Prevent refetch within 5 seconds cadence
    if (now - lastDiseaseConcernFetchRef.current < 5 * 1000) {
      return;
    }
    lastDiseaseConcernFetchRef.current = now;

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${user.token}`,
      };

      const response = await fetch(API_ENDPOINTS.diseaseConcern.getDiseaseConcernRealTime, {
        method: 'GET',
        headers,
      });

      if (!response.ok) {
        // Only log if it's a server error (5xx), not client errors (4xx)
        if (response.status >= 500) {
          console.error(`Disease concern API server error: ${response.status}`);
        }
        return;
      }

      let data;
      try {
        data = await response.json();
      } catch (jsonError) {
        // If response is not valid JSON, log and return
        console.error('Invalid JSON response from disease concern API:', jsonError);
        return;
      }

      if (data.success && Array.isArray(data.data) && data.data.length > 0) {
        setDiseaseConcern(data.data[0]);
        setShowDiseaseConcernModal(true);
        // Start 5-minute cooldown before polling resumes
        cooldownUntilRef.current = Date.now() + 5 * 60 * 1000;
      }
      // If blank, ignore silently
    } catch (error) {
      // Only log if it's not a network error (network errors are expected if server is temporarily down)
      if (error instanceof TypeError && error.message === 'Network request failed') {
        // Silently ignore network errors - server might be temporarily unreachable
        return;
      }
      // Log other errors (JSON parsing errors, etc.)
      console.error('Error fetching real-time disease concerns:', error);
    }
  }, [user?.token, user?.role]);

  // Background polling for real-time disease concerns every 5 seconds
  useEffect(() => {
    if (!user?.token) return;
    // Only poll for farmers
    if (user?.role !== 'farmer') return;
    
    fetchDiseaseConcernRealTime();
    const intervalId = setInterval(() => {
      fetchDiseaseConcernRealTime();
    }, 5 * 1000);
    return () => clearInterval(intervalId);
  }, [fetchDiseaseConcernRealTime, user?.token, user?.role]);

  const COLORS = {
    danger: '#EF4444',
    warning: '#F59E0B',
    textMain: '#0F172A',
    textSub: '#64748B',
    surface: '#FFFFFF',
    border: '#E2E8F0',
    background: '#F8FAFC',
  };

  const getSeverityColor = (severity: string) => {
    switch (severity?.toLowerCase()) {
      case 'critical':
        return '#EF4444';
      case 'high':
        return '#F59E0B';
      case 'medium':
        return '#3B82F6';
      case 'low':
        return '#10B981';
      default:
        return '#64748B';
    }
  };

  // Only show modal for farmers
  if (user?.role !== 'farmer') {
    return null;
  }

  return (
    <>
      {showDiseaseConcernModal && diseaseConcern && (
        <View style={realTimeAlertStyles.modalOverlay}>
          <Animated.View entering={SlideInDown.springify()} style={realTimeAlertStyles.modalContainer}>
            <View style={realTimeAlertStyles.modalHeader}>
              <Text style={realTimeAlertStyles.modalTitle}>New Disease Concern</Text>
              <TouchableOpacity 
                onPress={() => {
                  setShowDiseaseConcernModal(false);
                  setDiseaseConcern(null);
                }}
                style={realTimeAlertStyles.modalCloseButton}
              >
                <X size={24} color={COLORS.textMain} />
              </TouchableOpacity>
            </View>

            <View style={{ paddingHorizontal: 24, paddingBottom: 24, gap: 12 }}>
              <View style={[realTimeAlertStyles.severityBadge, { backgroundColor: '#FEF2F2', alignSelf: 'flex-start' }]}>
                <View style={[realTimeAlertStyles.severityDot, { backgroundColor: getSeverityColor(diseaseConcern.severity) }]} />
                <Text style={[realTimeAlertStyles.severityText, { color: getSeverityColor(diseaseConcern.severity) }]}>
                  {diseaseConcern.severity?.toUpperCase?.() || 'UNKNOWN'}
                </Text>
              </View>

              <Text style={realTimeAlertStyles.alertDisease}>
                {diseaseConcern.category || 'Disease Concern'}
              </Text>

              {diseaseConcern.notes && (
                <Text style={{ fontSize: 14, color: COLORS.textSub, lineHeight: 20 }}>
                  {diseaseConcern.notes}
                </Text>
              )}

              <View style={realTimeAlertStyles.alertDetails}>
                {diseaseConcern.shed && (
                  <View style={realTimeAlertStyles.alertDetailRow}>
                    <Text style={realTimeAlertStyles.alertDetailLabel}>Shed:</Text>
                    <Text style={realTimeAlertStyles.alertDetailValue}>{diseaseConcern.shed}</Text>
                  </View>
                )}
                {diseaseConcern.count && (
                  <View style={realTimeAlertStyles.alertDetailRow}>
                    <Text style={realTimeAlertStyles.alertDetailLabel}>Count:</Text>
                    <Text style={realTimeAlertStyles.alertDetailValue}>{diseaseConcern.count}</Text>
                  </View>
                )}
                {diseaseConcern.symptoms && diseaseConcern.symptoms.length > 0 && (
                  <View style={realTimeAlertStyles.alertDetailRow}>
                    <Text style={realTimeAlertStyles.alertDetailLabel}>Symptoms:</Text>
                    <Text style={realTimeAlertStyles.alertDetailValue}>
                      {diseaseConcern.symptoms.join(', ')}
                    </Text>
                  </View>
                )}
                {diseaseConcern.createdAt && (
                  <View style={realTimeAlertStyles.alertDetailRow}>
                    <Text style={realTimeAlertStyles.alertDetailLabel}>Reported:</Text>
                    <Text style={realTimeAlertStyles.alertDetailValue}>
                      {new Date(diseaseConcern.createdAt).toLocaleString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </Text>
                  </View>
                )}
              </View>

              <TouchableOpacity
                style={[realTimeAlertStyles.modalPrimaryButton, { backgroundColor: getSeverityColor(diseaseConcern.severity) }]}
                onPress={() => {
                  setShowDiseaseConcernModal(false);
                  setDiseaseConcern(null);
                }}
                activeOpacity={0.9}
              >
                <Text style={realTimeAlertStyles.modalPrimaryButtonText}>Acknowledged</Text>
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
        {/* Real-time alerts handler (runs globally) */}
        <RealTimeAlertsHandler />
        {/* Real-time CCTV alerts handler (runs globally) */}
        <RealTimeCctvAlertsHandler />
        {/* Real-time disease concern handler (runs globally) */}
        <RealTimeDiseaseConcernHandler />
        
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