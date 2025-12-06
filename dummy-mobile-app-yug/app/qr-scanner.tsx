import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  Alert,
  StatusBar,
  Platform,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useAuth } from '@/context/AuthContext';
import { API_BASE_URL } from '@/lib/config';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withRepeat,
  withSequence,
  withTiming,
  interpolate,
  Easing,
} from 'react-native-reanimated';
import { X, ScanLine, CheckCircle, AlertCircle } from 'lucide-react-native';

const { width, height } = Dimensions.get('window');
const SCAN_AREA_SIZE = width * 0.7;

export default function QRScannerScreen() {
  const { user } = useAuth();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [scanResult, setScanResult] = useState<any>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const cameraRef = useRef<any>(null);

  // Animation values - MUST be called before any conditional returns
  const scanLineY = useSharedValue(0);
  const scanLineOpacity = useSharedValue(1);
  const cornerScale = useSharedValue(1);
  const successScale = useSharedValue(0);
  const pulseScale = useSharedValue(1);

  // Animated styles - MUST be called before any conditional returns
  const scanLineStyle = useAnimatedStyle(() => {
    return {
      transform: [{ translateY: scanLineY.value }],
      opacity: scanLineOpacity.value,
    };
  });

  const cornerStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: cornerScale.value }],
    };
  });

  const successStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: successScale.value }],
    };
  });

  const pulseStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: pulseScale.value }],
    };
  });

  useEffect(() => {
    if (!scanned && permission?.granted) {
      // Animate scan line
      scanLineY.value = withRepeat(
        withSequence(
          withTiming(SCAN_AREA_SIZE, {
            duration: 2000,
            easing: Easing.inOut(Easing.ease),
          }),
          withTiming(0, {
            duration: 2000,
            easing: Easing.inOut(Easing.ease),
          })
        ),
        -1,
        false
      );

      // Pulse animation for corners
      cornerScale.value = withRepeat(
        withSequence(
          withTiming(1.1, { duration: 1000 }),
          withTiming(1, { duration: 1000 })
        ),
        -1,
        false
      );

      // Pulse animation for scan area
      pulseScale.value = withRepeat(
        withSequence(
          withTiming(1.05, { duration: 1500 }),
          withTiming(1, { duration: 1500 })
        ),
        -1,
        false
      );
    }
  }, [permission?.granted, scanned]);

  if (!permission) {
    return (
      <View style={styles.container}>
        <Text style={styles.text}>Requesting camera permission...</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <LinearGradient
          colors={['#1e3a8a', '#3b82f6', '#60a5fa']}
          style={styles.gradientContainer}
        >
          <View style={styles.permissionContainer}>
            <ScanLine size={64} color="#ffffff" />
            <Text style={styles.permissionTitle}>Camera Permission Required</Text>
            <Text style={styles.permissionText}>
              We need access to your camera to scan QR codes
            </Text>
            <TouchableOpacity
              style={styles.permissionButton}
              onPress={requestPermission}
            >
              <Text style={styles.permissionButtonText}>Grant Permission</Text>
            </TouchableOpacity>
          </View>
        </LinearGradient>
      </View>
    );
  }

  const handleBarCodeScanned = async ({ type, data }: { type: string; data: string }) => {
    if (scanned || isProcessing) return;

    setScanned(true);
    setIsProcessing(true);
    scanLineY.value = withTiming(0, { duration: 300 });
    scanLineOpacity.value = withTiming(0, { duration: 300 });

    // Haptic feedback
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    try {
      let qrData: any;
      
      // Check if data is a URL (from profile QR code)
      if (data.startsWith('http://') || data.startsWith('https://')) {
        try {
          const url = new URL(data);
          const dataParam = url.searchParams.get('data');
          if (dataParam) {
            // Decode and parse the data parameter
            qrData = JSON.parse(decodeURIComponent(dataParam));
          } else {
            throw new Error('No data parameter in URL');
          }
        } catch (urlError) {
          throw new Error('Invalid QR code URL format');
        }
      } else {
        // Try to parse as direct JSON
        qrData = JSON.parse(data);
      }

      // Validate required fields
      if (!qrData.role || !qrData.name || !qrData.userId) {
        throw new Error('Missing required QR code data');
      }

      setScanResult(qrData);

      // Success animation
      successScale.value = withSpring(1, {
        damping: 10,
        stiffness: 100,
      });

      // Format QR code data as a readable English sentence
      const formattedDate = new Date(qrData.enteredAt).toLocaleString();
      const qrCodeValue = `${qrData.name} with user id ${qrData.userId} with the role of ${qrData.role} Entered at ${formattedDate} with a purpose of ${qrData.purpose}`;
      console.log('QR Code Value:', qrCodeValue);
      // Call API to create activity log
      try {
        if (!user?.token) {
          throw new Error('User not authenticated. Please login again.');
        }

        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.token}`,
        };

        const requestBody = {
          activity_type: 'visitor_entry',
          value: qrCodeValue,
        };

        console.log('Making API request to:', `${API_BASE_URL}/activity/create`);
        console.log('Request headers:', JSON.stringify(headers, null, 2));
        console.log('Request body:', JSON.stringify(requestBody, null, 2));

        const response = await fetch(`${API_BASE_URL}/activity/create`, {
          method: 'POST',
          headers,
          body: JSON.stringify(requestBody),
        });

        let apiData;
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          apiData = await response.json();
        } else {
          const textData = await response.text();
          console.error('Non-JSON response:', textData);
          apiData = { message: textData || 'Unknown error' };
        }
        
        if (!response.ok) {
          console.error('API Error Status:', response.status);
          console.error('API Error Response:', apiData);
          throw new Error(apiData.message || apiData.error || `Server returned ${response.status}`);
        } else {
          console.log('Activity logged successfully:', apiData);
        }
      } catch (apiError: any) {
        console.error('Failed to create activity log:', apiError);
        // Show error to user but don't block the QR scan success
        Alert.alert(
          'Activity Log Error',
          `QR code scanned successfully, but failed to log activity: ${apiError.message || 'Unknown error'}`,
          [{ text: 'OK' }]
        );
      }

      // Show success feedback
      setTimeout(() => {
        Alert.alert(
          'QR Code Scanned Successfully!',
          `Role: ${qrData.role}\nName: ${qrData.name}\nPurpose: ${qrData.purpose}\n\nVisitor entry logged.`,
          [
            {
              text: 'Done',
              onPress: () => {
                router.back();
              },
            },
            {
              text: 'Scan Again',
              style: 'cancel',
              onPress: () => {
                setScanned(false);
                setScanResult(null);
                setIsProcessing(false);
                scanLineOpacity.value = withTiming(1, { duration: 300 });
                scanLineY.value = withTiming(0, { duration: 0 });
              },
            },
          ]
        );
      }, 500);
    } catch (error) {
      // Invalid QR code
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      console.error('QR Code parsing error:', error);
      Alert.alert(
        'Invalid QR Code',
        'The scanned QR code does not contain valid data. Please scan a valid visitor QR code.',
        [
          {
            text: 'Try Again',
            onPress: () => {
              setScanned(false);
              setScanResult(null);
              setIsProcessing(false);
              scanLineOpacity.value = withTiming(1, { duration: 300 });
              scanLineY.value = withTiming(0, { duration: 0 });
            },
          },
        ]
      );
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient
        colors={['#0f172a', '#1e293b', '#334155']}
        style={styles.gradientContainer}
      >
        <CameraView
          ref={cameraRef}
          style={styles.camera}
          facing="back"
          onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
          barcodeScannerSettings={{
            barcodeTypes: ['qr'],
          }}
          enableTorch={false}
        >
          {/* Overlay */}
          <View style={styles.overlay}>
            {/* Top bar */}
            <View style={styles.topBar}>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => router.back()}
              >
                <X size={24} color="#ffffff" />
              </TouchableOpacity>
              <Text style={styles.title}>Scan QR Code</Text>
              <View style={styles.placeholder} />
            </View>

            {/* Scan area */}
            <View style={styles.scanAreaContainer}>
              <View style={styles.scanArea}>
                {/* Corner animations */}
                <Animated.View style={[styles.corner, styles.topLeft, cornerStyle]}>
                  <View style={[styles.cornerLine, styles.cornerLineTop]} />
                  <View style={[styles.cornerLine, styles.cornerLineLeft]} />
                </Animated.View>
                <Animated.View style={[styles.corner, styles.topRight, cornerStyle]}>
                  <View style={[styles.cornerLine, styles.cornerLineTop]} />
                  <View style={[styles.cornerLine, styles.cornerLineRight]} />
                </Animated.View>
                <Animated.View style={[styles.corner, styles.bottomLeft, cornerStyle]}>
                  <View style={[styles.cornerLine, styles.cornerLineBottom]} />
                  <View style={[styles.cornerLine, styles.cornerLineLeft]} />
                </Animated.View>
                <Animated.View style={[styles.corner, styles.bottomRight, cornerStyle]}>
                  <View style={[styles.cornerLine, styles.cornerLineBottom]} />
                  <View style={[styles.cornerLine, styles.cornerLineRight]} />
                </Animated.View>

                {/* Scanning line */}
                {!scanned && (
                  <Animated.View style={[styles.scanLine, scanLineStyle]}>
                    <LinearGradient
                      colors={['transparent', '#00ff88', 'transparent']}
                      style={styles.scanLineGradient}
                    />
                  </Animated.View>
                )}

                {/* Pulse effect */}
                <Animated.View style={[styles.pulseRing, pulseStyle]} />

                {/* Success indicator */}
                {scanResult && (
                  <Animated.View style={[styles.successIndicator, successStyle]}>
                    <CheckCircle size={80} color="#00ff88" />
                  </Animated.View>
                )}
              </View>

              <Text style={styles.instructionText}>
                Position the QR code within the frame
              </Text>
            </View>

            {/* Bottom info */}
            <View style={styles.bottomInfo}>
              <View style={styles.infoCard}>
                <ScanLine size={20} color="#60a5fa" />
                <Text style={styles.infoText}>
                  {scanned ? 'QR Code scanned successfully!' : 'Align QR code to scan'}
                </Text>
              </View>
            </View>
          </View>
        </CameraView>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradientContainer: {
    flex: 1,
  },
  camera: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'ios' ? 50 : 20,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#ffffff',
  },
  placeholder: {
    width: 40,
  },
  scanAreaContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  scanArea: {
    width: SCAN_AREA_SIZE,
    height: SCAN_AREA_SIZE,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  corner: {
    position: 'absolute',
    width: 30,
    height: 30,
  },
  topLeft: {
    top: 0,
    left: 0,
  },
  topRight: {
    top: 0,
    right: 0,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
  },
  cornerLine: {
    position: 'absolute',
    backgroundColor: '#00ff88',
    shadowColor: '#00ff88',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 8,
    elevation: 8,
  },
  cornerLineTop: {
    top: 0,
    left: 0,
    width: 30,
    height: 3,
  },
  cornerLineBottom: {
    bottom: 0,
    left: 0,
    width: 30,
    height: 3,
  },
  cornerLineLeft: {
    top: 0,
    left: 0,
    width: 3,
    height: 30,
  },
  cornerLineRight: {
    top: 0,
    right: 0,
    width: 3,
    height: 30,
  },
  scanLine: {
    position: 'absolute',
    width: SCAN_AREA_SIZE,
    height: 2,
    left: 0,
  },
  scanLineGradient: {
    width: '100%',
    height: '100%',
  },
  pulseRing: {
    position: 'absolute',
    width: SCAN_AREA_SIZE,
    height: SCAN_AREA_SIZE,
    borderRadius: SCAN_AREA_SIZE / 2,
    borderWidth: 2,
    borderColor: 'rgba(0, 255, 136, 0.3)',
  },
  successIndicator: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
  },
  instructionText: {
    marginTop: 30,
    fontSize: 16,
    color: '#ffffff',
    textAlign: 'center',
    fontWeight: '500',
  },
  bottomInfo: {
    paddingBottom: 40,
    paddingHorizontal: 20,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(96, 165, 250, 0.2)',
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: '#ffffff',
    fontWeight: '500',
  },
  text: {
    fontSize: 16,
    color: '#ffffff',
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  permissionTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#ffffff',
    marginTop: 24,
    marginBottom: 12,
    textAlign: 'center',
  },
  permissionText: {
    fontSize: 16,
    color: '#e0e7ff',
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 24,
  },
  permissionButton: {
    backgroundColor: '#ffffff',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  permissionButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2563eb',
  },
});

