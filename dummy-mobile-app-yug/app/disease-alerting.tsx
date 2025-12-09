import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  Dimensions,
  Platform,
  ScrollView,
} from 'react-native';
import { Stack, useRouter, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { X, Phone, AlertTriangle } from 'lucide-react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  withDelay,
  interpolate,
  Easing,
  FadeIn,
  FadeOut,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Audio } from 'expo-av';
import { useAuth } from '@/context/AuthContext';
import { API_ENDPOINTS } from '@/lib/config';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const COLORS = {
  background: '#FFF8F0',
  danger: '#EF4444',
  dangerDark: '#DC2626',
  textMain: '#0F172A',
  textSub: '#64748B',
};

const SEVERITY_SCORE_RANGE: Record<string, [number, number]> = {
  low: [1, 3],
  medium: [4, 6],
  high: [7, 8],
  critical: [9, 10],
};

// Avatar colors for farmers
const AVATAR_COLORS = ['#F59E0B', '#3B82F6', '#10B981', '#8B5CF6', '#EF4444', '#8B5CF6', '#10B981', '#F59E0B'];

interface FarmerData {
  _id: string;
  personal_details: {
    name: string;
    phone: string;
    email?: string;
    gender?: string;
    category?: string;
  };
  location?: {
    village?: string;
    district?: string;
    state?: string;
    pincode?: string;
  };
  role?: string;
}

interface EmergencyContact {
  id: string;
  name: string;
  avatar: null;
  color: string;
}

export default function DiseaseAlertingScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { user } = useAuth();
  const [countdown, setCountdown] = useState(3);
  const [isAlerting, setIsAlerting] = useState(true);
  const [emergencyContacts, setEmergencyContacts] = useState<EmergencyContact[]>([]);
  const [loadingFarmers, setLoadingFarmers] = useState(true);

  // Animation values for pulsing circles
  const pulse1 = useSharedValue(0);
  const pulse2 = useSharedValue(0);
  const pulse3 = useSharedValue(0);
  const pulse4 = useSharedValue(0);
  const pulse5 = useSharedValue(0);

  // Animation for contact avatars
  const avatarScale = useSharedValue(1);
  const avatarOpacity = useSharedValue(0);

  // Sound reference for cleanup
  const soundRef = useRef<Audio.Sound | null>(null);

  // Play alert sound - optimized for iOS
  const playAlertSound = async () => {
    try {
      // Set audio mode for iOS to play even in silent mode
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        shouldDuckAndroid: true,
      });

      // Use a reliable, short alert sound (emergency/alert tone)
      // Using a short beep sound that works well on iOS
      const alertSoundUrl = 'https://assets.mixkit.co/sfx/preview/mixkit-alarm-digital-clock-beep-989.mp3';

      const { sound } = await Audio.Sound.createAsync(
        { uri: alertSoundUrl },
        { 
          shouldPlay: false, 
          volume: 1.0,
          isLooping: false,
        }
      );

      soundRef.current = sound;

      // Play the sound
      await sound.playAsync();

      // Clean up after sound finishes
      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          sound.unloadAsync().catch(() => {});
          soundRef.current = null;
        }
      });
    } catch (error) {
      console.log('Error playing alert sound:', error);
      // Fallback: Use haptics if sound fails
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  // Cleanup sound on unmount
  useEffect(() => {
    return () => {
      if (soundRef.current) {
        soundRef.current.unloadAsync().catch(() => {});
      }
    };
  }, []);

  // Fetch farmers from database
  const fetchFarmers = useCallback(async () => {
    try {
      setLoadingFarmers(true);
      
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };

      if (user?.token) {
        headers['Authorization'] = `Bearer ${user.token}`;
      }

      const response = await fetch(API_ENDPOINTS.farmer.getAll, {
        method: 'GET',
        headers,
      });

      const data = await response.json();

      if (data.success && data.data && Array.isArray(data.data)) {
        // Map farmers to emergency contacts format
        const contacts: EmergencyContact[] = data.data
          .slice(0, 4) // Take first 4 farmers
          .map((farmer: FarmerData, index: number) => ({
            id: farmer._id,
            name: farmer.personal_details?.name || 'Unknown Farmer',
            avatar: null,
            color: AVATAR_COLORS[index % AVATAR_COLORS.length],
          }));
        
        setEmergencyContacts(contacts);
      } else {
        console.error('Failed to fetch farmers:', data.message);
        // Fallback to empty array
        setEmergencyContacts([]);
      }
    } catch (err: any) {
      console.error('Error fetching farmers:', err);
      // Fallback to empty array on error
      setEmergencyContacts([]);
    } finally {
      setLoadingFarmers(false);
    }
  }, [user?.token]);

  // Fetch farmers on mount
  useEffect(() => {
    fetchFarmers();
  }, [fetchFarmers]);

  // Create SOS disease alert API call
  const createSosDiseaseAlert = useCallback(async () => {
    try {
      if (!user?.id || !user?.token) {
        console.error('User not authenticated');
        return;
      }

      const diseaseTypeValue = params.diseaseType as string || 'Disease';
      const severityValue = params.severity as string || 'high';

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${user.token}`,
      };

      const getRiskImpactScore = (severityInput: string) => {
        const normalized = severityInput.toLowerCase();
        const [min, max] = SEVERITY_SCORE_RANGE[normalized] || [4, 6];
        return Math.floor(Math.random() * (max - min + 1)) + min;
      };

      const requestBody = {
        diseaseType: diseaseTypeValue,
        severity: severityValue,
        reportedBy: user.id,
        riskImpactScore: getRiskImpactScore(severityValue),
      };

      const response = await fetch(API_ENDPOINTS.sosDiseaseAlerts.create, {
        method: 'POST',
        headers,
        body: JSON.stringify(requestBody),
      });

      const data = await response.json();

      if (data.success) {
        console.log('SOS Disease Alert created successfully:', data);
      } else {
        console.error('Failed to create SOS Disease Alert:', data.message);
      }
    } catch (error) {
      console.error('Error creating SOS Disease Alert:', error);
    }
  }, [user?.id, user?.token, params.diseaseType, params.severity]);

  // Countdown timer
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => {
        setCountdown(countdown - 1);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }, 1000);
      return () => clearTimeout(timer);
    } else {
      setIsAlerting(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      // Play sound when alert is sent
      playAlertSound();
      // Create SOS disease alert after countdown
      createSosDiseaseAlert();
    }
  }, [countdown, createSosDiseaseAlert]);

  // Start pulse animations - one wave at a time, slower and more subtle
  useEffect(() => {
    const waveDuration = 4000; // Slower, more subtle animation (4 seconds)
    const totalCycle = waveDuration * 5; // Total time for all 5 waves
    
    // Sequential animation - one wave at a time
    // Each circle pulses one after another, creating a single wave effect
    pulse1.value = withRepeat(
      withSequence(
        withTiming(1, {
          duration: waveDuration,
          easing: Easing.out(Easing.ease),
        }),
        withTiming(0, { duration: totalCycle - waveDuration }) // Wait for other waves
      ),
      -1,
      false
    );

    pulse2.value = withRepeat(
      withSequence(
        withTiming(0, { duration: waveDuration }), // Wait for first wave
        withTiming(1, {
          duration: waveDuration,
          easing: Easing.out(Easing.ease),
        }),
        withTiming(0, { duration: totalCycle - (waveDuration * 2) }) // Wait for remaining waves
      ),
      -1,
      false
    );

    pulse3.value = withRepeat(
      withSequence(
        withTiming(0, { duration: waveDuration * 2 }), // Wait for first two waves
        withTiming(1, {
          duration: waveDuration,
          easing: Easing.out(Easing.ease),
        }),
        withTiming(0, { duration: totalCycle - (waveDuration * 3) }) // Wait for remaining waves
      ),
      -1,
      false
    );

    pulse4.value = withRepeat(
      withSequence(
        withTiming(0, { duration: waveDuration * 3 }), // Wait for first three waves
        withTiming(1, {
          duration: waveDuration,
          easing: Easing.out(Easing.ease),
        }),
        withTiming(0, { duration: totalCycle - (waveDuration * 4) }) // Wait for remaining waves
      ),
      -1,
      false
    );

    pulse5.value = withRepeat(
      withSequence(
        withTiming(0, { duration: waveDuration * 4 }), // Wait for first four waves
        withTiming(1, {
          duration: waveDuration,
          easing: Easing.out(Easing.ease),
        }),
        withTiming(0, { duration: totalCycle - (waveDuration * 5) }) // Reset
      ),
      -1,
      false
    );

    // Animate avatars appearing
    avatarOpacity.value = withTiming(1, { duration: 800 });
    avatarScale.value = withSequence(
      withTiming(1.2, { duration: 300 }),
      withTiming(1, { duration: 200 })
    );

  }, []);

  // Animated styles for pulsing circles (radar effect) - subtle and smooth
  const createPulseStyle = (pulseValue: typeof pulse1, delay: number) => {
    return useAnimatedStyle(() => {
      const scale = interpolate(pulseValue.value, [0, 1], [1, 3.5]);
      const opacity = interpolate(pulseValue.value, [0, 1], [0.9, 0.2]);
      
      return {
        transform: [{ scale }],
        opacity,
      };
    });
  };

  const pulse1Style = createPulseStyle(pulse1, 0);
  const pulse2Style = createPulseStyle(pulse2, 200);
  const pulse3Style = createPulseStyle(pulse3, 400);
  const pulse4Style = createPulseStyle(pulse4, 600);
  const pulse5Style = createPulseStyle(pulse5, 800);

  // Avatar animation style
  const avatarAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: avatarScale.value }],
    opacity: avatarOpacity.value,
  }));

  // Calculate positions for contact avatars around the circle (equidistant)
  const getAvatarPosition = (index: number, total: number, radius: number) => {
    // Calculate angle: evenly distribute around 360 degrees, starting from top (-90 degrees)
    const angleStep = (2 * Math.PI) / total;
    const angle = (index * angleStep) - (Math.PI / 2); // Start from top (-90 degrees)
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    return { x, y };
  };

  const handleClose = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  };

  const diseaseType = params.diseaseType as string || 'Disease';
  const severity = params.severity as string || 'high';

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle="light-content" backgroundColor={COLORS.dangerDark} />
      
      <LinearGradient
        colors={['#FFE5D4', '#FFF5EB', '#FFFFFF']}
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
      />

      {/* Close Button */}
      <TouchableOpacity
        style={styles.closeButton}
        onPress={handleClose}
        activeOpacity={0.7}
      >
        <X size={24} color="#FFF" />
      </TouchableOpacity>

      {/* Main Content */}
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* Header Text */}
        <Animated.View entering={FadeIn.delay(200)} style={styles.header}>
          <Text style={styles.headerTitle}>Alerting emergency...</Text>
          <Text style={styles.headerSubtitle}>
            Please stand by, we are currently requesting for help. Your emergency contacts and nearby rescue services would see your call for help.
          </Text>
        </Animated.View>

        {/* Central Circle with Countdown */}
        <View style={styles.centerContainer}>
          {/* Pulsing Circles (Radar Effect - White Dashed) */}
          <Animated.View style={[styles.pulseCircle, styles.pulseCircle5, pulse5Style]} />
          <Animated.View style={[styles.pulseCircle, styles.pulseCircle4, pulse4Style]} />
          <Animated.View style={[styles.pulseCircle, styles.pulseCircle3, pulse3Style]} />
          <Animated.View style={[styles.pulseCircle, styles.pulseCircle2, pulse2Style]} />
          <Animated.View style={[styles.pulseCircle, styles.pulseCircle1, pulse1Style]} />

          {/* Main Central Circle */}
          <View style={styles.mainCircle}>
            <LinearGradient
              colors={['#FF6B35', '#FF8C42', '#FF6B35']}
              style={styles.mainCircleGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <View style={styles.innerCircle}>
                {isAlerting ? (
                  <Text style={styles.countdownText}>
                    {countdown > 0 ? `0${countdown}` : '00'}
                  </Text>
                ) : (
                  <Text style={styles.countdownText}>✓</Text>
                )}
              </View>
            </LinearGradient>
          </View>

          {/* Contact Avatars positioned around the circle */}
          {emergencyContacts.length > 0 && emergencyContacts.map((contact, index) => {
            // Calculate radius for avatar positioning (distance from center)
            const radius = Math.min(SCREEN_WIDTH * 0.28, 130);
            // Get position on circle (equidistant)
            const position = getAvatarPosition(index, emergencyContacts.length, radius);
            // Center of the container (both width and height are SCREEN_WIDTH * 0.9)
            const containerSize = SCREEN_WIDTH * 0.9;
            const centerX = containerSize / 2;
            const centerY = containerSize / 2;
            // Avatar size is 60, so offset by half (30) to center it
            const avatarSize = 60;
            const offset = avatarSize / 2;
            
            return (
              <Animated.View
                key={contact.id}
                style={[
                  styles.avatarContainer,
                  {
                    left: centerX + position.x - offset,
                    top: centerY + position.y - offset,
                  },
                  avatarAnimatedStyle,
                ]}
              >
                <View style={[styles.avatarCircle, { backgroundColor: contact.color }]}>
                  <Text style={styles.avatarInitial}>
                    {contact.name.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <Text style={styles.avatarName}>{contact.name}</Text>
              </Animated.View>
            );
          })}
        </View>

        {/* Disease Info Card */}
        <Animated.View entering={FadeIn.delay(400)} style={styles.infoCard}>
          <View style={styles.infoRow}>
            <AlertTriangle size={20} color={COLORS.danger} />
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Disease Type</Text>
              <Text style={styles.infoValue}>{diseaseType}</Text>
            </View>
          </View>
          <View style={styles.infoDivider} />
          <View style={styles.infoRow}>
            <View style={[styles.severityDot, { backgroundColor: COLORS.danger }]} />
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Severity</Text>
              <Text style={[styles.infoValue, { textTransform: 'capitalize' }]}>
                {severity}
              </Text>
            </View>
          </View>
        </Animated.View>

        {/* Status Message */}
        {isAlerting && (
          <Animated.View entering={FadeIn.delay(600)} style={styles.statusContainer}>
            <Phone size={20} color={COLORS.danger} />
            <Text style={styles.statusText}>
              Notifying Other Farmers...
            </Text>
          </Animated.View>
        )}

        {!isAlerting && (
          <Animated.View entering={FadeIn} style={styles.successContainer}>
            <Text style={styles.successMessage}>
              Your alert has been sent successfully! Emergency contacts and nearby services have been notified.
            </Text>
            <TouchableOpacity
              style={styles.doneButton}
              onPress={handleClose}
              activeOpacity={0.8}
            >
              <Text style={styles.doneButtonText}>Done</Text>
            </TouchableOpacity>
          </Animated.View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  closeButton: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 60 : 40,
    right: 24,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: Platform.OS === 'ios' ? 100 : 80,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 30,
    paddingHorizontal: 20,
    marginTop: 20,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.textMain,
    marginBottom: 12,
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 14,
    color: COLORS.textSub,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 10,
  },
  centerContainer: {
    width: SCREEN_WIDTH * 0.9,
    height: SCREEN_WIDTH * 0.9,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    marginVertical: 20,
    alignSelf: 'center',
    minHeight: 320,
  },
  pulseCircle: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 3.5,
    borderColor: '#FF6B35',
    borderStyle: 'dashed',
    backgroundColor: 'transparent',
    opacity: 1.0,
  },
  pulseCircle1: {
    borderColor: '#FF6B35',
    opacity: 1.0,
  },
  pulseCircle2: {
    borderColor: '#FF8C42',
    opacity: 0.95,
  },
  pulseCircle3: {
    borderColor: '#FF6B35',
    opacity: 0.9,
  },
  pulseCircle4: {
    borderColor: '#FF8C42',
    opacity: 0.85,
  },
  pulseCircle5: {
    borderColor: '#FF6B35',
    opacity: 0.8,
  },
  mainCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    shadowColor: '#FF6B35',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 10,
    zIndex: 5,
  },
  mainCircleGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
  },
  innerCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.4)',
  },
  countdownText: {
    fontSize: 48,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -1,
    textShadowColor: 'rgba(0, 0, 0, 0.2)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  avatarContainer: {
    position: 'absolute',
    alignItems: 'center',
    zIndex: 10,
  },
  avatarCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#FFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  avatarInitial: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFF',
  },
  avatarName: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textMain,
    marginTop: 6,
    textAlign: 'center',
  },
  infoCard: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 20,
    marginTop: 20,
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSub,
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textMain,
  },
  infoDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 16,
  },
  severityDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 20,
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.danger,
  },
  successContainer: {
    alignItems: 'center',
    marginTop: 20,
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  successMessage: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSub,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  doneButton: {
    backgroundColor: COLORS.danger,
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 24,
    shadowColor: COLORS.danger,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  doneButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});

