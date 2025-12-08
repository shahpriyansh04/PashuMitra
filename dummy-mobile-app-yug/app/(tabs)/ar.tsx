import React, { useState, useEffect, useRef, useCallback } from 'react';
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
  ActivityIndicator,
  Alert,
  Image // Added Image import
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Stack, useRouter } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Speech from 'expo-speech';
import { 
  ShieldCheck, 
  AlertTriangle, 
  ChevronRight, 
  Activity, 
  Thermometer, 
  Droplets,
  Scan,
  AlertCircle,
  X,
  RefreshCw,
  Volume2, 
  Square,
  Cpu, // Added icon for processing
  Database,
  FileText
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
  SlideInDown,
  useAnimatedScrollHandler
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import TimelineDemo from '@/components/timeline-demo';
import { useAuth } from '@/context/AuthContext';
import { API_ENDPOINTS } from '@/lib/config'; 

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// --- Configuration ---
const API_URL = 'https://57d899b05a8b.ngrok-free.app'; 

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
  cameraOverlay: 'rgba(15, 23, 42, 0.6)',
};

// --- Reusable Component ---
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
  // --- State ---
  const [isHealthy, setIsHealthy] = useState(true);
  const [isScanning, setIsScanning] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [scanResult, setScanResult] = useState<any>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  
  // New States for Image & Loading Steps
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [processText, setProcessText] = useState("Initializing...");

  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const scrollY = useSharedValue(0);
  const router = useRouter();
  const { user } = useAuth();
  
  // Disease Alerts State
  const [showAlertsModal, setShowAlertsModal] = useState(false);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loadingAlerts, setLoadingAlerts] = useState(false);
  
  // My Alerts State
  const [showMyAlertsModal, setShowMyAlertsModal] = useState(false);
  const [myAlerts, setMyAlerts] = useState<any[]>([]);
  const [loadingMyAlerts, setLoadingMyAlerts] = useState(false);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
    },
  });

  // --- Farm Data ---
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

  // --- Animations ---
  const pulseScale = useSharedValue(1);
  const scanLineY = useSharedValue(0); // Scanner Line Y Position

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
    backgroundColor: isHealthy ? COLORS.primary : COLORS.danger 
  }));

  // Scanner Line Animation Style
  const animatedScanLineStyle = useAnimatedStyle(() => {
    return {
      transform: [{ translateY: scanLineY.value }],
      opacity: isProcessing ? 1 : 0, 
    };
  });

  // Trigger Scanner Animation loop
  useEffect(() => {
    if (isProcessing) {
      scanLineY.value = withRepeat(
        withTiming(SCREEN_WIDTH * 0.75, { duration: 1500 }), 
        -1, 
        true 
      );
    } else {
      scanLineY.value = 0; 
    }
  }, [isProcessing]);


  // --- Speech Logic ---
  const playHindiAudio = async () => {
    if (!scanResult?.text) return;
    try {
      await Speech.stop();
      setIsSpeaking(true);
      Speech.speak(scanResult.text, {
        language: 'hi-IN', 
        pitch: 1.0,
        rate: 0.9,
        onDone: () => setIsSpeaking(false),
        onStopped: () => setIsSpeaking(false),
        onError: () => setIsSpeaking(false)
      });
    } catch (error) { setIsSpeaking(false); }
  };

  useEffect(() => {
    if (scanResult) {
      const timer = setTimeout(() => { playHindiAudio(); }, 500);
      return () => clearTimeout(timer);
    }
  }, [scanResult]);

  const handleManualSpeechToggle = async () => {
    if (isSpeaking) {
      await Speech.stop();
      setIsSpeaking(false);
    } else {
      playHindiAudio();
    }
  };

  useEffect(() => {
    return () => { Speech.stop(); };
  }, []);


  // --- Scan & Process Logic ---

  const handleStartScan = async () => {
    if (!permission?.granted) {
      const { granted } = await requestPermission();
      if (!granted) return;
    }
    setIsScanning(true);
    setScanResult(null);
    setCapturedImage(null);
  };

  const handleCapture = async () => {
    if (cameraRef.current) {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.7,
          base64: false, 
        });

        // 1. Freeze UI immediately
        setCapturedImage(photo.uri);
        setIsProcessing(true);
        
        // 2. Start the analysis sequence
        await analyzeImageSequence(photo.uri);

      } catch (error) {
        Alert.alert("Error", "Failed to capture image");
        setIsProcessing(false);
        setCapturedImage(null);
      }
    }
  };

  // --- THE SEQUENCED ANALYSIS FUNCTION ---
  const analyzeImageSequence = async (imageUri: string) => {
    try {
      // Step 1: Analyzing Image (1.5 seconds)
      setProcessText("Analyzing Image...");
      
      // Start API call in background, but don't await it yet
      const formData = new FormData();
      // @ts-ignore
      formData.append('file', { uri: imageUri, type: 'image/jpeg', name: 'scan.jpg' });

      const apiPromise = fetch(`${API_URL}/predict/pig`, {
        method: 'POST',
        body: formData,
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      // Force wait for Step 1
      await new Promise(resolve => setTimeout(resolve, 1500));

      // Step 2: Extracting Properties (1.5 seconds)
      setProcessText("Extracting Properties...");
      await new Promise(resolve => setTimeout(resolve, 1500));

      // Step 3: Generating Speech (1.0 second)
      setProcessText("Generating Speech...");
      
      // Now ensure API is actually done
      const response = await apiPromise;
      const data = await response.json();
      
      // Small buffer for the final text to be read
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Done - Show Result
      setScanResult({
        label: data.pred_label || "Unknown",
        confidence: data.confidence ? Math.round(data.confidence * 100) : 0,
        text: data.text || "आपका सूअर संक्रमित है। कृपया डॉक्टर से संपर्क करें।"
      });

      const isScanHealthy = data.pred_label?.toLowerCase().includes("healthy");
      setIsHealthy(isScanHealthy);
      updateDashboardState(isScanHealthy);

    } catch (error) {
      console.error("API Error:", error);
      setScanResult({
        label: "Connection Error",
        confidence: 0,
        text: "सॉरी, इंटरनेट कनेक्शन में समस्या है।"
      });
    } finally {
      setIsProcessing(false); 
      // Note: We keep capturedImage true so background stays blurred
    }
  };

  const updateDashboardState = (healthy: boolean) => {
    if (healthy) {
      setFarmData(prev => ({
        ...prev,
        label: "Healthy",
        statusTitle: 'Health Score',
        statusDesc: 'Latest scan shows excellent vitals.',
        alertCount: 0,
        alertText: 'System Secure',
      }));
    } else {
      setFarmData(prev => ({
        ...prev,
        label: "Unhealthy",
        statusTitle: 'Critical Risk',
        statusDesc: 'Issues detected in recent scan.',
        alertCount: prev.alertCount + 1,
        alertText: 'Health Threat',
      }));
    }
  };

  const closeCamera = () => {
    Speech.stop();
    setIsSpeaking(false);
    setIsScanning(false);
    setScanResult(null);
    setCapturedImage(null);
    setIsProcessing(false);
  };

  // Fetch nearby disease alerts
  const fetchNearbyAlerts = async () => {
    try {
      setLoadingAlerts(true);
      setShowAlertsModal(true);

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };

      if (user?.token) {
        headers['Authorization'] = `Bearer ${user.token}`;
      }

      const response = await fetch(API_ENDPOINTS.sosDiseaseAlerts.getAlerts30d, {
        method: 'GET',
        headers,
      });

      const data = await response.json();

      if (data.success && data.data?.alerts) {
        // Filter out alerts from the current logged-in user
        const filteredAlerts = data.data.alerts.filter((alert: any) => {
          return alert.user_id !== user?.id;
        });
        setAlerts(filteredAlerts);
      } else {
        setAlerts([]);
        Alert.alert('Error', data.message || 'Failed to fetch alerts');
      }
    } catch (error: any) {
      console.error('Error fetching alerts:', error);
      setAlerts([]);
      Alert.alert('Error', 'Failed to load nearby disease alerts');
    } finally {
      setLoadingAlerts(false);
    }
  };

  // Fetch my disease alerts
  const fetchMyAlerts = async () => {
    try {
      setLoadingMyAlerts(true);
      setShowMyAlertsModal(true);

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };

      if (user?.token) {
        headers['Authorization'] = `Bearer ${user.token}`;
      }

      const response = await fetch(API_ENDPOINTS.sosDiseaseAlerts.getAlerts30d, {
        method: 'GET',
        headers,
      });

      const data = await response.json();

      if (data.success && data.data?.alerts) {
        // Filter to show only alerts from the current logged-in user
        const myFilteredAlerts = data.data.alerts.filter((alert: any) => {
          return alert.user_id === user?.id;
        });
        setMyAlerts(myFilteredAlerts);
      } else {
        setMyAlerts([]);
        Alert.alert('Error', data.message || 'Failed to fetch alerts');
      }
    } catch (error: any) {
      console.error('Error fetching my alerts:', error);
      setMyAlerts([]);
      Alert.alert('Error', 'Failed to load my disease alerts');
    } finally {
      setLoadingMyAlerts(false);
    }
  };


  // --- Render ---

  const renderCameraView = () => (
    <View style={styles.cameraContainer}>
      <StatusBar barStyle="light-content" backgroundColor="#000" />
      
      {/* 1. LAYER 1: Image or Live Camera */}
      {capturedImage ? (
        <Image 
          source={{ uri: capturedImage }} 
          style={[StyleSheet.absoluteFill, { backgroundColor: '#000' }]} 
          blurRadius={20} // Heavy blur for background
          resizeMode="cover"
        />
      ) : (
        <CameraView style={StyleSheet.absoluteFill} ref={cameraRef} facing="back" />
      )}
        
      <View style={styles.cameraOverlay}>
        
        {/* Top Bar */}
        <View style={styles.cameraHeader}>
          <TouchableOpacity onPress={closeCamera} style={styles.closeButton}>
            <X color="#FFF" size={24} />
          </TouchableOpacity>
          <View style={styles.cameraTag}>
            <Text style={styles.cameraTagText}>
              {isProcessing ? 'AI PROCESSING' : 'AI DIAGNOSIS MODE'}
            </Text>
          </View>
          <View style={{width: 40}} /> 
        </View>

        {/* Center Guide & Animation */}
        <View style={styles.cameraCenter}>
          <View style={styles.scanFrame}>
            <View style={[styles.corner, styles.tl]} />
            <View style={[styles.corner, styles.tr]} />
            <View style={[styles.corner, styles.bl]} />
            <View style={[styles.corner, styles.br]} />
            
            {/* SCANNER LINE ANIMATION */}
            {isProcessing && (
              <Animated.View style={[styles.scannerLine, animatedScanLineStyle]}>
                 <LinearGradient
                  colors={['rgba(37, 99, 235, 0)', 'rgba(37, 99, 235, 1)', 'rgba(37, 99, 235, 0)']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={{ flex: 1 }}
                />
              </Animated.View>
            )}

            {/* PROCESSING STEPS TEXT INSIDE FRAME */}
            {isProcessing && (
              <View style={styles.processingCenter}>
                <ActivityIndicator size="large" color={COLORS.primary} />
              </View>
            )}
          </View>
          
          {/* DYNAMIC PROCESSING TEXT */}
          <View style={{height: 40, marginTop: 24, alignItems: 'center'}}>
             {isProcessing ? (
                <Animated.Text entering={FadeInDown.springify()} key={processText} style={styles.dynamicProcessText}>
                  {processText}
                </Animated.Text>
             ) : (
                <Text style={styles.instructionText}>Align animal within the frame</Text>
             )}
          </View>
        </View>

        {/* Bottom Controls */}
        <View style={styles.cameraFooter}>
          {!isProcessing && !scanResult && (
            <TouchableOpacity onPress={handleCapture} style={styles.captureBtnOuter}>
              <View style={styles.captureBtnInner} />
            </TouchableOpacity>
          )}
        </View>

      </View>

      {/* Result Bottom Sheet */}
      {scanResult && (
        <View style={styles.resultOverlay}>
          <Animated.View entering={SlideInDown.springify()} style={styles.resultCard}>
            
            <View style={styles.resultHeader}>
              <View style={[styles.iconBox, { 
                backgroundColor: scanResult.label.toLowerCase().includes('healthy') ? COLORS.successLight : COLORS.dangerLight 
              }]}>
                 {scanResult.label.toLowerCase().includes('healthy') ? (
                    <ShieldCheck size={28} color={COLORS.success} />
                 ) : (
                    <AlertTriangle size={28} color={COLORS.danger} />
                 )}
              </View>
              <View style={{flex: 1, marginLeft: 16}}>
                <Text style={styles.resultLabel}>{scanResult.label}</Text>
                <Text style={styles.resultConf}>Confidence: {scanResult.confidence}%</Text>
              </View>
              <TouchableOpacity onPress={closeCamera} style={styles.resultCloseBtn}>
                <X size={20} color={COLORS.textSub} />
              </TouchableOpacity>
            </View>

            <View style={styles.divider} />

            <View style={styles.resultTitleRow}>
              <Text style={styles.resultTextTitle}>Analysis Report:</Text>
              <TouchableOpacity 
                onPress={handleManualSpeechToggle} 
                style={[styles.speakButton, isSpeaking && styles.speakButtonActive]}
              >
                {isSpeaking ? (
                  <>
                    <Square size={14} color={COLORS.primary} fill={COLORS.primary} />
                    <Text style={styles.speakText}>Stop</Text>
                  </>
                ) : (
                  <>
                    <Volume2 size={16} color={COLORS.textSub} />
                    <Text style={styles.speakTextInactive}>Listen (Hindi)</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>

            <ScrollView style={{maxHeight: 120}}>
              <Text style={styles.resultTextBody}>{scanResult.text}</Text>
            </ScrollView>

            <View style={styles.resultActions}>
              <TouchableOpacity onPress={() => {
                  Speech.stop();
                  setIsSpeaking(false);
                  setScanResult(null);
                  setCapturedImage(null);
                }} 
                style={styles.retryBtn}
              >
                <RefreshCw size={20} color={COLORS.textSub} />
                <Text style={styles.retryText}>Retake</Text>
              </TouchableOpacity>
              
              <TouchableOpacity onPress={closeCamera} style={styles.saveBtn}>
                <Text style={styles.saveBtnText}>Save to Log</Text>
                <ChevronRight size={20} color="#FFF" />
              </TouchableOpacity>
            </View>

          </Animated.View>
        </View>
      )}
    </View>
  );

  // --- Main Dashboard Render ---
  if (isScanning) {
    return renderCameraView();
  }

  const statusColor = isHealthy ? COLORS.success : COLORS.danger;
  const statusBg = isHealthy ? COLORS.successLight : COLORS.dangerLight;

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
      
      <View style={styles.header}>
        <View>
          <Text style={styles.dateText}>{farmData.date}</Text>
          <Text style={styles.greetingText}>{farmData.greeting}</Text>
        </View>
        <TouchableOpacity style={styles.profileButton}>
          <Text style={styles.profileInitial}>JD</Text>
        </TouchableOpacity>
      </View>

      <Animated.ScrollView 
        showsVerticalScrollIndicator={false} 
        contentContainerStyle={styles.scrollContent} 
        scrollEventThrottle={16}
        onScroll={scrollHandler}
      >
        
        <BouncyCard delay={100} style={styles.heroContainer}>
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
                {farmData.label}<Text style={styles.heroScoreSmall}></Text>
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

        <View style={styles.gridContainer}>
          <View style={styles.gridRow}>
            
            <Animated.View entering={FadeInUp.delay(200).springify()} style={styles.scanContainer}>
              <TouchableOpacity 
                activeOpacity={0.9} 
                onPress={handleStartScan} 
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

            <View style={styles.sideStats}>
              <BouncyCard delay={300} style={{ flex: 1 }}>
                <TouchableOpacity 
                  activeOpacity={0.9}
                  onPress={() => router.push('/disease-report')}
                  style={[styles.reportDiseaseCard]}
                >
                  <View style={[styles.miniIcon, { backgroundColor: '#FEE2E2' }]}>
                    <AlertTriangle size={24} color={COLORS.danger} />
                  </View>
                  <View style={styles.alertContent}>
                    <Text style={[styles.reportDiseaseTitle]}>
                      Report Disease
                    </Text>
                    <Text style={styles.reportDiseaseSubtitle}>
                      Alert System
                    </Text>
                  </View>
                </TouchableOpacity>
              </BouncyCard>
            </View>
            
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Today's Schedule</Text>
          <TouchableOpacity>
            <Text style={styles.sectionLink}>View All</Text>
          </TouchableOpacity>
        </View>

        <TimelineDemo scrollY={scrollY}/>

        {/* View Nearby Disease Alerts Card */}
        <Animated.View entering={FadeInUp.delay(400).springify()} style={{ marginHorizontal: 24, marginTop: 24, marginBottom: 24 }}>
          <BouncyCard delay={500}>
            <TouchableOpacity 
              activeOpacity={0.9}
              onPress={fetchNearbyAlerts}
              style={styles.alertsCard}
            >
              <View style={styles.alertsCardContent}>
                <View style={[styles.miniIcon, { backgroundColor: '#FEF2F2' }]}>
                  <AlertTriangle size={24} color={COLORS.danger} />
                </View>
                <View style={styles.alertsCardText}>
                  <Text style={styles.alertsCardTitle}>View Nearby Disease Alerts</Text>
                  <Text style={styles.alertsCardSubtitle}>Check alerts within 30 days</Text>
                </View>
                <ChevronRight size={20} color={COLORS.textSub} />
              </View>
            </TouchableOpacity>
          </BouncyCard>
        </Animated.View>

        {/* Alerts Reported By Me Card */}
        <Animated.View entering={FadeInUp.delay(500).springify()} style={{ marginHorizontal: 24, marginTop: 0, marginBottom: 24 }}>
          <BouncyCard delay={600}>
            <TouchableOpacity 
              activeOpacity={0.9}
              onPress={fetchMyAlerts}
              style={styles.alertsCard}
            >
              <View style={styles.alertsCardContent}>
                <View style={[styles.miniIcon, { backgroundColor: '#DBEAFE' }]}>
                  <FileText size={24} color={COLORS.primary} />
                </View>
                <View style={styles.alertsCardText}>
                  <Text style={styles.alertsCardTitle}>Alerts Reported By Me</Text>
                  <Text style={styles.alertsCardSubtitle}>View your reported alerts</Text>
                </View>
                <ChevronRight size={20} color={COLORS.textSub} />
              </View>
            </TouchableOpacity>
          </BouncyCard>
        </Animated.View>
      </Animated.ScrollView>

      {/* Disease Alerts Modal */}
      {showAlertsModal && (
        <View style={styles.modalOverlay}>
          <Animated.View entering={SlideInDown.springify()} style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Nearby Disease Alerts</Text>
              <TouchableOpacity 
                onPress={() => {
                  setShowAlertsModal(false);
                  setAlerts([]);
                }}
                style={styles.modalCloseButton}
              >
                <X size={24} color={COLORS.textMain} />
              </TouchableOpacity>
            </View>

            {loadingAlerts ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={COLORS.primary} />
                <Text style={styles.loadingText}>Loading alerts...</Text>
              </View>
            ) : alerts.length === 0 ? (
              <View style={styles.emptyContainer}>
                <AlertCircle size={48} color={COLORS.textSub} />
                <Text style={styles.emptyTitle}>No Alerts Found</Text>
                <Text style={styles.emptyText}>No disease alerts found in your area within the last 30 days.</Text>
              </View>
            ) : (
              <ScrollView style={styles.alertsList} showsVerticalScrollIndicator={false}>
                {alerts.map((alert, index) => {
                  const severityColor = alert.severity === 'critical' ? '#DC2626' : 
                                       alert.severity === 'high' ? '#EF4444' : 
                                       alert.severity === 'medium' ? '#F59E0B' : '#10B981';
                  const severityBg = alert.severity === 'critical' ? '#FEE2E2' : 
                                    alert.severity === 'high' ? '#FEE2E2' : 
                                    alert.severity === 'medium' ? '#FEF3C7' : '#ECFDF5';
                  
                  const reportedDate = new Date(alert.reported_date);
                  const daysAgo = alert.days_back_from_current || 0;
                  
                  return (
                    <View key={index} style={[styles.alertItem, { borderLeftColor: severityColor }]}>
                      <View style={styles.alertItemHeader}>
                        <View style={[styles.severityBadge, { backgroundColor: severityBg }]}>
                          <View style={[styles.severityDot, { backgroundColor: severityColor }]} />
                          <Text style={[styles.severityText, { color: severityColor }]}>
                            {alert.severity.toUpperCase()}
                          </Text>
                        </View>
                        {alert.is_within_7km === 'yes' && (
                          <View style={styles.nearbyBadge}>
                            <Text style={styles.nearbyText}>Within 7km</Text>
                          </View>
                        )}
                      </View>
                      
                      <Text style={styles.alertDisease}>{alert.problem_reported}</Text>
                      
                      <View style={styles.alertDetails}>
                        <View style={styles.alertDetailRow}>
                          <Text style={styles.alertDetailLabel}>Farm Type:</Text>
                          <Text style={styles.alertDetailValue}>{alert.farm_type}</Text>
                        </View>
                        <View style={styles.alertDetailRow}>
                          <Text style={styles.alertDetailLabel}>Distance:</Text>
                          <Text style={styles.alertDetailValue}>
                            {alert.distance_calculated_haversine?.toFixed(2) || '0'} km
                          </Text>
                        </View>
                        <View style={styles.alertDetailRow}>
                          <Text style={styles.alertDetailLabel}>Pincode:</Text>
                          <Text style={styles.alertDetailValue}>{alert.pincode}</Text>
                        </View>
                        <View style={styles.alertDetailRow}>
                          <Text style={styles.alertDetailLabel}>Reported:</Text>
                          <Text style={styles.alertDetailValue}>
                            {daysAgo === 0 ? 'Today' : `${daysAgo} day${daysAgo > 1 ? 's' : ''} ago`}
                          </Text>
                        </View>
                      </View>
                      
                      <Text style={styles.alertDate}>
                        {reportedDate.toLocaleDateString('en-US', { 
                          month: 'short', 
                          day: 'numeric', 
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </Text>
                    </View>
                  );
                })}
              </ScrollView>
            )}
          </Animated.View>
        </View>
      )}

      {/* My Disease Alerts Modal */}
      {showMyAlertsModal && (
        <View style={styles.modalOverlay}>
          <Animated.View entering={SlideInDown.springify()} style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Alerts Reported By Me</Text>
              <TouchableOpacity 
                onPress={() => {
                  setShowMyAlertsModal(false);
                  setMyAlerts([]);
                }}
                style={styles.modalCloseButton}
              >
                <X size={24} color={COLORS.textMain} />
              </TouchableOpacity>
            </View>

            {loadingMyAlerts ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={COLORS.primary} />
                <Text style={styles.loadingText}>Loading alerts...</Text>
              </View>
            ) : myAlerts.length === 0 ? (
              <View style={styles.emptyContainer}>
                <AlertCircle size={48} color={COLORS.textSub} />
                <Text style={styles.emptyTitle}>No Alerts Found</Text>
                <Text style={styles.emptyText}>You haven't reported any disease alerts yet.</Text>
              </View>
            ) : (
              <ScrollView style={styles.alertsList} showsVerticalScrollIndicator={false}>
                {myAlerts.map((alert, index) => {
                  const severityColor = alert.severity === 'critical' ? '#DC2626' : 
                                       alert.severity === 'high' ? '#EF4444' : 
                                       alert.severity === 'medium' ? '#F59E0B' : '#10B981';
                  const severityBg = alert.severity === 'critical' ? '#FEE2E2' : 
                                    alert.severity === 'high' ? '#FEE2E2' : 
                                    alert.severity === 'medium' ? '#FEF3C7' : '#ECFDF5';
                  
                  const reportedDate = new Date(alert.reported_date);
                  const daysAgo = alert.days_back_from_current || 0;
                  
                  return (
                    <View key={index} style={[styles.alertItem, { borderLeftColor: severityColor }]}>
                      <View style={styles.alertItemHeader}>
                        <View style={[styles.severityBadge, { backgroundColor: severityBg }]}>
                          <View style={[styles.severityDot, { backgroundColor: severityColor }]} />
                          <Text style={[styles.severityText, { color: severityColor }]}>
                            {alert.severity.toUpperCase()}
                          </Text>
                        </View>
                        {alert.is_within_7km === 'yes' && (
                          <View style={styles.nearbyBadge}>
                            <Text style={styles.nearbyText}>Within 7km</Text>
                          </View>
                        )}
                      </View>
                      
                      <Text style={styles.alertDisease}>{alert.problem_reported}</Text>
                      
                      <View style={styles.alertDetails}>
                        <View style={styles.alertDetailRow}>
                          <Text style={styles.alertDetailLabel}>Farm Type:</Text>
                          <Text style={styles.alertDetailValue}>{alert.farm_type}</Text>
                        </View>
                        <View style={styles.alertDetailRow}>
                          <Text style={styles.alertDetailLabel}>Distance:</Text>
                          <Text style={styles.alertDetailValue}>
                            {alert.distance_calculated_haversine?.toFixed(2) || '0'} km
                          </Text>
                        </View>
                        <View style={styles.alertDetailRow}>
                          <Text style={styles.alertDetailLabel}>Pincode:</Text>
                          <Text style={styles.alertDetailValue}>{alert.pincode}</Text>
                        </View>
                        <View style={styles.alertDetailRow}>
                          <Text style={styles.alertDetailLabel}>Reported:</Text>
                          <Text style={styles.alertDetailValue}>
                            {daysAgo === 0 ? 'Today' : `${daysAgo} day${daysAgo > 1 ? 's' : ''} ago`}
                          </Text>
                        </View>
                      </View>
                      
                      <Text style={styles.alertDate}>
                        {reportedDate.toLocaleDateString('en-US', { 
                          month: 'short', 
                          day: 'numeric', 
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </Text>
                    </View>
                  );
                })}
              </ScrollView>
            )}
          </Animated.View>
        </View>
      )}

    </View>
  );
}

const styles = StyleSheet.create({
  // --- Basic Layout ---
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
    flex: 1,
  },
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
  gridContainer: {
    paddingHorizontal: 24,
    marginBottom: 32,
  },
  gridRow: {
    flexDirection: 'row',
    gap: 16,
    height: 180, 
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
  sideStats: {
    flex: 1,
  },
  alertCard: {
    flex: 1,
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
  reportDiseaseCard: {
    flex: 1,
    padding: 20,
    justifyContent: 'space-between',
    borderRadius: 24,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FEE2E2',
  },
  reportDiseaseTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.danger,
    marginBottom: 4,
  },
  reportDiseaseSubtitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#DC2626',
    opacity: 0.8,
  },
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
  cameraContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  cameraOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-between',
  },
  cameraHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 60 : 50,
    paddingHorizontal: 24,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cameraTag: {
    backgroundColor: 'rgba(0,0,0,0.4)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  cameraTagText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },
  cameraCenter: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanFrame: {
    width: SCREEN_WIDTH * 0.75,
    height: SCREEN_WIDTH * 0.75,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    borderRadius: 30,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden', // Ensures scanner line stays inside
  },
  corner: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderColor: '#FFF',
    borderWidth: 4,
  },
  tl: { top: -2, left: -2, borderRightWidth: 0, borderBottomWidth: 0, borderTopLeftRadius: 30 },
  tr: { top: -2, right: -2, borderLeftWidth: 0, borderBottomWidth: 0, borderTopRightRadius: 30 },
  bl: { bottom: -2, left: -2, borderRightWidth: 0, borderTopWidth: 0, borderBottomLeftRadius: 30 },
  br: { bottom: -2, right: -2, borderLeftWidth: 0, borderTopWidth: 0, borderBottomRightRadius: 30 },
  
  processingCenter: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dynamicProcessText: {
    color: COLORS.primary,
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 0.5,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  scannerLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 4, 
    zIndex: 10,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
    elevation: 5,
  },
  instructionText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '500',
    opacity: 0.8,
  },
  cameraFooter: {
    paddingBottom: 50,
    alignItems: 'center',
  },
  captureBtnOuter: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 4,
    borderColor: '#FFF',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  captureBtnInner: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#FFF',
  },
  resultOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  resultCard: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    paddingBottom: 40,
  },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  resultLabel: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.textMain,
  },
  resultConf: {
    fontSize: 14,
    color: COLORS.textSub,
    marginTop: 2,
  },
  resultCloseBtn: {
    padding: 8,
    backgroundColor: COLORS.background,
    borderRadius: 50,
  },
  resultTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  speakButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },
  speakButtonActive: {
    backgroundColor: '#DBEAFE', 
  },
  speakText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  speakTextInactive: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSub,
  },
  resultTextTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textMain,
  },
  resultTextBody: {
    fontSize: 14,
    color: COLORS.textSub,
    lineHeight: 22,
  },
  resultActions: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 24,
  },
  retryBtn: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 16,
    borderRadius: 16,
    backgroundColor: COLORS.background,
    gap: 8,
  },
  retryText: {
    color: COLORS.textMain,
    fontWeight: '600',
  },
  saveBtn: {
    flex: 2,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 16,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    gap: 8,
  },
  saveBtnText: {
    color: '#FFF',
    fontWeight: '700',
  },
  // Disease Alerts Card Styles
  alertsCard: {
    padding: 20,
    borderRadius: 24,
  },
  alertsCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  alertsCardText: {
    flex: 1,
  },
  alertsCardTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textMain,
    marginBottom: 4,
  },
  alertsCardSubtitle: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSub,
  },
  // Modal Styles
  modalOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
    zIndex: 1000,
  },
  modalContainer: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    maxHeight: '90%',
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.textMain,
  },
  modalCloseButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: COLORS.background,
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textSub,
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textMain,
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.textSub,
    textAlign: 'center',
    lineHeight: 20,
  },
  alertsList: {
    padding: 24,
    maxHeight: 600,
  },
  alertItem: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  alertItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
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
  nearbyBadge: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  nearbyText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#2563EB',
  },
  alertDisease: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textMain,
    marginBottom: 12,
  },
  alertDetails: {
    gap: 8,
    marginBottom: 12,
  },
  alertDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  alertDetailLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSub,
  },
  alertDetailValue: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textMain,
  },
  alertDate: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSub,
    marginTop: 4,
  },
  modalPrimaryButton: {
    marginTop: 8,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  modalPrimaryButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '800',
  },
});