import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  TextInput,
  Image,
  ActivityIndicator,
} from 'react-native';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { useAuth } from '@/context/AuthContext';
import { mockActivityLogs } from '@/data/mockData';
import { Mic, Camera, FileText, List, FileDown, TrendingUp, Eye, Scan } from 'lucide-react-native';
import { router } from 'expo-router';

type Tab = 'make' | 'view';
type LogType = 'voice' | 'photo' | 'handwritten' | 'picklist' | 'manual' | 'viewlogs' | 'qrcode';

export default function LogsScreen() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>('make');
  const [logType, setLogType] = useState<LogType | null>(null);
  const [activityType, setActivityType] = useState('');
  const [description, setDescription] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcribedText, setTranscribedText] = useState('');
  const [savedLogs, setSavedLogs] = useState<any[]>([]);

  const activityOptions = [
    'Vehicle Entry',
    'Visitor Entry',
    'Vaccination Drive',
    'Vet Visit',
    'Feed Delivery',
    'Cleaning',
    'Equipment Maintenance',
  ];

  // Hardcoded logs for the View Logs section
  const hardcodedLogs = [
    {
      id: '1',
      type: 'text',
      language: 'Hindi',
      title: 'पशु स्वास्थ्य जांच',
      description: 'सभी मुर्गियों की सुबह की स्वास्थ्य जांच पूरी की गई। कोई बीमारी के लक्षण नहीं मिले।',
      timestamp: '2025-10-04T07:30:00Z',
      logType: 'Manual'
    },
    {
      id: '2',
      type: 'photo',
      language: 'English',
      title: 'Vaccination Documentation',
      description: 'Photo evidence of ND vaccine administration to batch B-102. All 150 birds completed.',
      timestamp: '2025-10-03T14:15:00Z',
      logType: 'Photo',
      imageNote: '📸 Photo: Vaccination bottles and batch records',
      imageUri: require('@/assets/images/vaccination.png')
    },
    {
      id: '3',
      type: 'text',
      language: 'English',
      title: 'Feed Delivery',
      description: 'Truck KL-10-AB-5678 delivered 2 tons of starter feed. Quality checked and stored in shed C.',
      timestamp: '2025-10-03T11:45:00Z',
      logType: 'Voice'
    },
    {
      id: '4',
      type: 'text',
      language: 'Hindi',
      title: 'सफाई कार्य',
      description: 'शेड A की पूरी सफाई और कीटाणुशोधन का काम सुबह 6 बजे से 9 बजे तक किया गया।',
      timestamp: '2025-10-02T09:00:00Z',
      logType: 'Manual'
    }
  ];

  const handleVoiceLog = () => {
    if (!isRecording && !isTranscribing) {
      // Start recording
      setIsRecording(true);
    } else if (isRecording) {
      // Stop recording and start transcribing
      setIsRecording(false);
      setIsTranscribing(true);
      
      // Simulate transcription process
      setTimeout(() => {
        setIsTranscribing(false);
        setTranscribedText('शाम 5:30 बजे 3 आगंतुक आए जिन्होंने प्रवेश करने से पहले PPE किट पहना था');
      }, 2000);
    }
  };

  const handlePhotoUpload = () => {
    Alert.alert('Photo Upload', 'Processing image... This will show detected events');
    setTimeout(() => {
      Alert.alert(
        'Events Detected',
        'At 5:30 PM, Vehicle KL-10-AB-1234 entered the farm\nAt 5:32 PM, Feed delivery person arrived'
      );
    }, 1500);
  };

  const handleHandwrittenUpload = () => {
    Alert.alert('OCR Processing', 'Handwritten notes will be converted to text');
  };

  const handleSaveLog = () => {
    if (!activityType || !description) {
      Alert.alert('Error', 'Please fill all fields');
      return;
    }

    Alert.alert('Success', 'Log entry saved successfully', [
      { text: 'OK', onPress: () => {
        setActivityType('');
        setDescription('');
        setLogType(null);
      }}
    ]);
  };

  const handleGenerateReport = () => {
    Alert.alert(
      'Generate Report',
      'Select time period for report generation',
      [
        { text: 'Last Week', onPress: () => generateReport('week') },
        { text: 'Last Month', onPress: () => generateReport('month') },
        { text: 'Custom Range', onPress: () => Alert.alert('Info', 'Custom date selector will be added') },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const generateReport = (period: string) => {
    Alert.alert('Generating...', 'Creating comprehensive 4-page PDF report with:\n• Farm Overview\n• Visitor & Vehicle Logs\n• Sensor Data\n• Compliance Analysis');
    setTimeout(() => {
      Alert.alert('Success', 'Report generated successfully! Saved to device.');
    }, 2000);
  };

  const renderMakeLog = () => {
    return (
      <View style={styles.tabContent}>
        <Text style={styles.tabTitle}>Make Log Entry</Text>
        <Text style={styles.tabSubtitle}>Choose your preferred input method</Text>

        {!logType && (
          <View style={styles.logTypeGrid}>
            <TouchableOpacity
              style={styles.logTypeCard}
              onPress={() => setLogType('voice')}
            >
              <Mic size={40} color="#2563eb" />
              <Text style={styles.logTypeTitle}>Voice Entry</Text>
              <Text style={styles.logTypeDesc}>Record in your language</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.logTypeCard}
              onPress={() => setLogType('photo')}
            >
              <Camera size={40} color="#10b981" />
              <Text style={styles.logTypeTitle}>Photo Log</Text>
              <Text style={styles.logTypeDesc}>Upload & auto-detect</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.logTypeCard}
              onPress={() => setLogType('handwritten')}
            >
              <FileText size={40} color="#f59e0b" />
              <Text style={styles.logTypeTitle}>Handwritten</Text>
              <Text style={styles.logTypeDesc}>OCR conversion</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.logTypeCard}
              onPress={() => setLogType('picklist')}
            >
              <List size={40} color="#8b5cf6" />
              <Text style={styles.logTypeTitle}>Quick Entry</Text>
              <Text style={styles.logTypeDesc}>From common tasks</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.logTypeCard}
              onPress={() => router.push('/qr-scanner')}
            >
              <Scan size={40} color="#ec4899" />
              <Text style={styles.logTypeTitle}>Scan QR Code</Text>
              <Text style={styles.logTypeDesc}>Scan visitor QR</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.logTypeCard, styles.viewLogsCard]}
              onPress={() => setLogType('viewlogs')}
            >
              <Eye size={40} color="#dc2626" />
              <Text style={styles.logTypeTitle}>View Logs</Text>
              <Text style={styles.logTypeDesc}>Browse past entries</Text>
            </TouchableOpacity>
          </View>
        )}

        {logType === 'voice' && (
          <Card style={styles.logFormCard}>
            <Text style={styles.formTitle}>Voice Log Entry</Text>
            <Text style={styles.formSubtitle}>Language: English (Change in settings)</Text>

            <TouchableOpacity
              style={[
                styles.voiceButton, 
                isRecording && styles.voiceButtonActive,
                isTranscribing && styles.voiceButtonTranscribing
              ]}
              onPress={handleVoiceLog}
              disabled={isTranscribing}
            >
              {isTranscribing ? (
                <>
                  <ActivityIndicator size={48} color="#ffffff" />
                  <Text style={styles.voiceButtonText}>Transcribing...</Text>
                </>
              ) : (
                <>
                  <Mic size={48} color="#ffffff" />
                  <Text style={styles.voiceButtonText}>
                    {isRecording ? 'Recording...' : 'Tap to Record'}
                  </Text>
                  {isRecording && (
                    <Text style={styles.voiceButtonSubText}>
                      Tap to Stop
                    </Text>
                  )}
                </>
              )}
            </TouchableOpacity>

            {transcribedText !== '' && (
              <View style={styles.transcriptionContainer}>
                <Text style={styles.transcriptionLabel}>Transcribed Text:</Text>
                <Text style={styles.transcriptionText}>{transcribedText}</Text>
                <View style={styles.transcriptionActions}>
                  <Button
                    title="Save Log"
                    onPress={() => {
                      // Create new log entry
                      const newLog = {
                        id: `voice_${Date.now()}`,
                        type: 'text',
                        language: 'Hindi',
                        title: 'आवाज़ से बना गया लॉग',
                        description: transcribedText,
                        timestamp: new Date().toISOString(),
                        logType: 'Voice'
                      };
                      
                      // Add to saved logs at the beginning (top)
                      setSavedLogs(prev => [newLog, ...prev]);
                      
                      Alert.alert('Success', 'Voice log saved successfully');
                      setTranscribedText('');
                      setLogType(null);
                    }}
                    style={{ flex: 1, marginRight: 8 }}
                  />
                  <Button
                    title="Record Again"
                    onPress={() => setTranscribedText('')}
                    variant="outline"
                    style={{ flex: 1, marginLeft: 8 }}
                  />
                </View>
              </View>
            )}

            <Button
              title="Back to Options"
              onPress={() => {
                setLogType(null);
                setTranscribedText('');
                setIsRecording(false);
                setIsTranscribing(false);
              }}
              variant="outline"
              style={styles.backButton}
            />
          </Card>
        )}

        {logType === 'photo' && (
          <Card style={styles.logFormCard}>
            <Text style={styles.formTitle}>Photo Documentation</Text>
            <Button
              title="Open Camera"
              onPress={handlePhotoUpload}
              variant="secondary"
            />
            <Button
              title="Upload from Gallery"
              onPress={handlePhotoUpload}
              variant="outline"
              style={{ marginTop: 12 }}
            />
            <Button
              title="Back to Options"
              onPress={() => setLogType(null)}
              variant="outline"
              style={styles.backButton}
            />
          </Card>
        )}

        {logType === 'handwritten' && (
          <Card style={styles.logFormCard}>
            <Text style={styles.formTitle}>Handwritten Notes Upload</Text>
            <Text style={styles.formSubtitle}>OCR will convert your notes to text</Text>
            <Button
              title="Upload Document"
              onPress={handleHandwrittenUpload}
              variant="secondary"
            />
            <Button
              title="Back to Options"
              onPress={() => setLogType(null)}
              variant="outline"
              style={styles.backButton}
            />
          </Card>
        )}

        {logType === 'picklist' && (
          <Card style={styles.logFormCard}>
            <Text style={styles.formTitle}>Quick Log Entry</Text>

            <Text style={styles.label}>Select Activity Type</Text>
            <View style={styles.picklistGrid}>
              {activityOptions.map((option) => (
                <TouchableOpacity
                  key={option}
                  style={[
                    styles.picklistOption,
                    activityType === option && styles.picklistOptionActive
                  ]}
                  onPress={() => setActivityType(option)}
                >
                  <Text style={[
                    styles.picklistText,
                    activityType === option && styles.picklistTextActive
                  ]}>
                    {option}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {activityType && (
              <>
                <Input
                  label="Details"
                  value={description}
                  onChangeText={setDescription}
                  placeholder="Enter name, vehicle number, or other details"
                  multiline
                  numberOfLines={3}
                />

                <Button
                  title="Save Log Entry"
                  onPress={handleSaveLog}
                  style={{ marginTop: 12 }}
                />
              </>
            )}

            <Button
              title="Back to Options"
              onPress={() => setLogType(null)}
              variant="outline"
              style={styles.backButton}
            />
          </Card>
        )}

        {logType === 'viewlogs' && (
          <Card style={styles.logFormCard}>
            <Text style={styles.formTitle}>Browse Log Entries</Text>
            <Text style={styles.formSubtitle}>Recent log entries from your farm</Text>

            <ScrollView style={styles.logsList} showsVerticalScrollIndicator={false}>
              {/* Show saved logs first (at the top) */}
              {savedLogs.map((log) => (
                <View key={log.id} style={styles.logEntryCard}>
                  <View style={styles.logEntryHeader}>
                    <View style={styles.logTypebadge}>
                      <Text style={styles.logTypeBadgeText}>{log.logType}</Text>
                    </View>
                    <Text style={styles.logLanguageBadge}>{log.language}</Text>
                  </View>
                  
                  <Text style={styles.logEntryTitle}>{log.title}</Text>
                  <Text style={styles.logEntryDescription}>{log.description}</Text>
                  
                  <Text style={styles.logEntryTimestamp}>
                    {new Date(log.timestamp).toLocaleString('en-IN', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </Text>
                </View>
              ))}
              
              {/* Then show hardcoded logs */}
              {hardcodedLogs.map((log) => (
                <View key={log.id} style={styles.logEntryCard}>
                  <View style={styles.logEntryHeader}>
                    <View style={styles.logTypebadge}>
                      <Text style={styles.logTypeBadgeText}>{log.logType}</Text>
                    </View>
                    <Text style={styles.logLanguageBadge}>{log.language}</Text>
                  </View>
                  
                  <Text style={styles.logEntryTitle}>{log.title}</Text>
                  <Text style={styles.logEntryDescription}>{log.description}</Text>
                  
                  {log.type === 'photo' && log.imageUri && (
                    <View style={styles.photoContainer}>
                      <Image 
                        source={typeof log.imageUri === 'string' ? { uri: log.imageUri } : log.imageUri}
                        style={styles.logImage}
                        resizeMode="cover"
                      />
                      <Text style={styles.photoCaption}>{log.imageNote}</Text>
                    </View>
                  )}
                  
                  {log.type === 'photo' && log.imageNote && !log.imageUri && (
                    <View style={styles.photoIndicator}>
                      <Text style={styles.photoIndicatorText}>{log.imageNote}</Text>
                    </View>
                  )}
                  
                  <Text style={styles.logEntryTimestamp}>
                    {new Date(log.timestamp).toLocaleString('en-IN', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </Text>
                </View>
              ))}
            </ScrollView>

            <Button
              title="Back to Options"
              onPress={() => setLogType(null)}
              variant="outline"
              style={styles.backButton}
            />
          </Card>
        )}
      </View>
    );
  };

  const renderViewLogs = () => {
    return (
      <View style={styles.tabContent}>
        <Card style={styles.reportCard}>
          <Text style={styles.tabTitle}>Generate Report & Analyze</Text>
          <Text style={styles.tabSubtitle}>
            Create comprehensive PDF report with compliance analysis
          </Text>

          <Button
            title="Generate Report"
            onPress={handleGenerateReport}
            variant="secondary"
            size="large"
            style={{ marginTop: 16 }}
          />
        </Card>

        <Card style={styles.complianceCard}>
          <View style={styles.complianceHeader}>
            <TrendingUp size={24} color="#10b981" />
            <Text style={styles.tabTitle}>Compliance Analysis</Text>
          </View>

          <View style={styles.complianceScore}>
            <Text style={styles.scoreValue}>87%</Text>
            <Text style={styles.scoreLabel}>Overall Compliance</Text>
          </View>

          <Text style={styles.sectionTitle}>Missed Tasks</Text>
          <View style={styles.issueItem}>
            <Text style={styles.issueText}>
              • Disinfection of vehicle entry not logged on 12th June
            </Text>
          </View>
          <View style={styles.issueItem}>
            <Text style={styles.issueText}>
              • Weekly health inspection incomplete for Batch B-103
            </Text>
          </View>

          <Text style={styles.sectionTitle}>Improvement Suggestions</Text>
          <View style={styles.suggestionItem}>
            <Text style={styles.suggestionText}>
              ✓ Ensure all incoming visitors are logged via QR code
            </Text>
          </View>
          <View style={styles.suggestionItem}>
            <Text style={styles.suggestionText}>
              ✓ Maintain consistent temperature logs in poultry shed
            </Text>
          </View>
          <View style={styles.suggestionItem}>
            <Text style={styles.suggestionText}>
              ✓ Schedule automated reminders for vaccination dates
            </Text>
          </View>
        </Card>

        <Card style={styles.historyCard}>
          <Text style={styles.tabTitle}>Recent Activity Logs</Text>

          {mockActivityLogs.map((log) => (
            <View key={log.id} style={styles.logItem}>
              <View style={styles.logTypebadge}>
                <Text style={styles.logTypeBadgeText}>{log.logType}</Text>
              </View>
              <View style={styles.logContent}>
                <Text style={styles.logActivity}>{log.activityType}</Text>
                <Text style={styles.logDescription}>{log.description}</Text>
                <Text style={styles.logTime}>
                  {new Date(log.logTimestamp).toLocaleString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </Text>
              </View>
            </View>
          ))}
        </Card>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'make' && styles.tabActive]}
          onPress={() => setActiveTab('make')}
        >
          <Text style={[styles.tabText, activeTab === 'make' && styles.tabTextActive]}>
            Make Log
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === 'view' && styles.tabActive]}
          onPress={() => setActiveTab('view')}
        >
          <Text style={[styles.tabText, activeTab === 'view' && styles.tabTextActive]}>
            Reports & Analysis
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {activeTab === 'make' ? renderMakeLog() : renderViewLogs()}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  tab: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: '#2563eb',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
  },
  tabTextActive: {
    color: '#2563eb',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  tabContent: {},
  tabTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  tabSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 4,
    marginBottom: 16,
  },
  logTypeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between',
  },
  logTypeCard: {
    width: '48%',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  viewLogsCard: {
    width: '100%',
    marginTop: 12,
    flex: 1,
  },
  logTypeTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginTop: 12,
  },
  logTypeDesc: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 4,
    textAlign: 'center',
  },
  logFormCard: {
    marginTop: 16,
  },
  formTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  formSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 16,
  },
  voiceButton: {
    backgroundColor: '#2563eb',
    borderRadius: 100,
    width: 120,
    height: 120,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginVertical: 24,
  },
  voiceButtonActive: {
    backgroundColor: '#ef4444',
  },
  voiceButtonTranscribing: {
    backgroundColor: '#f59e0b',
  },
  voiceButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 8,
    textAlign: 'center',
  },
  voiceButtonSubText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '400',
    marginTop: 4,
    textAlign: 'center',
  },
  backButton: {
    marginTop: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  picklistGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  picklistOption: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  picklistOptionActive: {
    backgroundColor: '#dbeafe',
    borderColor: '#2563eb',
  },
  picklistText: {
    fontSize: 14,
    color: '#6b7280',
  },
  picklistTextActive: {
    color: '#2563eb',
    fontWeight: '600',
  },
  reportCard: {
    marginBottom: 16,
  },
  complianceCard: {
    marginBottom: 16,
    backgroundColor: '#f0fdf4',
  },
  complianceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  complianceScore: {
    alignItems: 'center',
    paddingVertical: 20,
    marginBottom: 16,
    backgroundColor: '#ffffff',
    borderRadius: 12,
  },
  scoreValue: {
    fontSize: 48,
    fontWeight: '700',
    color: '#10b981',
  },
  scoreLabel: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginTop: 16,
    marginBottom: 8,
  },
  issueItem: {
    padding: 12,
    backgroundColor: '#fee2e2',
    borderRadius: 8,
    marginBottom: 8,
  },
  issueText: {
    fontSize: 13,
    color: '#991b1b',
    lineHeight: 18,
  },
  suggestionItem: {
    padding: 12,
    backgroundColor: '#dcfce7',
    borderRadius: 8,
    marginBottom: 8,
  },
  suggestionText: {
    fontSize: 13,
    color: '#166534',
    lineHeight: 18,
  },
  historyCard: {
    marginBottom: 16,
  },
  logItem: {
    flexDirection: 'row',
    padding: 12,
    backgroundColor: '#f9fafb',
    borderRadius: 8,
    marginBottom: 8,
  },
  logTypebadge: {
    backgroundColor: '#dbeafe',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    height: 24,
    marginRight: 12,
  },
  logTypeBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#2563eb',
  },
  logContent: {
    flex: 1,
  },
  logActivity: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  logDescription: {
    fontSize: 13,
    color: '#6b7280',
    marginTop: 2,
  },
  logTime: {
    fontSize: 12,
    color: '#9ca3af',
    marginTop: 4,
  },
  // New styles for View Logs section
  logsList: {
    flex: 1,
    marginTop: 16,
  },
  logEntryCard: {
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    flex: 1,
  },
  logEntryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  logLanguageBadge: {
    fontSize: 10,
    fontWeight: '600',
    color: '#6b7280',
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  logEntryTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  logEntryDescription: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
    marginBottom: 8,
  },
  photoIndicator: {
    backgroundColor: '#dbeafe',
    borderRadius: 8,
    padding: 8,
    marginBottom: 8,
  },
  photoIndicatorText: {
    fontSize: 12,
    color: '#1d4ed8',
    fontStyle: 'italic',
  },
  photoContainer: {
    marginVertical: 8,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#f3f4f6',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  logImage: {
    width: '100%',
    height: 150,
    borderRadius: 8,
    backgroundColor: '#f9fafb',
  },
  photoCaption: {
    fontSize: 12,
    color: '#1d4ed8',
    fontStyle: 'italic',
    padding: 10,
    backgroundColor: '#dbeafe',
    marginBottom: 4,
  },
  logEntryTimestamp: {
    fontSize: 12,
    color: '#9ca3af',
    fontWeight: '500',
    marginTop: 8,
    paddingBottom: 4,
  },
  // Voice transcription styles
  transcriptionContainer: {
    marginTop: 20,
    padding: 16,
    backgroundColor: '#f0fdf4',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#bbf7d0',
  },
  transcriptionLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#166534',
    marginBottom: 8,
  },
  transcriptionText: {
    fontSize: 16,
    color: '#374151',
    lineHeight: 24,
    backgroundColor: '#ffffff',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    fontStyle: 'italic',
  },
  transcriptionActions: {
    flexDirection: 'row',
    gap: 12,
  },
});
