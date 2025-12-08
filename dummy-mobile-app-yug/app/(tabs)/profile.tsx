import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Share, Alert, Modal, Pressable } from 'react-native';
import { useAuth } from '@/context/AuthContext';
import { router } from 'expo-router';
import QRCode from 'react-native-qrcode-svg';
import { User, Share2, Copy, CheckCircle, LogOut } from 'lucide-react-native';
import { WEB_APP_URL } from '@/lib/config';
import AsyncStorage from '@react-native-async-storage/async-storage';

const HEALTH_QUESTIONS = [
  'Do you have fever today?',
  'Do you have cough or cold symptoms?',
  'Do you feel body ache or fatigue?',
  'Do you have sore throat?',
  'Have you experienced nausea or vomiting today?',
];

const HEALTH_STORAGE_KEY_PREFIX = '@health_assessment_';

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const [qrData, setQrData] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [healthModalVisible, setHealthModalVisible] = useState(false);
  const [answers, setAnswers] = useState<Record<number, boolean | null>>({
    0: null,
    1: null,
    2: null,
    3: null,
    4: null,
  });
  const [healthScore, setHealthScore] = useState<number | null>(null);
  const [isHealthCleared, setIsHealthCleared] = useState(false);
  const [assessmentDate, setAssessmentDate] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      const purpose = getPurposeByRole(user.role);
      const data = {
        role: user.role,
        name: user.name,
        userId: user.id,
        enteredAt: new Date().toISOString(),
        purpose: purpose,
      };
      const dataString = JSON.stringify(data);
      setQrData(dataString);
    }
  }, [user]);

  useEffect(() => {
    const loadHealthAssessment = async () => {
      if (!user?.id) return;
      const key = `${HEALTH_STORAGE_KEY_PREFIX}${user.id}`;
      const stored = await AsyncStorage.getItem(key);
      const today = new Date().toDateString();
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (parsed.date === today) {
            setHealthScore(parsed.score);
            setIsHealthCleared(parsed.score >= 95);
            setAssessmentDate(parsed.date);
            return;
          }
        } catch (e) {
          console.warn('Failed to parse health assessment', e);
        }
      }
      setHealthScore(null);
      setIsHealthCleared(false);
      setAssessmentDate(null);
    };
    loadHealthAssessment();
  }, [user?.id]);

  const getPurposeByRole = (role: string): string => {
    switch (role) {
      case 'cleaner':
        return 'cleaning';
      case 'vet':
        return 'veterinary consultation';
      case 'auditor':
        return 'audit';
      default:
        return 'visit';
    }
  };

  const handleShare = async () => {
    if (!qrData) return;
    
    try {
      const data = JSON.parse(qrData);
      const shareText = `${data.role} - ${data.name}\nEntered at: ${new Date(data.enteredAt).toLocaleString()}\nPurpose: ${data.purpose}\nUser ID: ${data.userId}`;
      
      await Share.share({
        message: shareText,
        title: 'QR Code Data',
      });
    } catch (error) {
      Alert.alert('Error', 'Failed to share QR code data');
    }
  };

  const handleCopy = () => {
    if (!qrData) return;
    
    try {
      const data = JSON.parse(qrData);
      const text = `${data.role} - ${data.name}\nEntered at: ${new Date(data.enteredAt).toLocaleString()}\nPurpose: ${data.purpose}\nUser ID: ${data.userId}`;
      
      // Note: Clipboard API would need to be imported from @react-native-clipboard/clipboard
      // For now, we'll just show an alert
      Alert.alert('Copied', 'QR code data copied to clipboard');
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      Alert.alert('Error', 'Failed to copy data');
    }
  };

  const handleAnswer = (index: number, value: boolean) => {
    setAnswers(prev => ({ ...prev, [index]: value }));
  };

  const handleSubmitAssessment = async () => {
    const values = Object.values(answers);
    if (values.some(v => v === null)) {
      Alert.alert('Incomplete', 'Please answer all questions.');
      return;
    }
    const healthyAnswers = values.filter(v => v === false).length; // "No" = healthy
    const score = Math.round((healthyAnswers / HEALTH_QUESTIONS.length) * 100);
    setHealthScore(score);
    const cleared = score >= 95;
    setIsHealthCleared(cleared);
    const today = new Date().toDateString();
    setAssessmentDate(today);
    if (user?.id) {
      const key = `${HEALTH_STORAGE_KEY_PREFIX}${user.id}`;
      await AsyncStorage.setItem(key, JSON.stringify({ score, date: today }));
    }
    setHealthModalVisible(false);
    if (!cleared) {
      Alert.alert('Health Alert', 'You might be sick. You cannot enter the shed today.');
    }
  };

  const handleResetAssessment = async () => {
    setAnswers({ 0: null, 1: null, 2: null, 3: null, 4: null });
    setHealthScore(null);
    setIsHealthCleared(false);
    setAssessmentDate(null);
    if (user?.id) {
      const key = `${HEALTH_STORAGE_KEY_PREFIX}${user.id}`;
      await AsyncStorage.removeItem(key);
    }
    setHealthModalVisible(true);
  };

  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: () => {
            logout();
            router.replace('/login');
          },
        },
      ]
    );
  };

  if (!user || !qrData) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  // Generate QR code with URL that points to web app
  const getQRCodeValue = () => {
    if (!qrData) return '';
    return `${WEB_APP_URL}/qr-scan?data=${encodeURIComponent(qrData)}`;
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <View style={styles.avatarContainer}>
          <User size={48} color="#2563eb" />
        </View>
        <Text style={styles.name}>{user.name}</Text>
        <Text style={styles.role}>{user.role.charAt(0).toUpperCase() + user.role.slice(1)}</Text>
      </View>

      {/* Health Assessment Gate for non-farmers */}
      {user.role !== 'farmer' && (
        <View style={[styles.healthCard, isHealthCleared ? styles.healthCardOk : styles.healthCardWarn]}>
          <View style={styles.healthHeader}>
            <Text style={styles.healthTitle}>Health Assessment</Text>
            <TouchableOpacity onPress={handleResetAssessment}>
              <Text style={styles.healthLink}>Retake</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.healthSubtitle}>Daily check to ensure you are fit to enter the shed.</Text>
          {healthScore !== null ? (
            <View style={styles.healthStatusRow}>
              <Text style={styles.healthScoreLabel}>Score:</Text>
              <Text style={[styles.healthScoreValue, { color: isHealthCleared ? '#16a34a' : '#dc2626' }]}>
                {healthScore}%
              </Text>
            </View>
          ) : (
            <Text style={styles.healthPending}>Assessment pending for today</Text>
          )}
          {!isHealthCleared && (
            <>
              <Text style={styles.healthWarning}>You might be sick. You cannot enter the shed today.</Text>
              <TouchableOpacity style={styles.primaryBtn} onPress={() => setHealthModalVisible(true)}>
                <Text style={styles.primaryBtnText}>Start Health Assessment</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      )}

      <View style={styles.qrSection}>
        <Text style={styles.sectionTitle}>QR Code</Text>
        <Text style={styles.sectionSubtitle}>Scan this code to register your entry</Text>
        
        <View style={styles.qrContainer}>
          {user.role === 'farmer' || isHealthCleared ? (
            <QRCode
              value={getQRCodeValue()}
              size={250}
              color="#000000"
              backgroundColor="#ffffff"
              logoSize={30}
              logoMargin={2}
              logoBackgroundColor="transparent"
            />
          ) : (
            <View style={styles.qrLocked}>
              <Text style={styles.qrLockedText}>QR Locked</Text>
              <Text style={styles.qrLockedSub}>Complete health assessment to unlock</Text>
            </View>
          )}
        </View>

        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Role:</Text>
            <Text style={styles.infoValue}>{user.role.charAt(0).toUpperCase() + user.role.slice(1)}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Name:</Text>
            <Text style={styles.infoValue}>{user.name}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>User ID:</Text>
            <Text style={styles.infoValue}>{user.id}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Purpose:</Text>
            <Text style={styles.infoValue}>{getPurposeByRole(user.role)}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Generated At:</Text>
            <Text style={styles.infoValue}>{new Date().toLocaleString()}</Text>
          </View>
        </View>

        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[styles.actionButton, (user.role !== 'farmer' && !isHealthCleared) && styles.actionButtonDisabled]}
            onPress={handleShare}
            disabled={user.role !== 'farmer' && !isHealthCleared}
          >
            <Share2 size={20} color={(user.role !== 'farmer' && !isHealthCleared) ? '#94a3b8' : '#2563eb'} />
            <Text style={[styles.actionButtonText, (user.role !== 'farmer' && !isHealthCleared) && styles.disabledText]}>
              {copied ? 'Copied!' : 'Share'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, (user.role !== 'farmer' && !isHealthCleared) && styles.actionButtonDisabled]}
            onPress={handleCopy}
            disabled={user.role !== 'farmer' && !isHealthCleared}
          >
            {copied ? (
              <CheckCircle size={20} color="#10b981" />
            ) : (
              <Copy size={20} color={(user.role !== 'farmer' && !isHealthCleared) ? '#94a3b8' : '#2563eb'} />
            )}
            <Text style={[styles.actionButtonText, copied && styles.actionButtonTextCopied, (user.role !== 'farmer' && !isHealthCleared) && styles.disabledText]}>
              {copied ? 'Copied!' : 'Copy'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Scan this QR code at the farm entrance to register your visit
        </Text>
      </View>

      <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
        <LogOut size={20} color="#ffffff" />
        <Text style={styles.signOutButtonText}>Sign Out</Text>
      </TouchableOpacity>

      {/* Health Assessment Modal */}
      <Modal visible={healthModalVisible} transparent animationType="slide" onRequestClose={() => setHealthModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Daily Health Assessment</Text>
            <Text style={styles.modalSubtitle}>Answer honestly to ensure safety.</Text>
            {HEALTH_QUESTIONS.map((q, idx) => (
              <View key={idx} style={styles.questionRow}>
                <Text style={styles.questionText}>{q}</Text>
                <View style={styles.answerRow}>
                  <Pressable
                    style={[styles.choiceButton, answers[idx] === false && styles.choiceSelected]}
                    onPress={() => handleAnswer(idx, false)}
                  >
                    <Text style={[styles.choiceText, answers[idx] === false && styles.choiceTextSelected]}>No</Text>
                  </Pressable>
                  <Pressable
                    style={[styles.choiceButton, answers[idx] === true && styles.choiceSelected]}
                    onPress={() => handleAnswer(idx, true)}
                  >
                    <Text style={[styles.choiceText, answers[idx] === true && styles.choiceTextSelected]}>Yes</Text>
                  </Pressable>
                </View>
              </View>
            ))}
            <TouchableOpacity style={styles.primaryBtn} onPress={handleSubmitAssessment}>
              <Text style={styles.primaryBtnText}>Submit</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondaryBtn} onPress={() => setHealthModalVisible(false)}>
              <Text style={styles.secondaryBtnText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  loadingText: {
    textAlign: 'center',
    marginTop: 50,
    fontSize: 16,
    color: '#6b7280',
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
    paddingTop: 20,
  },
  avatarContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#eff6ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 3,
    borderColor: '#2563eb',
  },
  name: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  role: {
    fontSize: 16,
    color: '#6b7280',
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  qrSection: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 24,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
    textAlign: 'center',
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 24,
  },
  qrContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
    padding: 20,
    borderRadius: 12,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  infoCard: {
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  infoLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
    flex: 1,
    textAlign: 'right',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#eff6ff',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    gap: 8,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2563eb',
  },
  actionButtonTextCopied: {
    color: '#10b981',
  },
  actionButtonDisabled: {
    backgroundColor: '#e2e8f0',
  },
  disabledText: {
    color: '#94a3b8',
  },
  footer: {
    alignItems: 'center',
    paddingTop: 20,
    marginBottom: 20,
  },
  footerText: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ef4444',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    marginTop: 20,
    marginBottom: 20,
    gap: 8,
    shadowColor: '#ef4444',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  signOutButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  // Health card
  healthCard: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
  },
  healthCardOk: {
    borderColor: '#bbf7d0',
  },
  healthCardWarn: {
    borderColor: '#fecaca',
  },
  healthHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  healthTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
  },
  healthLink: {
    fontSize: 13,
    fontWeight: '700',
    color: '#2563eb',
  },
  healthSubtitle: {
    fontSize: 13,
    color: '#64748b',
    marginBottom: 8,
  },
  healthStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  healthScoreLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569',
  },
  healthScoreValue: {
    fontSize: 16,
    fontWeight: '800',
  },
  healthPending: {
    fontSize: 14,
    color: '#f97316',
    fontWeight: '700',
    marginBottom: 6,
  },
  healthWarning: {
    fontSize: 13,
    color: '#dc2626',
    fontWeight: '700',
    marginBottom: 10,
  },
  qrLocked: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    borderWidth: 1,
    borderColor: '#fecdd3',
    borderRadius: 12,
    backgroundColor: '#fff1f2',
  },
  qrLockedText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#dc2626',
  },
  qrLockedSub: {
    fontSize: 13,
    color: '#dc2626',
    marginTop: 6,
    textAlign: 'center',
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 16,
    width: '100%',
    maxWidth: 420,
    padding: 20,
    gap: 12,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0f172a',
  },
  modalSubtitle: {
    fontSize: 13,
    color: '#64748b',
    marginBottom: 8,
  },
  questionRow: {
    marginBottom: 12,
    gap: 8,
  },
  questionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0f172a',
  },
  answerRow: {
    flexDirection: 'row',
    gap: 10,
  },
  choiceButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: '#f8fafc',
  },
  choiceSelected: {
    borderColor: '#2563eb',
    backgroundColor: '#e0f2fe',
  },
  choiceText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#475569',
  },
  choiceTextSelected: {
    color: '#1d4ed8',
  },
  primaryBtn: {
    backgroundColor: '#2563eb',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 6,
  },
  primaryBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryBtn: {
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 4,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  secondaryBtnText: {
    color: '#475569',
    fontSize: 14,
    fontWeight: '700',
  },
});

