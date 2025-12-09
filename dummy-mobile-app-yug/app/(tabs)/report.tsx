import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StatusBar,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { AlertTriangle, Droplets, Scale, Activity, Feather, Zap } from 'lucide-react-native';
import { useAuth } from '@/context/AuthContext';
import { API_BASE_URL } from '@/lib/config';
import { router } from 'expo-router';

const COLORS = {
  bg: '#ffffff',
  card: '#ffffff',
  accent: '#f97316',
  accent2: '#7c3aed',
  textMain: '#0f172a',
  textSub: '#64748b',
  border: '#e2e8f0',
  chip: '#f8fafc',
  success: '#22c55e',
  danger: '#ef4444',
};

const CATEGORY_TEMPLATES = [
  {
    id: 'mortality',
    title: 'Sudden deaths',
    placeholder: 'e.g., “5 birds dead in last 24 hours in Shed 2”.',
    icon: <AlertTriangle size={20} color={COLORS.accent} />,
    gradient: ['#f97316', '#fb923c'],
  },
  {
    id: 'symptoms',
    title: 'Visible symptoms',
    placeholder: 'Coughing, sneezing, nasal discharge, diarrhoea, limping...',
    icon: <Activity size={20} color={COLORS.accent2} />,
    gradient: ['#7c3aed', '#a855f7'],
  },
  {
    id: 'intake',
    title: 'Feed/water intake',
    placeholder: 'e.g., “Flock 3 drinking 40% less water today”.',
    icon: <Droplets size={20} color={COLORS.accent} />,
    gradient: ['#14b8a6', '#22d3ee'],
  },
  {
    id: 'growth',
    title: 'Growth / weight',
    placeholder: 'e.g., “Batch not gaining expected weight over last week”.',
    icon: <Scale size={20} color={COLORS.accent} />,
    gradient: ['#0ea5e9', '#38bdf8'],
  },
];

const SYMPTOM_CHIPS = [
  'Coughing',
  'Sneezing',
  'Nasal discharge',
  'Diarrhoea',
  'Limping',
  'Swollen joints',
  'Nervous signs',
  'Drop in egg production',
  'Abortion in pigs',
];

const SEVERITIES = ['Low', 'Medium', 'High', 'Critical'] as const;

const SEVERITY_SCORE_RANGE: Record<(typeof SEVERITIES)[number], [number, number]> = {
  Low: [1, 3],
  Medium: [4, 6],
  High: [7, 8],
  Critical: [9, 10],
};

export default function ReportScreen() {
  const { user } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState(CATEGORY_TEMPLATES[0]);
  const [severity, setSeverity] = useState<typeof SEVERITIES[number]>('Medium');
  const [notes, setNotes] = useState('');
  const [shed, setShed] = useState('');
  const [count, setCount] = useState('');
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const composedTitle = useMemo(() => {
    if (selectedCategory.id === 'mortality' && count) {
      return `${count} animals affected`;
    }
    return selectedCategory.title;
  }, [selectedCategory, count]);

  const getGradient = () => selectedCategory.gradient;

  const applyTemplate = (text: string) => {
    setNotes(text);
  };

  const toggleSymptom = (chip: string) => {
    setSelectedSymptoms((prev) => {
      if (prev.includes(chip)) return prev.filter((c) => c !== chip);
      return [...prev, chip];
    });
  };

  const getRiskImpactScore = (sev: typeof SEVERITIES[number]) => {
    const [min, max] = SEVERITY_SCORE_RANGE[sev];
    return Math.floor(Math.random() * (max - min + 1)) + min;
  };

  const handleSubmitReport = async () => {
    if (!user?.token) {
      Alert.alert('Error', 'You must be logged in to submit a report.');
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        category: selectedCategory.id,
        severity: severity,
        notes: notes,
        shed: shed,
        count: count,
        symptoms: selectedSymptoms,
        riskImpactScore: getRiskImpactScore(severity),
      };

      const response = await fetch(`${API_BASE_URL}/diseaseconcern/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Failed to submit report' }));
        throw new Error(errorData.message || 'Failed to submit report');
      }

      const data = await response.json();
      
      // Reset form
      setNotes('');
      setShed('');
      setCount('');
      setSelectedSymptoms([]);
      setSeverity('Medium');
      setSelectedCategory(CATEGORY_TEMPLATES[0]);
      
      Alert.alert('Success', 'Report submitted successfully!', [
        {
          text: 'OK',
          onPress: () => {
            // Redirect to dashboard
            router.replace('/(tabs)');
          },
        },
      ]);
    } catch (error: any) {
      console.error('Error submitting report:', error);
      Alert.alert('Error', error.message || 'Failed to submit report. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <Animated.ScrollView
        entering={FadeInUp.duration(300)}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>
          <View style={styles.heroBadge}>
            <Zap size={18} color={COLORS.accent} />
            <Text style={styles.heroBadgeText}>Biosecurity Pulse</Text>
          </View>
          <Text style={styles.heroTitle}>Report an issue fast</Text>
          <Text style={styles.heroSubtitle}>
            Early signals for mortality, symptoms, feed/water changes, and growth stalls.
          </Text>
          <View style={styles.heroChips}>
            <View style={styles.heroChip}><Text style={styles.heroChipText}>15s to submit</Text></View>
            <View style={styles.heroChip}><Text style={styles.heroChipText}>High visibility</Text></View>
            <View style={styles.heroChip}><Text style={styles.heroChipText}>Biosecurity first</Text></View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Categories</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 12 }}>
            {CATEGORY_TEMPLATES.map((cat) => (
              <TouchableOpacity
                key={cat.id}
                activeOpacity={0.9}
                onPress={() => setSelectedCategory(cat)}
                style={[
                  styles.categoryCard,
                  selectedCategory.id === cat.id && styles.categoryCardActive,
                ]}
              >
                <LinearGradient
                  colors={cat.gradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.categoryGradient}
                >
                  <View style={styles.categoryIcon}>{cat.icon}</View>
                  <Text style={styles.categoryTitle}>{cat.title}</Text>
                  <Text style={styles.categorySubtitle} numberOfLines={2}>{cat.placeholder}</Text>
                </LinearGradient>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Severity</Text>
          <View style={styles.severityRow}>
            {SEVERITIES.map((sev) => (
              <TouchableOpacity
                key={sev}
                onPress={() => setSeverity(sev)}
                style={[
                  styles.severityPill,
                  severity === sev && styles.severityPillActive,
                ]}
              >
                <Text style={[
                  styles.severityText,
                  severity === sev && styles.severityTextActive
                ]}>
                  {sev}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>


        { <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick templates</Text>
          <View style={styles.templateList}>
            {[
              'Batch not gaining expected weight over last week.',
              'Coughing and nasal discharge observed in north pen.',
            ].map((tpl, idx) => (
              <TouchableOpacity
                key={idx}
                style={styles.templateCard}
                onPress={() => applyTemplate(tpl)}
              >
                <Text style={styles.templateText}>{tpl}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View> }

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Details</Text>
          <View style={styles.inputCard}>
            <Text style={styles.inputLabel}>Headline</Text>
            <TextInput
              placeholder={selectedCategory.placeholder}
              placeholderTextColor={COLORS.textSub}
              style={styles.input}
              value={notes}
              onChangeText={setNotes}
              multiline
            />
            <View style={styles.rowInputs}>
              <View style={styles.smallInputWrapper}>
                <Text style={styles.inputLabel}>Shed / Barn</Text>
                <TextInput
                  placeholder="Shed 2"
                  placeholderTextColor={COLORS.textSub}
                  style={styles.input}
                  value={shed}
                  onChangeText={setShed}
                />
              </View>
              <View style={styles.smallInputWrapper}>
                <Text style={styles.inputLabel}>Count</Text>
                <TextInput
                  placeholder="e.g., 5"
                  placeholderTextColor={COLORS.textSub}
                  style={styles.input}
                  value={count}
                  onChangeText={setCount}
                  keyboardType="numeric"
                />
              </View>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Symptom chips</Text>
          <View style={styles.chipGrid}>
            {SYMPTOM_CHIPS.map((chip) => (
              <TouchableOpacity
                key={chip}
                style={[styles.chip, selectedSymptoms.includes(chip) && styles.chipActive]}
                onPress={() => toggleSymptom(chip)}
              >
                <Text style={[styles.chipText, selectedSymptoms.includes(chip) && styles.chipTextActive]}>{chip}</Text>
              </TouchableOpacity>
            ))}
          </View>
          {selectedSymptoms.length > 0 && (
            <Text style={styles.selectedSymptoms}>
              Selected: {selectedSymptoms.join(', ')}
            </Text>
          )}
        </View>


        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Preview</Text>
          <LinearGradient
            colors={getGradient()}
            style={styles.previewCard}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Text style={styles.previewTitle}>{composedTitle}</Text>
            <Text style={styles.previewSubtitle}>{notes || selectedCategory.placeholder}</Text>
            <View style={styles.previewRow}>
              <Text style={styles.previewLabel}>Severity:</Text>
              <Text style={styles.previewValue}>{severity}</Text>
            </View>
            <View style={styles.previewRow}>
              <Text style={styles.previewLabel}>Shed:</Text>
              <Text style={styles.previewValue}>{shed || 'N/A'}</Text>
            </View>
            <View style={styles.previewRow}>
              <Text style={styles.previewLabel}>Count:</Text>
              <Text style={styles.previewValue}>{count || 'N/A'}</Text>
            </View>
            <View style={styles.previewRow}>
              <Text style={styles.previewLabel}>Symptoms:</Text>
              <Text style={styles.previewValue}>{selectedSymptoms.join(', ') || 'N/A'}</Text>
            </View>
          </LinearGradient>
        </View>

        <TouchableOpacity
          activeOpacity={0.9}
          style={[styles.submitBtn, isSubmitting && styles.submitBtnDisabled]}
          onPress={handleSubmitReport}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.submitText}>Submit Report</Text>
          )}
        </TouchableOpacity>
      </Animated.ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 60,
  },
  hero: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.chip,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  heroBadgeText: {
    color: COLORS.textMain,
    fontSize: 12,
    fontWeight: '700',
  },
  heroTitle: {
    color: COLORS.textMain,
    fontSize: 24,
    fontWeight: '800',
    marginTop: 12,
  },
  heroSubtitle: {
    color: COLORS.textSub,
    marginTop: 6,
    lineHeight: 20,
  },
  heroChips: {
    flexDirection: 'row',
    gap: 10,
    flexWrap: 'wrap',
    marginTop: 12,
  },
  heroChip: {
    backgroundColor: COLORS.chip,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  heroChipText: {
    color: COLORS.textMain,
    fontWeight: '700',
    fontSize: 12,
  },
  section: {
    marginTop: 16,
  },
  sectionTitle: {
    color: COLORS.textMain,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 8,
  },
  categoryCard: {
    width: 220,
    height: 140,
    marginRight: 12,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  categoryCardActive: {
    borderColor: '#fbbf24',
  },
  categoryGradient: {
    flex: 1,
    padding: 14,
    justifyContent: 'space-between',
  },
  categoryIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  categoryTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
  },
  categorySubtitle: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 12,
    lineHeight: 16,
  },
  severityRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  severityPill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: COLORS.chip,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  severityPillActive: {
    backgroundColor: '#e0f2fe',
    borderColor: '#bfdbfe',
  },
  severityText: {
    color: COLORS.textSub,
    fontWeight: '700',
    fontSize: 13,
  },
  severityTextActive: {
    color: '#1d4ed8',
  },
  inputCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  inputLabel: {
    color: COLORS.textSub,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 4,
  },
  input: {
    backgroundColor: COLORS.chip,
    borderRadius: 10,
    padding: 10,
    color: COLORS.textMain,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  rowInputs: {
    flexDirection: 'row',
    gap: 10,
  },
  smallInputWrapper: {
    flex: 1,
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  chip: {
    backgroundColor: COLORS.chip,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: {
    borderColor: '#2563eb',
    backgroundColor: '#e0f2fe',
  },
  chipText: {
    color: COLORS.textMain,
    fontWeight: '700',
    fontSize: 12,
  },
  chipTextActive: {
    color: '#1d4ed8',
  },
  selectedSymptoms: {
    marginTop: 8,
    color: COLORS.textSub,
    fontSize: 12,
  },
  templateList: {
    gap: 8,
  },
  templateCard: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  templateText: {
    color: COLORS.textMain,
    fontSize: 13,
    lineHeight: 18,
  },
  previewCard: {
    borderRadius: 16,
    padding: 14,
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  previewTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
  },
  previewSubtitle: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 13,
    lineHeight: 18,
  },
  previewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  previewLabel: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 12,
  },
  previewValue: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  submitBtn: {
    marginTop: 20,
    backgroundColor: '#2563eb',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  submitBtnDisabled: {
    opacity: 0.6,
  },
  submitText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});

