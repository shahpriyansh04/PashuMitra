import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  StatusBar,
  Platform,
  Pressable,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Stack } from 'expo-router';
import { 
  ShieldCheck, 
  AlertTriangle, 
  ChevronRight, 
  Activity, 
  Thermometer, 
  Droplets,
  Scan,
  AlertCircle
} from 'lucide-react-native';
import Animated, { 
  FadeInDown, 
  FadeInUp, 
  useAnimatedStyle, 
  useSharedValue, 
  withSpring, 
  withRepeat, 
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';

// --- Color Palette ---
const COLORS = {
  background: '#F8FAFC',
  surface: '#FFFFFF',
  primary: '#2563EB',
  success: '#10B981',
  successLight: '#ECFDF5',
  danger: '#EF4444', 
  dangerLight: '#FEF2F2',
  textMain: '#0F172A',
  textSub: '#64748B',
  border: '#E2E8F0',
};

// --- Reusable Components ---
const BouncyCard = ({ children, style, onPress, delay = 0 }: any) => {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.97);
  };

  const handlePressOut = () => {
    scale.value = withSpring(1);
  };

  return (
    <Animated.View entering={FadeInDown.delay(delay).springify()} style={[style]}>
      <Pressable
        onPress={() => {
          if(onPress) {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onPress();
          }
        }}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={{ flex: 1 }}
      >
        <Animated.View style={[styles.cardShadow, animatedStyle]}>
          {children}
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
};

export default function ARScreen() {
  // --- 1. State Management ---
  const [isHealthy, setIsHealthy] = useState(true);

  // All text/numbers are driven by this state object
  const [farmData, setFarmData] = useState({
    date: 'WEDNESDAY, DEC 6',
    greeting: 'Farm Monitor',
    label: 'Healthy',
    statusTitle: 'Status : ',
    statusDesc: 'Flock is showing excellent vitals. No irregularities detected.',
    temp: '24°C',
    humidity: '45%',
    vitals: 'Normal',
    alertCount: 0,
    alertText: 'No Active Alerts',
    scanTitle: 'AI Scan',
    scanDesc: 'Detect diseases',
    schedule: [
      { id: 1, title: 'Morning Inspection', time: '08:00 AM', tag: 'Routine', color: COLORS.primary },
      { id: 2, title: 'Feed Quality Check', time: '05:30 PM', tag: 'Quality', color: COLORS.success },
    ]
  });

  // Toggle Function to simulate Good vs Bad State
  const toggleHealthState = () => {
    setIsHealthy(!isHealthy);
    
    if (isHealthy) {
      // Switching to BAD State
      setFarmData({
        ...farmData,
        label: "Unhealthy",
        statusTitle: 'Critical Risk',
        statusDesc: 'Viral markers detected in Zone B. Immediate isolation recommended.',
        temp: '38°C',
        humidity: '82%',
        vitals: 'Irregular',
        alertCount: 4,
        alertText: 'Critical Threats',
        schedule: [
          { id: 1, title: 'Emergency Isolation', time: 'NOW', tag: 'Urgent', color: COLORS.danger },
          { id: 2, title: 'Vet Consultation', time: '10:00 AM', tag: 'Medical', color: COLORS.primary },
        ]
      });
    } else {
      // Switching to GOOD State
      setFarmData({
        ...farmData,
        label: "Healthy",
        statusTitle: 'Health Score',
        statusDesc: 'Flock #24 is showing excellent vitals. No irregularities detected.',
        temp: '24°C',
        humidity: '45%',
        vitals: 'Normal',
        alertCount: 0,
        alertText: 'System Secure',
        schedule: [
          { id: 1, title: 'Morning Inspection', time: '08:00 AM', tag: 'Routine', color: COLORS.primary },
          { id: 2, title: 'Feed Quality Check', time: '05:30 PM', tag: 'Quality', color: COLORS.success },
        ]
      });
    }
  };

  // Pulse Animation
  const pulseScale = useSharedValue(1);
  useEffect(() => {
    pulseScale.value = withRepeat(
      withSequence(withTiming(1.1, { duration: 1500 }), withTiming(1, { duration: 1500 })),
      -1,
      true
    );
  }, []);

  const animatedPulse = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
    opacity: 0.3,
    backgroundColor: isHealthy ? COLORS.primary : COLORS.danger // Pulse color changes too
  }));

  // Dynamic Styles based on State
  const statusColor = isHealthy ? COLORS.success : COLORS.danger;
  const statusBg = isHealthy ? COLORS.successLight : COLORS.dangerLight;

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
      
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.dateText}>{farmData.date}</Text>
          <Text style={styles.greetingText}>{farmData.greeting}</Text>
        </View>
        <TouchableOpacity style={styles.profileButton}>
          <Text style={styles.profileInitial}>JD</Text>
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        
        {/* Main Status Card (Tap to Toggle State) */}
        <BouncyCard delay={100} style={styles.heroContainer} onPress={toggleHealthState}>
          <View style={[styles.heroCardInner, !isHealthy && { borderColor: COLORS.dangerLight, borderWidth: 1 }]}>
            <View style={styles.heroHeader}>
              <View style={[styles.iconBox, { backgroundColor: statusBg }]}>
                {isHealthy ? (
                  <ShieldCheck size={24} color={statusColor} />
                ) : (
                  <AlertCircle size={24} color={statusColor} />
                )}
              </View>
              
              <View style={[styles.badge, { backgroundColor: statusBg }]}>
                <View style={[styles.badgeDot, { backgroundColor: statusColor }]} />
                <Text style={[styles.badgeText, { color: statusColor }]}>
                  {isHealthy ? 'OPTIMAL' : 'CRITICAL'}
                </Text>
              </View>
            </View>
            
            <View style={styles.heroMainContent}>
              <Text style={[styles.heroScore, { color: isHealthy ? COLORS.textMain : COLORS.danger }]}>
                {farmData.label}<Text style={styles.heroScoreSmall}>%</Text>
              </Text>
              <Text style={styles.heroLabel}>{farmData.statusTitle}</Text>
              <Text style={styles.heroSub}>{farmData.statusDesc}</Text>
            </View>

            <View style={styles.heroFooter}>
              <View style={styles.statItem}>
                <Thermometer size={16} color={COLORS.textSub} />
                <Text style={styles.statValue}>{farmData.temp}</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.statItem}>
                <Droplets size={16} color={COLORS.textSub} />
                <Text style={styles.statValue}>{farmData.humidity}</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.statItem}>
                <Activity size={16} color={isHealthy ? COLORS.textSub : COLORS.danger} />
                <Text style={[styles.statValue, !isHealthy && { color: COLORS.danger }]}>{farmData.vitals}</Text>
              </View>
            </View>
          </View>
        </BouncyCard>

        {/* Action Grid */}
        <View style={styles.gridContainer}>
          <View style={styles.gridRow}>
            
            {/* Left: Scan Button */}
            <Animated.View entering={FadeInUp.delay(200).springify()} style={styles.scanContainer}>
              <TouchableOpacity 
                activeOpacity={0.9} 
                onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)}
                style={styles.scanWrapper}
              >
                <Animated.View style={[styles.scanPulse, animatedPulse]} />
                <LinearGradient
                  colors={isHealthy ? ['#2563EB', '#1D4ED8'] : ['#EF4444', '#B91C1C']}
                  style={styles.scanButton}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  <Scan size={32} color="#FFF" />
                  <Text style={styles.scanText}>{farmData.scanTitle}</Text>
                  <Text style={styles.scanSubText}>{farmData.scanDesc}</Text>
                </LinearGradient>
              </TouchableOpacity>
            </Animated.View>

            {/* Right: Alerts (Expanded, Removed Sensors) */}
            <View style={styles.sideStats}>
              <BouncyCard delay={300} style={{ flex: 1 }}>
                <View style={[styles.alertCard, !isHealthy && { backgroundColor: '#FEF2F2' }]}>
                   <View style={[styles.miniIcon, { backgroundColor: isHealthy ? COLORS.successLight : '#FEE2E2' }]}>
                    {isHealthy ? (
                      <ShieldCheck size={24} color={COLORS.success} />
                    ) : (
                      <AlertTriangle size={24} color={COLORS.danger} />
                    )}
                  </View>
                  <View style={styles.alertContent}>
                    <Text style={[styles.alertValue, !isHealthy && { color: COLORS.danger }]}>
                      {farmData.alertCount}
                    </Text>
                    <Text style={styles.alertLabel}>
                      {farmData.alertText}
                    </Text>
                  </View>
                </View>
              </BouncyCard>
            </View>
            
          </View>
        </View>

        {/* Schedule */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Today's Schedule</Text>
          <TouchableOpacity>
            <Text style={styles.sectionLink}>View All</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.timelineContainer}>
          <View style={styles.timelineLine} />
          {farmData.schedule.map((item, index) => (
            <Animated.View 
              key={item.id} 
              entering={FadeInDown.delay(500 + (index * 100)).springify()}
              style={styles.timelineItem}
            >
              <View style={styles.timelineLeft}>
                <View style={[styles.timelineDot, { borderColor: item.color }]} />
                <Text style={styles.timelineTime}>{item.time}</Text>
              </View>
              <View style={styles.timelineContent}>
                <View style={styles.cardShadow}>
                  <View style={styles.timelineCardInner}>
                    <View>
                      <Text style={styles.timelineTitle}>{item.title}</Text>
                      <View style={[styles.tagContainer, { backgroundColor: item.color + '15' }]}>
                        <Text style={[styles.tagText, { color: item.color }]}>{item.tag}</Text>
                      </View>
                    </View>
                    <ChevronRight size={18} color={COLORS.border} />
                  </View>
                </View>
              </View>
            </Animated.View>
          ))}
        </View>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: Platform.OS === 'android' ? 70 : 70,
    paddingBottom: 24,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dateText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSub,
    letterSpacing: 1,
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  greetingText: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.textMain,
    letterSpacing: -0.5,
  },
  profileButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  profileInitial: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textMain,
  },
  cardShadow: {
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    shadowColor: "#64748B",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    flex: 1, // Important for filling space
  },
  
  // Hero Section
  heroContainer: {
    marginHorizontal: 24,
    marginBottom: 24,
  },
  heroCardInner: {
    padding: 24,
    backgroundColor: '#fff',
    borderRadius: 24,
  },
  heroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  badgeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  heroMainContent: {
    marginBottom: 24,
  },
  heroScore: {
    fontSize: 48,
    fontWeight: '800',
    lineHeight: 56,
  },
  heroScoreSmall: {
    fontSize: 24,
    fontWeight: '600',
    color: COLORS.textSub,
  },
  heroLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textMain,
    marginBottom: 8,
  },
  heroSub: {
    fontSize: 14,
    color: COLORS.textSub,
    lineHeight: 20,
  },
  heroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statValue: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textMain,
  },
  divider: {
    width: 1,
    height: 16,
    backgroundColor: COLORS.border,
    marginHorizontal: 16,
  },

  // Grid
  gridContainer: {
    paddingHorizontal: 24,
    marginBottom: 32,
  },
  gridRow: {
    flexDirection: 'row',
    gap: 16,
    height: 180, // Fixed height for both columns
  },
  scanContainer: {
    flex: 1.1,
  },
  scanWrapper: {
    flex: 1,
    position: 'relative',
  },
  scanPulse: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    borderRadius: 28,
  },
  scanButton: {
    flex: 1,
    borderRadius: 28,
    padding: 24,
    justifyContent: 'flex-end',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 8,
  },
  scanText: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '700',
    marginTop: 12,
  },
  scanSubText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 13,
    marginTop: 4,
  },
  
  // Revised Side Stats (Alerts Only)
  sideStats: {
    flex: 1,
  },
  alertCard: {
    flex: 1, // Takes full height of BouncyCard
    padding: 20,
    justifyContent: 'space-between',
    borderRadius: 24,
  },
  miniIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  alertContent: {
    justifyContent: 'flex-end',
  },
  alertValue: {
    fontSize: 32,
    fontWeight: '800',
    color: COLORS.textMain,
    marginBottom: 4,
  },
  alertLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSub,
  },

  // Schedule
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textMain,
  },
  sectionLink: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  timelineContainer: {
    paddingHorizontal: 24,
    position: 'relative',
  },
  timelineLine: {
    position: 'absolute',
    left: 24 + 6,
    top: 10,
    bottom: 0,
    width: 2,
    backgroundColor: COLORS.border,
  },
  timelineItem: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  timelineLeft: {
    width: 80,
    alignItems: 'flex-start',
    paddingTop: 16,
  },
  timelineDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: COLORS.background,
    borderWidth: 3,
    zIndex: 1,
    marginBottom: 6,
  },
  timelineTime: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSub,
  },
  timelineContent: {
    flex: 1,
  },
  timelineCardInner: {
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  timelineTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textMain,
    marginBottom: 6,
  },
  tagContainer: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  tagText: {
    fontSize: 10,
    fontWeight: '700',
  },
});