import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Dimensions,
  Alert,
  Modal,
  ScrollView,
} from 'react-native';
import * as Speech from 'expo-speech';
import {
  Play,
  Pause,
  Headphones,
  X,
  Volume2,
} from 'lucide-react-native';

interface AudioCapsuleData {
  id: string;
  title: string;
  titleHindi: string;
  content: string;
  contentHindi: string;
  duration: number;
  audioUrl: string;
}

interface AudioCapsuleProps {
  capsule: AudioCapsuleData;
}

const { width } = Dimensions.get('window');

export function AudioCapsule({ capsule }: AudioCapsuleProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState<'english' | 'hindi'>('english');
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const playbackIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Format content for audio playback
  const getAudioText = (): string => {
    const title = selectedLanguage === 'english' ? capsule.title : capsule.titleHindi;
    const content = selectedLanguage === 'english' ? capsule.content : capsule.contentHindi;
    return `${title}. ${content}`;
  };

  // Get language code for expo-speech
  const getLanguageCode = (): string => {
    return selectedLanguage === 'hindi' ? 'hi-IN' : 'en-IN';
  };

  // Get speech rate based on language
  const getSpeechRate = (): number => {
    return selectedLanguage === 'hindi' ? 0.85 : 0.9;
  };

  // Play audio with expo-speech
  const playAudio = async () => {
    try {
      const text = getAudioText();
      const languageCode = getLanguageCode();
      const rate = getSpeechRate();

      setIsPlaying(true);
      
      await Speech.speak(text, {
        language: languageCode,
        pitch: 1.0,
        rate: rate,
        onDone: () => {
          setIsPlaying(false);
          setCurrentTime(0);
          progressAnim.setValue(0);
          if (playbackIntervalRef.current) {
            clearInterval(playbackIntervalRef.current);
          }
        },
        onError: (error) => {
          console.error('Speech error:', error);
          Alert.alert('Audio Error', 'Could not play audio. Please try again.');
          setIsPlaying(false);
        },
      });

      // Simulate progress bar update
      startProgressTracking();
    } catch (error) {
      console.error('Error playing audio:', error);
      Alert.alert('Error', 'Failed to play audio');
      setIsPlaying(false);
    }
  };

  // Stop audio
  const stopAudio = async () => {
    try {
      await Speech.stop();
      setIsPlaying(false);
      setCurrentTime(0);
      progressAnim.setValue(0);
      if (playbackIntervalRef.current) {
        clearInterval(playbackIntervalRef.current);
      }
    } catch (error) {
      console.error('Error stopping audio:', error);
    }
  };

  // Start progress tracking
  const startProgressTracking = () => {
    if (playbackIntervalRef.current) {
      clearInterval(playbackIntervalRef.current);
    }

    playbackIntervalRef.current = setInterval(() => {
      setCurrentTime((prev) => {
        const next = prev + 0.05;
        const progress = (next / capsule.duration) * 100;
        Animated.timing(progressAnim, {
          toValue: Math.min(progress, 100),
          duration: 50,
          useNativeDriver: false,
        }).start();
        return next >= capsule.duration ? capsule.duration : next;
      });
    }, 50);
  };

  // Handle play/pause
  const handlePlayPause = () => {
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.9,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();

    if (isPlaying) {
      stopAudio();
    } else {
      playAudio();
    }
  };

  // Handle skip
  const handleSkip = (seconds: number) => {
    const newTime = Math.max(0, Math.min(currentTime + seconds, capsule.duration));
    setCurrentTime(newTime);
    const progress = (newTime / capsule.duration) * 100;
    progressAnim.setValue(progress);
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (playbackIntervalRef.current) {
        clearInterval(playbackIntervalRef.current);
      }
      Speech.stop().catch(() => {});
    };
  }, []);

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const waveformBars = Array.from({ length: 12 }, (_, i) => {
    const baseHeight = 20 + Math.random() * 40;
    return baseHeight;
  });

  return (
    <>
      <TouchableOpacity 
        style={styles.container}
        onPress={() => setShowModal(true)}
        activeOpacity={0.7}
      >
        <View style={styles.card}>
          <View style={styles.contentContainer}>
            {/* Header and Title */}
            <View style={styles.leftContent}>
              <Text style={styles.title}>{capsule.title}</Text>
              <Text style={styles.subtitle}>Biosecurity Practice</Text>
            </View>

            {/* Play Button on Right */}
            <View style={styles.playButton}>
              <Play size={24} color="#ffffff" fill="#ffffff" />
            </View>
          </View>
        </View>
      </TouchableOpacity>

      {/* Modal Popup */}
      <Modal
        visible={showModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {/* Close Button */}
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => {
                setShowModal(false);
                if (isPlaying) stopAudio();
              }}
            >
              <X size={24} color="#6b7280" />
            </TouchableOpacity>

            {/* Title */}
            <Text style={styles.modalTitleMain}>{selectedLanguage === 'english' ? capsule.title : capsule.titleHindi}</Text>

            {/* Language Toggle Buttons */}
            <View style={styles.languageToggleContainer}>
              <TouchableOpacity
                style={[
                  styles.languageToggleButton,
                  selectedLanguage === 'english' && styles.languageToggleButtonActive,
                ]}
                onPress={() => {
                  setSelectedLanguage('english');
                  if (isPlaying) stopAudio();
                }}
              >
                <Text style={styles.languageToggleIcon}>🌐</Text>
                <Text
                  style={[
                    styles.languageToggleText,
                    selectedLanguage === 'english' && styles.languageToggleTextActive,
                  ]}
                >
                  English
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.languageToggleButton,
                  selectedLanguage === 'hindi' && styles.languageToggleButtonActive,
                ]}
                onPress={() => {
                  setSelectedLanguage('hindi');
                  if (isPlaying) stopAudio();
                }}
              >
                <Text style={styles.languageToggleIcon}>🇮🇳</Text>
                <Text
                  style={[
                    styles.languageToggleText,
                    selectedLanguage === 'hindi' && styles.languageToggleTextActive,
                  ]}
                >
                  हिंदी
                </Text>
              </TouchableOpacity>
            </View>

            {/* Audio Icon and Status */}
            <View style={styles.audioStatusContainer}>
              <Volume2 size={32} color="#2563eb" />
              <Text style={styles.audioStatusText}>
                {isPlaying ? 'Playing...' : 'Ready to Play'}
              </Text>
            </View>

            {/* Content */}
            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              <Text style={styles.contentText}>
                {selectedLanguage === 'english' ? capsule.content : capsule.contentHindi}
              </Text>
            </ScrollView>

            {/* Play Button */}
            <TouchableOpacity
              style={[styles.playButtonLarge, isPlaying && styles.playButtonLargeActive]}
              onPress={handlePlayPause}
              activeOpacity={0.8}
            >
              <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
                {isPlaying ? (
                  <Pause size={28} color="#ffffff" fill="#ffffff" />
                ) : (
                  <Play size={28} color="#ffffff" fill="#ffffff" />
                )}
              </Animated.View>
              <Text style={styles.playButtonText}>
                {isPlaying ? 'Stop' : 'Play'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 8,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  contentContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  leftContent: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 1,
  },
  subtitle: {
    fontSize: 12,
    color: '#2563eb',
    fontWeight: '600',
    marginBottom: 4,
  },
  playButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#2563eb',
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  playButtonActive: {
    backgroundColor: '#1e40af',
  },

  /* Modal Styles */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    maxHeight: '80%',
    width: '88%',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 12,
    paddingTop: 16,
  },
  closeButton: {
    alignSelf: 'flex-end',
    marginRight: 16,
    marginBottom: 8,
  },
  modalTitleMain: {
    fontSize: 22,
    fontWeight: '800',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 20,
    paddingHorizontal: 16,
  },

  /* Language Toggle */
  languageToggleContainer: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    justifyContent: 'center',
  },
  languageToggleButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#f3f4f6',
    borderWidth: 1.5,
    borderColor: '#e5e7eb',
    alignItems: 'center',
    gap: 6,
  },
  languageToggleButtonActive: {
    backgroundColor: '#2563eb',
    borderColor: '#2563eb',
  },
  languageToggleIcon: {
    fontSize: 20,
  },
  languageToggleText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#6b7280',
  },
  languageToggleTextActive: {
    color: '#ffffff',
  },

  /* Audio Status */
  audioStatusContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    gap: 8,
  },
  audioStatusText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
  },

  /* Content Section */
  modalBody: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    maxHeight: 280,
  },
  contentText: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 22,
    backgroundColor: '#f0f4f8',
    padding: 14,
    borderRadius: 10,
  },

  /* Play Button */
  playButtonLarge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    marginHorizontal: 16,
    marginVertical: 16,
    paddingVertical: 14,
    paddingHorizontal: 24,
    backgroundColor: '#2563eb',
    borderRadius: 12,
    shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },
  playButtonLargeActive: {
    backgroundColor: '#1e40af',
    shadowOpacity: 0.5,
  },
  playButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ffffff',
  },
});
