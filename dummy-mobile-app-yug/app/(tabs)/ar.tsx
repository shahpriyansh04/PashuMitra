import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Linking,
  Animated,
  ScrollView,
  Dimensions,
  Image,
  TextInput,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Speech from 'expo-speech';
import { useFocusEffect } from '@react-navigation/native';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Camera, X, ExternalLink, Volume2, VolumeX, Phone, FileText } from 'lucide-react-native';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

export default function ARScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraActive, setCameraActive] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<any>(null);
  const [analysisStep, setAnalysisStep] = useState(0);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [scanningAnimation] = useState(new Animated.Value(0));
  const [calling, setCalling] = useState(false);
  const [logging, setLogging] = useState(false);
  const [logComplete, setLogComplete] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [showAnalysisCard, setShowAnalysisCard] = useState(true);
  const [showLogForm, setShowLogForm] = useState(false);
  const [selectedChickenId, setSelectedChickenId] = useState('');
  const [logNote, setLogNote] = useState('');
  const [showLogSuccess, setShowLogSuccess] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const cameraRef = React.useRef<CameraView>(null);

  const analysisSteps = [
    "Initializing AI camera...",
    "Detecting animal in frame...",
    "Analyzing visual symptoms...",
    "Examining comb and wattles...",
    "Checking for behavioral patterns...",
    "Processing disease indicators...",
    "Generating diagnosis..."
  ];

  const diseaseInfo = {
    animal: 'Chicken',
    disease: 'Avian Influenza',
    confidence: 87,
    description: "The chicken's comb and wattles appear swollen and purple, which can indicate Avian Influenza, a highly contagious viral infection. Check the bird's temperature, provide supportive vitamins, and isolate it immediately to prevent spreading the disease.",
    symptoms: [
      'Swollen purple comb and wattles',
      'Mild eye irritation and discharge',
      'Lethargic behavior and reduced activity',
      'Reduced feed and water intake',
      'Respiratory distress signs'
    ],
    recommendations: [
      'Isolate the affected chicken immediately',
      'Monitor body temperature every 2 hours',
      'Provide supportive care with electrolytes',
      'Consult veterinarian within 24 hours',
      'Disinfect the housing area thoroughly',
      'Monitor other birds for similar symptoms',
    ],
    severity: 'High',
  };

  useEffect(() => {
    if (analyzing) {
      // Start scanning animation
      Animated.loop(
        Animated.sequence([
          Animated.timing(scanningAnimation, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(scanningAnimation, {
            toValue: 0,
            duration: 1000,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      scanningAnimation.setValue(0);
    }
  }, [analyzing]);

  // Reset state when user navigates away from AR tab
  useFocusEffect(
    React.useCallback(() => {
      return () => {
        // This runs when the screen loses focus
        setCameraActive(false);
        setAnalysis(null);
        setAnalyzing(false);
        setAnalysisStep(0);
        setCalling(false);
        setLogging(false);
        setLogComplete(false);
        setCapturedImage(null);
        setShowAnalysisCard(true);
        setShowLogForm(false);
        setShowLogSuccess(false);
        setShowDropdown(false);
        setSelectedChickenId('');
        setLogNote('');
        Speech.stop();
      };
    }, [])
  );

  const handleOpenCamera = async () => {
    if (!permission?.granted) {
      const result = await requestPermission();
      if (!result.granted) {
        Alert.alert('Permission Required', 'Camera access is needed for AR disease detection');
        return;
      }
    }

    setCameraActive(true);
    setAnalysis(null);
  };

  const handleScan = () => {
    setAnalyzing(true);
    setAnalysisStep(0);
    setAnalysis(null);

    // Step through analysis phases
    const runAnalysisStep = (step: number) => {
      if (step < analysisSteps.length) {
        setAnalysisStep(step);
        setTimeout(() => runAnalysisStep(step + 1), 800);
      } else {
        // Capture the camera frame just before showing results
        if (cameraRef.current) {
          cameraRef.current.takePictureAsync({
            quality: 0.5, // Lower quality for faster processing
            base64: false,
            skipProcessing: true,
          }).then((photo) => {
            setCapturedImage(photo.uri);
          }).catch((error) => {
            console.log('Error capturing image:', error);
          });
        }

        // Analysis complete, show results
        setAnalysis(diseaseInfo);
        setAnalyzing(false);
        setShowAnalysisCard(true); // Show the card when analysis completes
        
        // Voice narration of the diagnosis
        if (voiceEnabled) {
          setTimeout(() => {
            Speech.speak(diseaseInfo.description, {
              language: 'en',
              pitch: 1.0,
              rate: 0.8,
            });
          }, 500);
        }
      }
    };

    runAnalysisStep(0);
  };

  const toggleVoice = () => {
    if (voiceEnabled) {
      Speech.stop();
    }
    setVoiceEnabled(!voiceEnabled);
  };

  const handleCloseAnalysis = () => {
    setShowAnalysisCard(false);
    // Only hide the card - keep analysis, voice, static image, and other states
  };

  const handleCallVet = () => {
    // Stop everything and show calling state
    Speech.stop();
    setAnalysis(null);
    setCalling(true);
    
    // Show calling animation for 3 seconds
    setTimeout(() => {
      setCalling(false);
      Alert.alert("📞 Call Connected", "Connected to Dr. Rajesh Kumar\nVeterinary Emergency Services\n+91 98765 43210");
    }, 3000);
  };

  const handleLogReport = () => {
    // Pre-fill the log note with analysis description
    if (analysis) {
      setLogNote(analysis.description);
    }
    setShowLogForm(true);
  };

  const handleSubmitLog = () => {
    setShowLogForm(false);
    setLogging(true);
    
    // Show loader for 2 seconds, then success
    setTimeout(() => {
      setLogging(false);
      setShowLogSuccess(true);
      
      // Show success message for 2.5 seconds then hide
      setTimeout(() => {
        setShowLogSuccess(false);
      }, 2500);
    }, 2000);
  };

  const handleCloseLogForm = () => {
    setShowLogForm(false);
    setShowDropdown(false);
    setSelectedChickenId('');
    setLogNote('');
  };

  const handleCloseCamera = () => {
    setCameraActive(false);
    setAnalysis(null);
    setAnalyzing(false);
    setCalling(false);
    setLogging(false);
    setLogComplete(false);
    setCapturedImage(null);
    setShowAnalysisCard(true);
    setShowLogForm(false);
    setShowLogSuccess(false);
    setShowDropdown(false);
    setSelectedChickenId('');
    setLogNote('');
    Speech.stop(); // Stop any ongoing speech
  };

  const handleFrameVR = () => {
    Alert.alert(
      'FrameVR',
      'Open immersive farming experience in FrameVR?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Open',
          onPress: () => {
            Alert.alert('Info', 'FrameVR integration will open in external browser');
          },
        },
      ]
    );
  };

  if (!permission) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Loading camera...</Text>
      </View>
    );
  }

  if (cameraActive) {
    return (
      <View style={styles.cameraContainer}>
        {/* Camera or Static Image Background */}
        {analysis && capturedImage ? (
          <View style={styles.staticImageContainer}>
            <Image 
              source={{ uri: capturedImage }} 
              style={styles.staticImage}
              resizeMode="cover"
            />
            <View style={styles.staticImageOverlay} />
          </View>
        ) : (
          <CameraView 
            ref={cameraRef} 
            style={styles.camera} 
            facing="back"
            enableTorch={false}
            zoom={0}
          />
        )}
        
        {/* UI Overlay - Always on top */}
        <View style={styles.cameraOverlay}>
          {/* Top UI Controls - Always visible */}
          <View style={styles.topControls}>
            <TouchableOpacity style={styles.closeButton} onPress={handleCloseCamera}>
              <X size={28} color="#ffffff" />
            </TouchableOpacity>

            <View style={styles.statusIndicator}>
              <View style={[styles.statusDot, { backgroundColor: analyzing ? '#f59e0b' : analysis ? '#ef4444' : '#10b981' }]} />
              <Text style={styles.statusText}>
                {analyzing ? 'ANALYZING' : analysis ? 'DISEASE DETECTED' : 'READY TO SCAN'}
              </Text>
            </View>

            <TouchableOpacity style={styles.voiceButton} onPress={toggleVoice}>
              {voiceEnabled ? (
                <Volume2 size={24} color="#ffffff" />
              ) : (
                <VolumeX size={24} color="#ffffff" />
              )}
            </TouchableOpacity>
          </View>

          {/* Scanning Area - only show when not analyzing and no analysis */}
          {!analyzing && !analysis && (
            <View style={styles.scanArea}>
              <View style={styles.cornerTopLeft} />
              <View style={styles.cornerTopRight} />
              <View style={styles.cornerBottomLeft} />
              <View style={styles.cornerBottomRight} />
              <Text style={styles.scanText}>Position animal within frame</Text>
            </View>
          )}

          {/* Analyzing Area with animation */}
          {analyzing && (
            <View style={styles.scanArea}>
              <View style={styles.cornerTopLeft} />
              <View style={styles.cornerTopRight} />
              <View style={styles.cornerBottomLeft} />
              <View style={styles.cornerBottomRight} />
              
              <Animated.View 
                style={[
                  styles.scanningLine,
                  {
                    transform: [{
                      translateY: scanningAnimation.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, 200],
                      })
                    }]
                  }
                ]} 
              />
              
              <View style={styles.analysisProgress}>
                <Text style={styles.analysisStepText}>{analysisSteps[analysisStep]}</Text>
                <View style={styles.progressBar}>
                  <View style={[styles.progressFill, { width: `${((analysisStep + 1) / analysisSteps.length) * 100}%` }]} />
                </View>
              </View>
            </View>
          )}

          {/* Bottom Controls */}
          {!analysis && (
            <View style={styles.bottomControls}>
              <Button
                title={analyzing ? "Analyzing..." : 'Scan for Disease'}
                onPress={handleScan}
                loading={analyzing}
                size="large"
              />
            </View>
          )}
        </View>

        {/* AR-style Detection Results Overlay - Outside camera overlay for proper z-index */}
        {analysis && showAnalysisCard && (
          <>
            {/* Target Lock Animation */}
            <View style={styles.targetLock}>
              <View style={styles.lockCorner} />
              <View style={[styles.lockCorner, styles.lockCornerTopRight]} />
              <View style={[styles.lockCorner, styles.lockCornerBottomLeft]} />
              <View style={[styles.lockCorner, styles.lockCornerBottomRight]} />
              <View style={styles.lockCenter}>
                <Text style={styles.lockText}>TARGET LOCKED</Text>
              </View>
            </View>

            {/* Floating Info Cards */}
            <View style={styles.arInfoContainer}>
              {/* Main Disease Card */}
              <View style={styles.arDiseaseCard}>
                <View style={styles.arCardHeader}>
                  <Text style={styles.arDiseaseTitle}>{analysis.disease}</Text>
                  <TouchableOpacity style={styles.arCloseButton} onPress={handleCloseAnalysis}>
                    <X size={18} color="#ffffff" />
                  </TouchableOpacity>
                </View>
                <Text style={styles.arConfidence}>Confidence: {analysis.confidence}%</Text>
                <Text style={styles.arDescription}>{analysis.description}</Text>
              </View>

              {/* Action Buttons */}
              <View style={styles.arActionButtons}>
                <TouchableOpacity style={styles.arActionButton} onPress={handleCallVet}>
                  <Phone size={20} color="#ffffff" />
                  <Text style={styles.arActionText}>Emergency Call</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.arActionButton} onPress={handleLogReport}>
                  <FileText size={20} color="#ffffff" />
                  <Text style={styles.arActionText}>Log Report</Text>
                </TouchableOpacity>
              </View>
            </View>
          </>
        )}

        {/* Logging Form Overlay */}
        {showLogForm && (
          <View style={styles.logFormOverlay}>
            <View style={styles.logFormContainer}>
              <View style={styles.logFormHeader}>
                <Text style={styles.logFormTitle}>Log Report</Text>
                <TouchableOpacity style={styles.logFormClose} onPress={handleCloseLogForm}>
                  <X size={20} color="#333" />
                </TouchableOpacity>
              </View>

              {/* Chicken ID Dropdown */}
              <View style={styles.logFormField}>
                <Text style={styles.logFormLabel}>Select Chicken ID:</Text>
                <View style={styles.dropdownContainer}>
                  <TouchableOpacity 
                    style={[styles.dropdown, showDropdown && styles.dropdownActive]}
                    onPress={() => setShowDropdown(!showDropdown)}
                  >
                    <Text style={[styles.dropdownText, !selectedChickenId && styles.dropdownPlaceholder]}>
                      {selectedChickenId || 'Select Chicken ID'}
                    </Text>
                    <Text style={[styles.dropdownArrow, showDropdown && styles.dropdownArrowUp]}>
                      ▼
                    </Text>
                  </TouchableOpacity>
                  
                  {showDropdown && (
                    <View style={styles.dropdownList}>
                      {['PT001', 'PT002', 'PT003'].map((id) => (
                        <TouchableOpacity 
                          key={id}
                          style={[
                            styles.dropdownItem,
                            selectedChickenId === id && styles.dropdownItemSelected
                          ]}
                          onPress={() => {
                            setSelectedChickenId(id);
                            setShowDropdown(false);
                          }}
                        >
                          <Text style={[
                            styles.dropdownItemText,
                            selectedChickenId === id && styles.dropdownItemTextSelected
                          ]}>
                            {id}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                </View>
              </View>

              {/* Notes Field */}
              <View style={styles.logFormField}>
                <Text style={styles.logFormLabel}>Notes:</Text>
                <TextInput
                  style={styles.logFormTextInput}
                  value={logNote}
                  onChangeText={setLogNote}
                  multiline
                  numberOfLines={4}
                  placeholder="Enter diagnosis notes..."
                  placeholderTextColor="#999"
                />
              </View>

              {/* Submit Button */}
              <TouchableOpacity 
                style={[
                  styles.logSubmitButton,
                  (!selectedChickenId || !logNote.trim()) && styles.logSubmitButtonDisabled
                ]}
                onPress={handleSubmitLog}
                disabled={!selectedChickenId || !logNote.trim()}
              >
                <Text style={styles.logSubmitButtonText}>Add Log</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Logging Animation */}
        {logging && (
          <View style={styles.loggingOverlay}>
            <View style={styles.loggingContainer}>
              <Text style={styles.loggingText}>Saving Report...</Text>
            </View>
          </View>
        )}

        {/* Log Success Animation */}
        {showLogSuccess && (
          <View style={styles.logSuccessOverlay}>
            <View style={styles.logSuccessContainer}>
              <Text style={styles.logSuccessIcon}>✓</Text>
              <Text style={styles.logSuccessText}>Successfully Logged!</Text>
            </View>
          </View>
        )}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Button
          title="Learn Through Immersive Experience"
          onPress={handleFrameVR}
          variant="outline"
          size="small"
          style={styles.frameButton}
        />
      </View>

      <ScrollView style={styles.scrollContainer} contentContainerStyle={styles.content}>
        <Card style={styles.featureCard}>
          <View style={styles.iconContainer}>
            <Camera size={64} color="#2563eb" />
          </View>

          <Text style={styles.featureTitle}>AR Disease Detection</Text>
          <Text style={styles.featureDescription}>
            Use your camera to scan animals for early signs of disease. Our AI-powered system analyzes visual
            symptoms and provides instant recommendations.
          </Text>

          <View style={styles.features}>
            <View style={styles.featureItem}>
              <Text style={styles.featureBullet}>✓</Text>
              <Text style={styles.featureText}>Real-time disease identification</Text>
            </View>
            <View style={styles.featureItem}>
              <Text style={styles.featureBullet}>✓</Text>
              <Text style={styles.featureText}>Symptom analysis and highlighting</Text>
            </View>
            <View style={styles.featureItem}>
              <Text style={styles.featureBullet}>✓</Text>
              <Text style={styles.featureText}>Instant treatment recommendations</Text>
            </View>
            <View style={styles.featureItem}>
              <Text style={styles.featureBullet}>✓</Text>
              <Text style={styles.featureText}>Works for poultry and livestock</Text>
            </View>
          </View>

          <Button
            title="Open Camera"
            onPress={handleOpenCamera}
            variant="secondary"
            size="large"
            style={styles.openButton}
          />
        </Card>

        <Card style={styles.infoCard}>
          <Text style={styles.infoTitle}>How It Works</Text>
          <Text style={styles.infoStep}>1. Open the AR camera</Text>
          <Text style={styles.infoStep}>2. Point at the animal you want to scan</Text>
          <Text style={styles.infoStep}>3. Tap "Scan for Disease"</Text>
          <Text style={styles.infoStep}>4. Get instant analysis and recommendations</Text>
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  loadingText: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 100,
  },
  header: {
    padding: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  scrollContainer: {
    flex: 1,
  },
  frameButton: {
    alignSelf: 'flex-start',
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  featureCard: {
    alignItems: 'center',
    marginBottom: 16,
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#eff6ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  featureTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 12,
  },
  featureDescription: {
    fontSize: 15,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  features: {
    alignSelf: 'stretch',
    marginBottom: 24,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  featureBullet: {
    fontSize: 18,
    color: '#10b981',
    marginRight: 12,
  },
  featureText: {
    fontSize: 15,
    color: '#374151',
  },
  openButton: {
    alignSelf: 'stretch',
  },
  infoCard: {
    backgroundColor: '#eff6ff',
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 16,
  },
  infoStep: {
    fontSize: 15,
    color: '#374151',
    marginBottom: 10,
    paddingLeft: 8,
  },
  cameraContainer: {
    flex: 1,
  },
  camera: {
    flex: 1,
  },
  staticImageContainer: {
    flex: 1,
    position: 'relative',
  },
  staticImage: {
    width: '100%',
    height: '100%',
    opacity: 0.8, // Slightly transparent
  },
  staticImageOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.3)', // Dark overlay for depth
  },
  blurOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    backdropFilter: 'blur(8px)',
    zIndex: 1,
  },
  staticOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    zIndex: 1,
  },
  blurEffect: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    backdropFilter: 'blur(15px)',
  },
  cameraOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'transparent', // Remove background color that was causing transparency
  },
  closeButton: {
    position: 'absolute',
    top: 50,
    right: 20,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  voiceButton: {
    position: 'absolute',
    top: 50,
    left: 20,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  scanArea: {
    position: 'absolute',
    top: '25%',
    left: '10%',
    width: '80%',
    height: '40%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cornerTopLeft: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 40,
    height: 40,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderColor: '#10b981',
  },
  cornerTopRight: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 40,
    height: 40,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderColor: '#10b981',
  },
  cornerBottomLeft: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    width: 40,
    height: 40,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderColor: '#10b981',
  },
  cornerBottomRight: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 40,
    height: 40,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderColor: '#10b981',
  },
  scanText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  scanningLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: '#10b981',
    shadowColor: '#10b981',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 4,
    elevation: 5,
  },
  // New AR-style components
  topControls: {
    position: 'absolute',
    top: 50,
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 10,
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  statusText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  analysisProgress: {
    position: 'absolute',
    bottom: -60,
    left: -20,
    right: -20,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    padding: 16,
    borderRadius: 12,
  },
  analysisStepText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 8,
  },
  progressBar: {
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#10b981',
  },
  bottomControls: {
    position: 'absolute',
    bottom: 40,
    left: 20,
    right: 20,
  },
  targetLock: {
    position: 'absolute',
    top: '30%',
    left: '15%',
    width: '70%',
    height: '40%',
  },
  lockCorner: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderColor: '#ef4444',
    borderWidth: 3,
    borderRightWidth: 3,
    borderBottomWidth: 3,
  },
  lockCornerTopRight: {
    top: 0,
    right: 0,
    borderLeftWidth: 0,
    borderBottomWidth: 0,
  },
  lockCornerBottomLeft: {
    bottom: 0,
    left: 0,
    borderRightWidth: 0,
    borderTopWidth: 0,
  },
  lockCornerBottomRight: {
    bottom: 0,
    right: 0,
    borderLeftWidth: 0,
    borderTopWidth: 0,
  },
  lockCenter: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -50 }, { translateY: -10 }],
    backgroundColor: 'rgba(239, 68, 68, 0.9)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 4,
  },
  lockText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  arInfoContainer: {
    position: 'absolute',
    bottom: 40,
    left: 20,
    right: 20,
    zIndex: 20,
  },
  arDiseaseCard: {
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#ef4444',
    zIndex: 21,
  },
  arCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  arDiseaseTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#ef4444',
  },
  arCloseButton: {
    padding: 12,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    minWidth: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arConfidence: {
    fontSize: 14,
    color: '#10b981',
    fontWeight: '600',
    marginBottom: 8,
  },
  arDescription: {
    fontSize: 14,
    color: '#ffffff',
    lineHeight: 20,
  },
  arActionButtons: {
    flexDirection: 'row',
    gap: 12,
    zIndex: 22,
  },
  arActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(37, 99, 235, 0.9)',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    gap: 8,
    zIndex: 23,
    minHeight: 48,
  },
  arActionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
  },
  // Log Form Styles
  logFormOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 30,
  },
  logFormContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 28,
    margin: 20,
    width: '90%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 15,
  },
  logFormHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  logFormTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  logFormClose: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: '#f3f4f6',
  },
  logFormField: {
    marginBottom: 20,
  },
  logFormLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  dropdownContainer: {
    position: 'relative',
    borderWidth: 2,
    borderColor: '#d1d5db',
    borderRadius: 12,
    backgroundColor: '#ffffff',
  },
  dropdown: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#f9fafb',
    borderRadius: 10,
  },
  dropdownActive: {
    borderColor: '#3b82f6',
    backgroundColor: '#eff6ff',
  },
  dropdownText: {
    fontSize: 16,
    color: '#1f2937',
    fontWeight: '500',
  },
  dropdownPlaceholder: {
    color: '#9ca3af',
    fontWeight: '400',
  },
  dropdownArrow: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: 'bold',
  },
  dropdownArrowUp: {
    transform: [{ rotate: '180deg' }],
  },
  dropdownList: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    backgroundColor: '#ffffff',
    borderWidth: 2,
    borderColor: '#3b82f6',
    borderTopWidth: 0,
    borderRadius: 12,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    zIndex: 40,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
  },
  dropdownItem: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  dropdownItemSelected: {
    backgroundColor: '#3b82f6',
  },
  dropdownItemText: {
    fontSize: 16,
    color: '#1f2937',
    fontWeight: '500',
  },
  dropdownItemTextSelected: {
    color: '#ffffff',
    fontWeight: '600',
  },
  logFormTextInput: {
    borderWidth: 2,
    borderColor: '#d1d5db',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    backgroundColor: '#f9fafb',
    textAlignVertical: 'top',
    minHeight: 120,
    color: '#1f2937',
  },
  logSubmitButton: {
    backgroundColor: '#10b981',
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
    marginTop: 12,
    shadowColor: '#10b981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  logSubmitButtonDisabled: {
    backgroundColor: '#d1d5db',
    shadowOpacity: 0,
    elevation: 0,
  },
  logSubmitButtonText: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '700',
  },
  // Logging Animation Styles
  loggingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 25,
  },
  loggingContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
  },
  loggingText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  // Log Success Animation Styles
  logSuccessOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 25,
  },
  logSuccessContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
  },
  logSuccessIcon: {
    fontSize: 48,
    color: '#22c55e',
    marginBottom: 12,
  },
  logSuccessText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
});
