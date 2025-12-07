import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
  StatusBar,
  Modal,
  TextInput,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { 
  X, 
  AlertTriangle, 
  ChevronDown,
  Check
} from 'lucide-react-native';
import Animated, { 
  FadeInDown, 
  SlideInDown 
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';

const COLORS = {
  background: '#F8FAFC',
  surface: '#FFFFFF',
  primary: '#2563EB',
  danger: '#EF4444',
  dangerLight: '#FEF2F2',
  textMain: '#0F172A',
  textSub: '#64748B',
  border: '#E2E8F0',
};

const DISEASE_TYPES = [
  'Foot and Mouth Disease',
  'Swine Fever',
  'Respiratory Infection',
  'Digestive Disorder',
  'Skin Disease',
  'Parasitic Infection',
  'Other',
];

const SEVERITY_LEVELS = [
  { label: 'Low', value: 'low', color: '#10B981' },
  { label: 'Medium', value: 'medium', color: '#F59E0B' },
  { label: 'High', value: 'high', color: '#EF4444' },
  { label: 'Critical', value: 'critical', color: '#DC2626' },
];

export default function DiseaseReportScreen() {
  const router = useRouter();
  const [diseaseType, setDiseaseType] = useState<string | null>(null);
  const [severity, setSeverity] = useState<string | null>(null);
  const [showDiseaseModal, setShowDiseaseModal] = useState(false);
  const [showSeverityModal, setShowSeverityModal] = useState(false);
  const [notes, setNotes] = useState('');

  const handleReport = () => {
    if (!diseaseType || !severity) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push({
      pathname: '/disease-alerting',
      params: {
        diseaseType,
        severity,
        notes,
      },
    });
  };

  const selectedSeverity = SEVERITY_LEVELS.find(s => s.value === severity);

  return (
    <View style={styles.container}>
      <Stack.Screen 
        options={{ 
          headerShown: true,
          title: 'Report Disease',
          headerStyle: { backgroundColor: COLORS.primary },
          headerTintColor: '#FFF',
          headerTitleStyle: { fontWeight: '700' },
        }} 
      />
      <StatusBar barStyle="light-content" backgroundColor={COLORS.primary} />
      
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeInDown.delay(100).springify()}>
          <View style={styles.headerCard}>
            <View style={styles.iconContainer}>
              <AlertTriangle size={32} color={COLORS.danger} />
            </View>
            <Text style={styles.headerTitle}>Disease Alert Report</Text>
            <Text style={styles.headerSubtitle}>
              Please provide details about the disease detected in your livestock
            </Text>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(200).springify()}>
          <View style={styles.formCard}>
            {/* Disease Type Selection */}
            <View style={styles.formSection}>
              <Text style={styles.label}>Disease Type *</Text>
              <TouchableOpacity
                style={styles.selectButton}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setShowDiseaseModal(true);
                }}
              >
                <Text style={[styles.selectText, !diseaseType && styles.placeholderText]}>
                  {diseaseType || 'Select disease type'}
                </Text>
                <ChevronDown size={20} color={COLORS.textSub} />
              </TouchableOpacity>
            </View>

            {/* Severity Selection */}
            <View style={styles.formSection}>
              <Text style={styles.label}>Severity Level *</Text>
              <TouchableOpacity
                style={[
                  styles.selectButton,
                  selectedSeverity && { borderColor: selectedSeverity.color, borderWidth: 2 }
                ]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setShowSeverityModal(true);
                }}
              >
                <View style={styles.severityRow}>
                  {selectedSeverity && (
                    <View style={[styles.severityDot, { backgroundColor: selectedSeverity.color }]} />
                  )}
                  <Text style={[styles.selectText, !severity && styles.placeholderText]}>
                    {selectedSeverity?.label || 'Select severity level'}
                  </Text>
                </View>
                <ChevronDown size={20} color={COLORS.textSub} />
              </TouchableOpacity>
            </View>

            {/* Additional Notes */}
            <View style={styles.formSection}>
              <Text style={styles.label}>Additional Notes (Optional)</Text>
              <TextInput
                style={styles.textInput}
                placeholder="Describe symptoms, affected animals, etc."
                placeholderTextColor={COLORS.textSub}
                multiline
                numberOfLines={4}
                value={notes}
                onChangeText={setNotes}
                textAlignVertical="top"
              />
            </View>
          </View>
        </Animated.View>

        {/* Report Button */}
        <Animated.View entering={FadeInDown.delay(300).springify()}>
          <TouchableOpacity
            style={[
              styles.reportButton,
              (!diseaseType || !severity) && styles.reportButtonDisabled
            ]}
            onPress={handleReport}
            disabled={!diseaseType || !severity}
          >
            <LinearGradient
              colors={(!diseaseType || !severity) 
                ? ['#94A3B8', '#64748B'] 
                : [COLORS.danger, '#DC2626']}
              style={styles.reportButtonGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <AlertTriangle size={24} color="#FFF" />
              <Text style={styles.reportButtonText}>Report Disease Alert</Text>
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>

      {/* Disease Type Modal */}
      <Modal
        visible={showDiseaseModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowDiseaseModal(false)}
      >
        <View style={styles.modalOverlay}>
          <Animated.View entering={SlideInDown.springify()} style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Disease Type</Text>
              <TouchableOpacity
                onPress={() => setShowDiseaseModal(false)}
                style={styles.modalCloseButton}
              >
                <X size={24} color={COLORS.textMain} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalScroll}>
              {DISEASE_TYPES.map((type) => (
                <TouchableOpacity
                  key={type}
                  style={[
                    styles.modalOption,
                    diseaseType === type && styles.modalOptionSelected
                  ]}
                  onPress={() => {
                    setDiseaseType(type);
                    setShowDiseaseModal(false);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  }}
                >
                  <Text style={[
                    styles.modalOptionText,
                    diseaseType === type && styles.modalOptionTextSelected
                  ]}>
                    {type}
                  </Text>
                  {diseaseType === type && (
                    <Check size={20} color={COLORS.primary} />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </Animated.View>
        </View>
      </Modal>

      {/* Severity Modal */}
      <Modal
        visible={showSeverityModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowSeverityModal(false)}
      >
        <View style={styles.modalOverlay}>
          <Animated.View entering={SlideInDown.springify()} style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Severity Level</Text>
              <TouchableOpacity
                onPress={() => setShowSeverityModal(false)}
                style={styles.modalCloseButton}
              >
                <X size={24} color={COLORS.textMain} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalScroll}>
              {SEVERITY_LEVELS.map((level) => (
                <TouchableOpacity
                  key={level.value}
                  style={[
                    styles.modalOption,
                    severity === level.value && { 
                      borderColor: level.color, 
                      borderWidth: 2,
                      backgroundColor: `${level.color}10`
                    }
                  ]}
                  onPress={() => {
                    setSeverity(level.value);
                    setShowSeverityModal(false);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  }}
                >
                  <View style={styles.severityRow}>
                    <View style={[styles.severityDot, { backgroundColor: level.color }]} />
                    <Text style={[
                      styles.modalOptionText,
                      severity === level.value && { color: level.color, fontWeight: '700' }
                    ]}>
                      {level.label}
                    </Text>
                  </View>
                  {severity === level.value && (
                    <Check size={20} color={level.color} />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </Animated.View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 40,
  },
  headerCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.dangerLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.textMain,
    marginBottom: 8,
    textAlign: 'center',
  },
  headerSubtitle: {
    fontSize: 14,
    color: COLORS.textSub,
    textAlign: 'center',
    lineHeight: 20,
  },
  formCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    padding: 24,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  formSection: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textMain,
    marginBottom: 12,
  },
  selectButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  selectText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textMain,
    flex: 1,
  },
  placeholderText: {
    color: COLORS.textSub,
    fontWeight: '400',
  },
  severityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  severityDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  textInput: {
    backgroundColor: COLORS.background,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    fontSize: 16,
    color: COLORS.textMain,
    minHeight: 100,
  },
  reportButton: {
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: COLORS.danger,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  reportButtonDisabled: {
    opacity: 0.5,
  },
  reportButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    gap: 12,
  },
  reportButtonText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    maxHeight: '80%',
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
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textMain,
  },
  modalCloseButton: {
    padding: 4,
  },
  modalScroll: {
    maxHeight: 400,
  },
  modalOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalOptionSelected: {
    backgroundColor: COLORS.background,
  },
  modalOptionText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textMain,
  },
  modalOptionTextSelected: {
    color: COLORS.primary,
  },
});

