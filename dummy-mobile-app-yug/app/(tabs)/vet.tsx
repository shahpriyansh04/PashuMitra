import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
  Alert,
  Dimensions,
  NativeModules,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { LinearGradient } from 'expo-linear-gradient';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useFonts } from 'expo-font';
import Constants from 'expo-constants';
// Conditional camera permissions (may not work in Expo Go)
let useCameraPermissions: any = () => [null, () => { }];
let useMicrophonePermissions: any = () => [null, () => { }];
try {
  const cameraModule = require('expo-camera');
  useCameraPermissions = cameraModule.useCameraPermissions;
  useMicrophonePermissions = cameraModule.useMicrophonePermissions;
} catch (e) {
  console.warn('Camera permissions not available in Expo Go');
}
import {
  Stethoscope,
  MapPin,
  Phone,
  Video,
  Send,
  Star,
  Sparkles,
  MessageCircle,
  AlertCircle,
} from 'lucide-react-native';
import { useRouter } from 'expo-router';
// Lazy import 100ms to avoid crash in Expo Go (requires development build)
// Only load when actually needed, not at module load time
// Cache the result to avoid multiple require attempts
let hmsPrebuiltCache: any = undefined;

const getHMSPrebuilt = (): any => {
  // Return cached result if we've already tried
  if (hmsPrebuiltCache !== undefined) {
    return hmsPrebuiltCache;
  }

  // Check if we're in Expo Go - 100ms doesn't work there
  // executionEnvironment can be: 'storeClient' (Expo Go), 'standalone' (production), or undefined (dev build)
  if (Constants.executionEnvironment === 'storeClient') {
    hmsPrebuiltCache = null;
    return null;
  }

  // Check if native module is available before requiring JS wrapper
  // The native module name for 100ms is typically 'RNHMSRoomKitModule' or similar
  const nativeModuleNames = Object.keys(NativeModules);
  const hasHMSNativeModule = nativeModuleNames.some(name =>
    name.includes('HMS') || name.includes('100ms')
  );

  if (!hasHMSNativeModule) {
    console.warn('100ms native module not found. Make sure you have run: cd ios && pod install && cd ..');
    hmsPrebuiltCache = null;
    return null;
  }

  try {
    const hmsModule = require('@100mslive/react-native-room-kit');
    // Verify HMSPrebuilt exists before caching
    if (hmsModule && hmsModule.HMSPrebuilt) {
      hmsPrebuiltCache = hmsModule.HMSPrebuilt;
      return hmsPrebuiltCache;
    } else {
      console.warn('100ms HMSPrebuilt component not found in module');
      hmsPrebuiltCache = null;
      return null;
    }
  } catch (e: any) {
    // Catch any errors including NativeEventEmitter errors
    console.warn('Failed to load 100ms module:', e?.message || 'Unknown error');
    hmsPrebuiltCache = null;
    return null;
  }
};
import { useAuth } from '@/context/AuthContext';
import { API_ENDPOINTS } from '@/lib/config';
import { ActivityIndicator } from 'react-native';

const { width } = Dimensions.get('window');

// TODO: Get pincode from database/context
const pincode = '682001'; // Random pincode for now, will come from database

interface VetData {
  _id: string;
  name: string;
  lName?: string;
  email: string;
  contactNumber?: string;
  address?: string | null;
  city?: string | null;
  role: string;
  createdAt: string;
}

interface VetDisplay {
  id: string;
  name: string;
  specialty: string;
  location: string;
  distance: string;
  available: boolean;
  rating: number;
  roomCode: string;
  contactNumber?: string;
}

export default function VetScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [showVideoConference, setShowVideoConference] = useState(false);
  const [selectedRoomCode, setSelectedRoomCode] = useState<string | null>(null);
  const [mapError, setMapError] = useState(false);
  const [mapLoading, setMapLoading] = useState(true);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [webViewError, setWebViewError] = useState<string | null>(null);
  const [webViewUrl, setWebViewUrl] = useState<string | null>(null);
  const [nearbyVets, setNearbyVets] = useState<VetDisplay[]>([]);
  const [vetsLoading, setVetsLoading] = useState(true);
  const [vetsError, setVetsError] = useState<string | null>(null);

  // Load Inter fonts for 100ms (required by react-native-room-kit)
  const [fontsLoaded, fontError] = useFonts({
    'Inter-Bold': require('../../assets/fonts/Inter_18pt-Bold.ttf'),
    'Inter-Medium': require('../../assets/fonts/Inter_18pt-Medium.ttf'),
    'Inter-Regular': require('../../assets/fonts/Inter_18pt-Regular.ttf'),
    'Inter-SemiBold': require('../../assets/fonts/Inter_18pt-SemiBold.ttf'),
  });

  // Request camera and microphone permissions for 100ms
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [microphonePermission, requestMicrophonePermission] = useMicrophonePermissions();

  // Request permissions when video conference starts
  useEffect(() => {
    if (showVideoConference) {
      if (!cameraPermission?.granted) {
        requestCameraPermission();
      }
      if (!microphonePermission?.granted) {
        requestMicrophonePermission();
      }
    }
  }, [showVideoConference, cameraPermission, microphonePermission, requestCameraPermission, requestMicrophonePermission]);

  // Safety timeout to hide loading overlay after 5 seconds
  useEffect(() => {
    if (mapLoading && !hasLoadedOnce) {
      const timeout = setTimeout(() => {
        setMapLoading(false);
        setHasLoadedOnce(true);
      }, 5000); // Hide loading after 5 seconds max

      return () => clearTimeout(timeout);
    }
  }, [mapLoading, hasLoadedOnce]);

  // Helper function to map API data to display format
  const mapVetData = (vet: VetData): VetDisplay => {
    const fullName = vet.lName ? `${vet.name} ${vet.lName}` : vet.name;
    const displayName = fullName.startsWith('Dr.') ? fullName : `Dr. ${fullName}`;
    
    return {
      id: vet._id,
      name: displayName,
      specialty: 'Veterinarian', // Default since API doesn't provide specialty
      location: vet.city || vet.address || 'Location not specified',
      distance: 'N/A', // Distance calculation would require location services
      available: true, // Default to available
      rating: 4.5, // Default rating since API doesn't provide
      roomCode: 'mmw-qwdc-mex', // Default room code
      contactNumber: vet.contactNumber || undefined,
    };
  };

  // Fetch vets from API
  const fetchVets = useCallback(async () => {
    try {
      setVetsLoading(true);
      setVetsError(null);

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };

      // Add Authorization header if user is authenticated
      if (user?.token) {
        headers['Authorization'] = `Bearer ${user.token}`;
      }

      const response = await fetch(API_ENDPOINTS.vet.getAll, {
        method: 'GET',
        headers,
      });

      const data = await response.json();

      if (data.success && data.data && Array.isArray(data.data)) {
        // Map API response to display format
        const mappedVets: VetDisplay[] = data.data.map(mapVetData);
        setNearbyVets(mappedVets);
      } else {
        throw new Error(data.message || 'Failed to fetch vets');
      }
    } catch (error: any) {
      console.error('Error fetching vets:', error);
      setVetsError(error.message || 'Failed to load veterinarians');
      // Set empty array on error
      setNearbyVets([]);
    } finally {
      setVetsLoading(false);
    }
  }, [user?.token]);

  useEffect(() => {
    fetchVets();
  }, [fetchVets]);

  // Google Maps HTML with iframe - This works better in WebView
  const googleMapsHtml = `
    <!DOCTYPE html>
    <html style="margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden;">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=no, maximum-scale=1.0">
        <style>
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }
          html, body {
            width: 100%;
            height: 100%;
            overflow: hidden;
            position: relative;
          }
          iframe {
            width: 100%;
            height: 100%;
            border: 0;
            display: block;
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
          }
        </style>
      </head>
      <body style="margin: 0; padding: 0; width: 100%; height: 100%;">
        <iframe
          src="https://www.google.com/maps?q=veterinarians+near+${pincode}+India&output=embed&zoom=13"
          frameborder="0"
          style="width: 100%; height: 100%; border: 0;"
          allowfullscreen>
        </iframe>
      </body>
    </html>
  `;

  // Fallback: Direct Google Maps URL (opens in browser)
  const googleMapsDirectUrl = `https://www.google.com/maps/search/veterinarians+near+${pincode}+India`;

  const handlePhoneCall = (vetName: string, contactNumber?: string) => {
    if (!contactNumber) {
      Alert.alert('No Contact Number', `${vetName} does not have a contact number available.`);
      return;
    }

    Alert.alert(
      'Call Veterinarian',
      `Would you like to call ${vetName} at ${contactNumber}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Call',
          onPress: () => {
            Linking.openURL(`tel:${contactNumber}`);
          },
        },
      ]
    );
  };

  const handleVideoCall = (roomCode: string, vetName: string) => {
    setSelectedRoomCode(roomCode);
    setShowVideoConference(true);
  };

  const handleMessage = (vet: VetDisplay) => {
    router.push({
      pathname: `/chat/${vet.id}`,
      params: {
        name: vet.name,
        phone: vet.contactNumber || '',
        location: vet.location,
      },
    });
  };



  const handleEmergencyCall = (number: string, service: string) => {
    Alert.alert(
      'Emergency Service',
      `Call ${service}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Call',
          onPress: () => {
            Linking.openURL(`tel:${number}`);
          },
        },
      ]
    );
  };

  // Show 100ms video conference when video call is initiated
  if (showVideoConference && selectedRoomCode) {
    // Get device IP from Expo manifest URL (e.g., http://192.168.0.101:8081)
    const getWebAppUrl = () => {
      try {
        // Try to get IP from Expo manifest (same IP as Metro bundler)



        // Vite default port is 5173 - change this if your web app runs on a different port
        // Check your terminal where you ran `npm run dev` or `vite` to see the actual port
        const webPort = '5173';
        const url = `http://192.168.0.101:${webPort}/video-conference?code=${selectedRoomCode}`;
        console.log('Loading video conference from:', url);
        console.log('Make sure this URL matches the "Network:" URL in your Vite terminal!');
        return url;
      } catch (e) {
        console.error('Error constructing web app URL:', e);
        // Fallback
        return `http://192.168.0.101:5173/video-conference?code=${selectedRoomCode}`;
      }
    };

    const webAppUrl = webViewUrl || getWebAppUrl();
    if (!webViewUrl) {
      setWebViewUrl(webAppUrl);
    }

    // Show error if WebView failed to load
    if (webViewError) {
      return (
        <View style={styles.videoConferenceContainer}>
          <View style={styles.errorContainer}>
            <Text style={styles.errorTitle}>Connection Error</Text>
            <Text style={styles.errorMessage}>{webViewError}</Text>
            <Text style={styles.errorUrl}>Trying to connect to:{'\n'}{webAppUrl}</Text>
            <Text style={styles.errorHint}>
              Make sure:{'\n'}
              1. Web app is running (npm run dev in web-frontend){'\n'}
              2. Port matches (currently: 5173){'\n'}
              3. Device and computer are on same network
            </Text>
            <TouchableOpacity
              style={styles.retryButton}
              onPress={() => {
                setWebViewError(null);
                setWebViewUrl(null);
              }}
            >
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => {
                setShowVideoConference(false);
                setSelectedRoomCode(null);
                setWebViewError(null);
                setWebViewUrl(null);
              }}
            >
              <Text style={styles.backButtonText}>Go Back</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    // Always use WebView to load the web app (works everywhere)
    return (
      <View style={styles.videoConferenceContainer}>
        <WebView
          source={{ uri: webAppUrl }}
          style={styles.webView}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          mediaPlaybackRequiresUserAction={false}
          allowsInlineMediaPlayback={true}
          allowsFullscreenVideo={true}
          startInLoadingState={true}
          mixedContentMode="always"
          originWhitelist={['*']}
          allowsBackForwardNavigationGestures={true}
          onError={(syntheticEvent) => {
            const { nativeEvent } = syntheticEvent;
            console.warn('WebView error: ', nativeEvent);
            const errorMsg = nativeEvent.description || 'Unknown error';
            const errorCode = nativeEvent.code || '';
            setWebViewError(`Could not connect to server.\n\nError Code: ${errorCode}\nError: ${errorMsg}`);
          }}
          onHttpError={(syntheticEvent) => {
            const { nativeEvent } = syntheticEvent;
            console.warn('WebView HTTP error: ', nativeEvent);
            setWebViewError(`HTTP Error ${nativeEvent.statusCode}: ${nativeEvent.description || 'Server error'}`);
          }}
          onLoadStart={() => {
            // Clear previous errors when starting to load
            setWebViewError(null);
          }}
          onLoadEnd={() => {
            // Clear error on successful load
            setWebViewError(null);
          }}
          onShouldStartLoadWithRequest={(request) => {
            // Allow navigation within the same origin
            console.log('WebView navigation request:', request.url);
            return true;
          }}
        />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Veterinary Consultation</Text>
        <Text style={styles.headerSubtitle}>
          Connect with experienced veterinarians near you
        </Text>
      </View>

      {/* Info Banner */}
      <View style={styles.infoBanner}>
        <Text style={styles.infoBannerTitle}>Find Nearby Veterinarians</Text>
        <Text style={styles.infoBannerText}>
          Click on map markers or contact directly
        </Text>
      </View>

      {/* Map Section - Using WebView as React Native's iframe equivalent */}
      <View style={styles.mapContainer}>
        {mapError ? (
          <View style={styles.mapErrorContainer}>
            <MapPin size={48} color="#9ca3af" />
            <Text style={styles.mapErrorTitle}>Map Unavailable</Text>
            <Text style={styles.mapErrorText}>
              Unable to load map. You can view veterinarians in your browser.
            </Text>
            <TouchableOpacity
              style={styles.mapErrorButton}
              onPress={() => Linking.openURL(googleMapsDirectUrl)}
            >
              <Text style={styles.mapErrorButtonText}>Open in Browser</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <WebView
            source={{ html: googleMapsHtml }}
            style={styles.map}
            javaScriptEnabled={true}
            domStorageEnabled={true}
            startInLoadingState={true}
            originWhitelist={['*']}
            mixedContentMode="always"
            scalesPageToFit={false}
            bounces={false}
            scrollEnabled={true}
            nestedScrollEnabled={true}
            onError={(syntheticEvent) => {
              const { nativeEvent } = syntheticEvent;
              console.warn('WebView error: ', nativeEvent);
              setMapError(true);
              setMapLoading(false);
            }}
            onHttpError={(syntheticEvent) => {
              const { nativeEvent } = syntheticEvent;
              console.warn('WebView HTTP error: ', nativeEvent);
              setMapError(true);
              setMapLoading(false);
            }}
            onLoadEnd={() => {
              setMapLoading(false);
              setHasLoadedOnce(true);
            }}
            onLoadStart={() => {
              // Only show loading on initial load, not on subsequent resource loads
              if (!hasLoadedOnce) {
                setMapLoading(true);
              }
              setMapError(false);
            }}
            renderError={() => (
              <View style={styles.mapErrorContainer}>
                <MapPin size={48} color="#9ca3af" />
                <Text style={styles.mapErrorTitle}>Error Loading Map</Text>
                <TouchableOpacity
                  style={styles.mapErrorButton}
                  onPress={() => Linking.openURL(googleMapsDirectUrl)}
                >
                  <Text style={styles.mapErrorButtonText}>Open in Browser</Text>
                </TouchableOpacity>
              </View>
            )}
          />
        )}
        {mapLoading && !mapError && !hasLoadedOnce && (
          <View style={styles.mapLoadingContainer}>
            <Text style={styles.mapLoadingText}>Loading map...</Text>
          </View>
        )}
      </View>



      {/* Nearby Veterinarians Section */}
      <View style={styles.vetsSection}>
        <View style={styles.vetsSectionHeader}>
          <MapPin size={16} color="#2563eb" />
          <Text style={styles.vetsSectionTitle}>Nearby Veterinarians</Text>
        </View>
        <Text style={styles.vetsSectionSubtitle}>
          Click on map markers or contact directly
        </Text>

        {vetsLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#2563eb" />
            <Text style={styles.loadingText}>Loading veterinarians...</Text>
          </View>
        ) : vetsError ? (
          <View style={styles.errorContainer}>
            <AlertCircle size={24} color="#ef4444" />
            <Text style={styles.errorText}>{vetsError}</Text>
            <TouchableOpacity
              style={styles.retryButton}
              onPress={fetchVets}
            >
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : nearbyVets.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No veterinarians found</Text>
          </View>
        ) : (
          nearbyVets.map((vet) => (
            <View key={vet.id} style={styles.vetCard}>
            <View style={styles.vetCardHeader}>
              <View style={styles.vetAvatar}>
                <Text style={styles.vetAvatarText}>{vet.name.charAt(0)}</Text>
              </View>
              <View style={styles.vetInfo}>
                <View style={styles.vetNameRow}>
                  <Text style={styles.vetName}>{vet.name}</Text>
                  {vet.available && (
                    <View style={styles.availableBadge}>
                      <Text style={styles.availableBadgeText}>Available</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.vetSpecialty}>{vet.specialty}</Text>
                <View style={styles.vetDetailsRow}>
                  <View style={styles.vetLocation}>
                    <MapPin size={12} color="#6b7280" />
                    <Text style={styles.vetLocationText}>
                      {vet.location} • {vet.distance}
                    </Text>
                  </View>
                  <View style={styles.vetRating}>
                    <Star size={12} color="#f59e0b" fill="#f59e0b" />
                    <Text style={styles.vetRatingText}>{vet.rating}</Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Action Buttons */}
            <View style={styles.vetActions}>
              <TouchableOpacity
                style={[styles.actionButton, styles.phoneButton]}
                onPress={() => handlePhoneCall(vet.name, vet.contactNumber)}
              >
                <Phone size={16} color="#ffffff" />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionButton, styles.videoButton]}
                onPress={() => handleVideoCall(vet.roomCode, vet.name)}
              >
                <Video size={16} color="#ffffff" />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionButton, styles.messageButton]}
                onPress={() => handleMessage(vet)}
              >
                <Send size={16} color="#ffffff" />
              </TouchableOpacity>
            </View>
          </View>
          ))
        )}
      </View>

      {/* Emergency Services Section */}
      <View style={styles.emergencySection}>
        <View style={styles.emergencyHeader}>
          <AlertCircle size={18} color="#d97706" />
          <Text style={styles.emergencyTitle}>Emergency Veterinary Services</Text>
        </View>
        <View style={styles.emergencyContent}>
          <TouchableOpacity
            style={styles.emergencyItem}
            onPress={() => handleEmergencyCall('1800-XXX-XXXX', '24/7 Emergency Hotline')}
          >
            <Text style={styles.emergencyItemTitle}>24/7 Emergency Hotline</Text>
            <Text style={styles.emergencyItemNumber}>📞 1800-XXX-XXXX (Toll Free)</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.emergencyItem}
            onPress={() => handleEmergencyCall('+919876543210', 'Disease Outbreak Reporting')}
          >
            <Text style={styles.emergencyItemTitle}>Disease Outbreak Reporting</Text>
            <Text style={styles.emergencyItemNumber}>📱 +91-9876543210 (WhatsApp)</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  videoConferenceContainer: {
    flex: 1,
    backgroundColor: '#000000',
  },
  webView: {
    flex: 1,
    backgroundColor: '#000000',
  },
  loadingText: {
    color: '#ffffff',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 50,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 50,
    padding: 20,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#000000',
  },
  errorTitle: {
    color: '#ef4444',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
  },
  errorMessage: {
    color: '#ffffff',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 24,
  },
  errorUrl: {
    color: '#9ca3af',
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 24,
    fontFamily: 'monospace',
    padding: 12,
    backgroundColor: '#1f2937',
    borderRadius: 8,
    width: '100%',
  },
  errorHint: {
    color: '#d1d5db',
    fontSize: 14,
    textAlign: 'left',
    marginBottom: 24,
    lineHeight: 20,
    paddingHorizontal: 16,
  },
  retryButton: {
    marginBottom: 12,
    backgroundColor: '#2563eb',
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 8,
    alignSelf: 'center',
  },
  retryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  backButton: {
    marginTop: 20,
    backgroundColor: '#2563eb',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    alignSelf: 'center',
  },
  backButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  header: {
    padding: 20,
    paddingTop: 10,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#6b7280',
  },
  infoBanner: {
    marginHorizontal: 20,
    marginBottom: 16,
    padding: 16,
    backgroundColor: '#eff6ff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  infoBannerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e40af',
    marginBottom: 4,
  },
  infoBannerText: {
    fontSize: 14,
    color: '#1e3a8a',
  },
  mapContainer: {
    height: 400,
    width: '100%',
    marginHorizontal: 20,
    marginBottom: 16,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#e5e7eb',
    borderWidth: 1,
    borderColor: '#d1d5db',
    position: 'relative',
  },
  map: {
    width: '100%',
    height: '100%',
    flex: 1,
  },
  mapErrorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#f9fafb',
  },
  mapErrorTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
    marginTop: 12,
    marginBottom: 8,
  },
  mapErrorText: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 16,
  },
  mapErrorButton: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  mapErrorButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  mapLoadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(249, 250, 251, 0.9)',
  },
  mapLoadingText: {
    fontSize: 16,
    color: '#6b7280',
    fontWeight: '500',
  },
  aiVetCard: {
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  aiVetGradient: {
    padding: 16,
    borderWidth: 2,
    borderColor: '#bfdbfe',
  },
  aiVetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  aiVetIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#2563eb',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  aiVetTextContainer: {
    flex: 1,
  },
  aiVetTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  aiVetSubtitle: {
    fontSize: 12,
    color: '#6b7280',
  },
  aiVetDescription: {
    fontSize: 12,
    color: '#1e40af',
    marginBottom: 12,
  },
  aiVetButton: {
    borderRadius: 10,
    overflow: 'hidden',
  },
  aiVetButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 8,
  },
  aiVetButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  vetsSection: {
    marginHorizontal: 20,
    marginBottom: 20,
  },
  vetsSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  vetsSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  vetsSectionSubtitle: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 12,
  },
  vetCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  vetCardHeader: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  vetAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#60a5fa',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  vetAvatarText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#ffffff',
  },
  vetInfo: {
    flex: 1,
  },
  vetNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  vetName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  availableBadge: {
    backgroundColor: '#d1fae5',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  availableBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#065f46',
  },
  vetSpecialty: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 8,
  },
  vetDetailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  vetLocation: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  vetLocationText: {
    fontSize: 12,
    color: '#6b7280',
  },
  vetRating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  vetRatingText: {
    fontSize: 12,
    color: '#f59e0b',
    fontWeight: '600',
  },
  vetActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flex: 1,
    height: 40,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  phoneButton: {
    backgroundColor: '#16a34a',
  },
  videoButton: {
    backgroundColor: '#2563eb',
  },
  messageButton: {
    backgroundColor: '#475569',
  },
  emergencySection: {
    marginHorizontal: 20,
    marginBottom: 32,
    padding: 16,
    backgroundColor: '#fffbeb',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#fde68a',
  },
  emergencyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  emergencyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#92400e',
  },
  emergencyContent: {
    gap: 12,
  },
  emergencyItem: {
    paddingVertical: 8,
  },
  emergencyItemTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#78350f',
    marginBottom: 4,
  },
  emergencyItemNumber: {
    fontSize: 14,
    color: '#a16207',
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
  },
  errorContainer: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fef2f2',
    borderRadius: 12,
    marginHorizontal: 20,
    marginVertical: 16,
  },
  errorText: {
    marginTop: 12,
    marginBottom: 16,
    fontSize: 14,
    color: '#dc2626',
    textAlign: 'center',
    fontWeight: '500',
  },
  retryButton: {
    backgroundColor: '#2563eb',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
  },
});
