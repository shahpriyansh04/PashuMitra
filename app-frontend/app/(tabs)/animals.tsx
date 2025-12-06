import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Image,
  ActivityIndicator,
  Dimensions,
  TextInput
} from 'react-native';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { useAuth } from '@/context/AuthContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Mic, Camera, FileText, List, Eye, ChevronRight, TrendingUp, AlertTriangle, CheckCircle2 } from 'lucide-react-native';

// --- THEME CONSTANTS ---
const COLORS = {
  primary: '#007E2F',
  secondary: '#F9A825',
  background: '#E8F5E9', 
  surface: '#FFFFFF',
  text_primary: '#212121',
  text_secondary: '#424242',
  card_border: '#9CCB96', 
  success: '#388E3C',
  error: '#D32F2F',
  accent_light: '#dcfce7',
};

type Tab = 'make' | 'view';
type LogType = 'voice' | 'photo' | 'handwritten' | 'picklist' | 'manual' | 'viewlogs';

export default function LogsScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  
  // --- STATE ---
  const [activeTab, setActiveTab] = useState<Tab>('make');
  const [logType, setLogType] = useState<LogType | null>(null);
  const [activityType, setActivityType] = useState('');
  const [description, setDescription] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcribedText, setTranscribedText] = useState('');
  const [savedLogs, setSavedLogs] = useState<any[]>([]);

  const activityOptions = ['Vehicle Entry', 'Visitor Entry', 'Vaccination Drive', 'Vet Visit', 'Feed Delivery', 'Cleaning', 'Equipment Maintenance'];
  
  const hardcodedLogs = [
    { id: '1', type: 'text', title: 'Health Check', description: 'Routine inspection complete.', timestamp: '2025-10-04T07:30:00Z', logType: 'Manual', language: 'English' },
    { id: '2', type: 'photo', title: 'Vaccination', description: 'Batch B-102 completed.', timestamp: '2025-10-03T14:15:00Z', logType: 'Photo', language: 'English' },
  ];

  // --- HANDLERS ---

  const handleVoiceLog = () => {
    if (!isRecording && !isTranscribing) {
      // Start recording
      setIsRecording(true);
    } else if (isRecording) {
      // Stop recording and start transcribing
      setIsRecording(false);
      setIsTranscribing(true);
      
      // Simulate transcription
      setTimeout(() => {
        setIsTranscribing(false);
        setTranscribedText('शाम 5:30 बजे 3 आगंतुक आए जिन्होंने प्रवेश करने से पहले PPE किट पहना था');
      }, 2000);
    }
  };

  const handleSaveVoiceLog = () => {
    const newLog = {
      id: `voice_${Date.now()}`,
      type: 'text',
      language: 'Hindi',
      title: 'Voice Entry',
      description: transcribedText,
      timestamp: new Date().toISOString(),
      logType: 'Voice'
    };
    setSavedLogs(prev => [newLog, ...prev]);
    Alert.alert('Success', 'Voice log saved successfully');
    setTranscribedText('');
    setLogType(null);
  };

  const handleSavePicklistLog = () => {
    if (!activityType) {
      Alert.alert('Error', 'Please select an activity type');
      return;
    }

    const newLog = {
      id: `quick_${Date.now()}`,
      type: 'text',
      language: 'English',
      title: activityType,
      description: description || 'Quick entry logged.',
      timestamp: new Date().toISOString(),
      logType: 'Quick Entry'
    };
    
    setSavedLogs(prev => [newLog, ...prev]);
    Alert.alert('Success', 'Log entry saved successfully');
    setActivityType('');
    setDescription('');
    setLogType(null);
  };

  const handlePhotoUpload = () => {
    Alert.alert('Photo Upload', 'Processing image... This will show detected events');
    setTimeout(() => {
      Alert.alert('Events Detected', 'Vehicle KL-10-AB-1234 entered the farm');
    }, 1500);
  };

  const handleHandwrittenUpload = () => {
    Alert.alert('OCR Processing', 'Handwritten notes will be converted to text');
  };

  // --- RENDER FUNCTIONS ---

  const renderMakeLog = () => {
    return (
      <View style={styles.contentContainer}>
        <View style={styles.headerSection}>
          <Text style={styles.screenTitle}>Make Log Entry</Text>
          <Text style={styles.screenSubtitle}>Select an input method below</Text>
        </View>

        {!logType && (
          <View style={styles.gridContainer}>
            {/* Voice Card */}
            <TouchableOpacity style={styles.gridCard} onPress={() => setLogType('voice')} activeOpacity={0.7}>
              <View style={[styles.iconCircle, { backgroundColor: '#E3F2FD' }]}>
                <Mic size={28} color="#1565C0" />
              </View>
              <Text style={styles.cardTitle}>Voice Entry</Text>
              <Text style={styles.cardSubtitle}>Record in local language</Text>
            </TouchableOpacity>

            {/* Photo Card */}
            <TouchableOpacity style={styles.gridCard} onPress={() => setLogType('photo')} activeOpacity={0.7}>
              <View style={[styles.iconCircle, { backgroundColor: '#E8F5E9' }]}>
                <Camera size={28} color="#2E7D32" />
              </View>
              <Text style={styles.cardTitle}>Photo Log</Text>
              <Text style={styles.cardSubtitle}>Upload & auto-detect</Text>
            </TouchableOpacity>

            {/* Handwritten Card */}
            <TouchableOpacity style={styles.gridCard} onPress={() => setLogType('handwritten')} activeOpacity={0.7}>
              <View style={[styles.iconCircle, { backgroundColor: '#FFF8E1' }]}>
                <FileText size={28} color="#F9A825" />
              </View>
              <Text style={styles.cardTitle}>Handwritten</Text>
              <Text style={styles.cardSubtitle}>Scan paper notes</Text>
            </TouchableOpacity>

            {/* Quick Entry Card */}
            <TouchableOpacity style={styles.gridCard} onPress={() => setLogType('picklist')} activeOpacity={0.7}>
              <View style={[styles.iconCircle, { backgroundColor: '#F3E5F5' }]}>
                <List size={28} color="#7B1FA2" />
              </View>
              <Text style={styles.cardTitle}>Quick Entry</Text>
              <Text style={styles.cardSubtitle}>Common daily tasks</Text>
            </TouchableOpacity>

            {/* View Logs Full Width Card */}
            <TouchableOpacity
              style={[styles.gridCard, styles.fullWidthCard]}
              onPress={() => setLogType('viewlogs')}
              activeOpacity={0.7}
            >
              <View style={[styles.iconCircle, { backgroundColor: '#FFEBEE' }]}>
                <Eye size={28} color="#C62828" />
              </View>
              <View style={styles.fullWidthContent}>
                <Text style={styles.cardTitle}>View Past Logs</Text>
                <Text style={styles.cardSubtitle}>Browse history</Text>
              </View>
              <ChevronRight size={24} color={COLORS.card_border} />
            </TouchableOpacity>
          </View>
        )}

        {/* --- ACTIVE FORMS --- */}

        {/* 1. VOICE FORM */}
        {logType === 'voice' && (
          <View style={styles.activeFormCard}>
            <View style={styles.formHeader}>
               <Text style={styles.formTitle}>Voice Recorder</Text>
               <TouchableOpacity onPress={() => {
                 setLogType(null);
                 setTranscribedText('');
                 setIsRecording(false);
               }}>
                 <Text style={{color: COLORS.primary, fontWeight: '600'}}>Cancel</Text>
               </TouchableOpacity>
            </View>

            <TouchableOpacity 
              style={[
                styles.voiceRecorderContainer, 
                isRecording && { borderColor: COLORS.error, borderWidth: 2, backgroundColor: '#FEF2F2' }
              ]}
              onPress={handleVoiceLog}
              disabled={isTranscribing}
            >
               {isTranscribing ? (
                 <ActivityIndicator size="large" color={COLORS.secondary} />
               ) : (
                 <Mic size={64} color={isRecording ? COLORS.error : COLORS.primary} style={{opacity: isRecording ? 1 : 0.5}} />
               )}
               <Text style={{marginTop: 16, color: COLORS.text_secondary, fontWeight: '500'}}>
                 {isTranscribing ? 'Transcribing...' : isRecording ? 'Tap to Stop' : 'Tap to Start Recording'}
               </Text>
            </TouchableOpacity>

            {transcribedText !== '' && (
              <View style={styles.transcriptionBox}>
                <Text style={styles.transcriptionLabel}>TRANSCRIPTION:</Text>
                <Text style={styles.transcriptionText}>{transcribedText}</Text>
                <View style={{flexDirection: 'row', gap: 10, marginTop: 10}}>
                  <Button title="Save Entry" onPress={handleSaveVoiceLog} style={{flex: 1, backgroundColor: COLORS.primary}} />
                  <Button title="Retry" onPress={() => setTranscribedText('')} style={{flex: 1, backgroundColor: COLORS.secondary}} />
                </View>
              </View>
            )}
          </View>
        )}

        {/* 2. PHOTO FORM */}
        {logType === 'photo' && (
          <View style={styles.activeFormCard}>
            <View style={styles.formHeader}>
               <Text style={styles.formTitle}>Photo Documentation</Text>
               <TouchableOpacity onPress={() => setLogType(null)}>
                 <Text style={{color: COLORS.primary, fontWeight: '600'}}>Cancel</Text>
               </TouchableOpacity>
            </View>
            <View style={{gap: 12}}>
              <Button title="Open Camera" onPress={handlePhotoUpload} style={{backgroundColor: COLORS.primary}} />
              <Button title="Upload from Gallery" onPress={handlePhotoUpload} style={{backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.primary}} textStyle={{color: COLORS.primary}} />
            </View>
          </View>
        )}

        {/* 3. HANDWRITTEN FORM */}
        {logType === 'handwritten' && (
           <View style={styles.activeFormCard}>
            <View style={styles.formHeader}>
               <Text style={styles.formTitle}>Handwritten Notes</Text>
               <TouchableOpacity onPress={() => setLogType(null)}>
                 <Text style={{color: COLORS.primary, fontWeight: '600'}}>Cancel</Text>
               </TouchableOpacity>
            </View>
            <Button title="Upload Document" onPress={handleHandwrittenUpload} style={{backgroundColor: COLORS.secondary}} textStyle={{color: COLORS.text_primary}} />
          </View>
        )}

        {/* 4. PICKLIST / QUICK ENTRY FORM */}
        {logType === 'picklist' && (
          <View style={styles.activeFormCard}>
            <View style={styles.formHeader}>
               <Text style={styles.formTitle}>Quick Entry</Text>
               <TouchableOpacity onPress={() => {
                 setLogType(null);
                 setActivityType('');
                 setDescription('');
               }}>
                 <Text style={{color: COLORS.primary, fontWeight: '600'}}>Cancel</Text>
               </TouchableOpacity>
            </View>
            
            <Text style={styles.inputLabel}>Select Activity:</Text>
            <View style={styles.picklistGrid}>
              {activityOptions.map((opt) => (
                <TouchableOpacity 
                  key={opt} 
                  style={[
                    styles.picklistChip, 
                    activityType === opt && styles.picklistChipActive
                  ]} 
                  onPress={() => setActivityType(opt)}
                >
                  <Text style={[
                    styles.picklistChipText,
                    activityType === opt && styles.picklistChipTextActive
                  ]}>{opt}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {activityType !== '' && (
              <View style={{marginTop: 20}}>
                <Text style={styles.inputLabel}>Details (Optional):</Text>
                <TextInput
                  style={styles.textInput}
                  value={description}
                  onChangeText={setDescription}
                  placeholder="Enter specific details..."
                  multiline
                  numberOfLines={3}
                />
                <Button title="Save Entry" onPress={handleSavePicklistLog} style={{marginTop: 16, backgroundColor: COLORS.primary}} />
              </View>
            )}
          </View>
        )}

        {/* 5. VIEW LOGS LIST */}
        {logType === 'viewlogs' && (
           <View style={{flex:1}}>
             <TouchableOpacity onPress={() => setLogType(null)} style={{marginBottom: 10, flexDirection: 'row', alignItems: 'center'}}>
                <Text style={{color: COLORS.primary, fontWeight: 'bold', fontSize: 16}}>← Back to Menu</Text>
             </TouchableOpacity>
             
             {[...savedLogs, ...hardcodedLogs].map(log => (
               <View key={log.id} style={styles.logListCard}>
                  <View style={styles.logCardHeader}>
                    <Text style={[styles.logTypeBadge, { color: COLORS.primary, borderColor: COLORS.primary }]}>{log.logType}</Text>
                    <Text style={styles.logTimestamp}>{new Date(log.timestamp).toLocaleDateString()}</Text>
                  </View>
                  <Text style={styles.cardTitle}>{log.title}</Text>
                  <Text style={styles.cardSubtitle}>{log.description}</Text>
                  {log.language && (
                    <Text style={{fontSize: 10, color: '#666', marginTop: 4}}>Language: {log.language}</Text>
                  )}
               </View>
             ))}
           </View>
         )}
      </View>
    );
  };

  const renderReports = () => (
    <View style={styles.contentContainer}>
       <View style={styles.headerSection}>
        <Text style={styles.screenTitle}>Reports & Analysis</Text>
        <Text style={styles.screenSubtitle}>Performance overview</Text>
      </View>
      
      <View style={styles.activeFormCard}>
         <View style={{flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10}}>
           <TrendingUp color={COLORS.primary} size={24} />
           <Text style={styles.formTitle}>Compliance Score</Text>
         </View>
         <View style={{alignItems: 'center', padding: 20, backgroundColor: COLORS.background, borderRadius: 12}}>
            <Text style={{fontSize: 48, fontWeight: 'bold', color: COLORS.primary}}>87%</Text>
            <Text style={{color: COLORS.text_secondary}}>Good Standing</Text>
         </View>

         <View style={{marginTop: 20}}>
            <View style={styles.alertItem}>
              <AlertTriangle size={16} color={COLORS.error} />
              <Text style={{color: COLORS.error, marginLeft: 8, fontSize: 13}}>Missed disinfection on Oct 12</Text>
            </View>
            <View style={styles.successItem}>
              <CheckCircle2 size={16} color={COLORS.primary} />
              <Text style={{color: COLORS.primary, marginLeft: 8, fontSize: 13}}>All vaccinations up to date</Text>
            </View>
         </View>
      </View>
    </View>
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Pill Tab Switcher */}
      <View style={styles.tabContainer}>
        <View style={styles.tabPill}>
          <TouchableOpacity
            style={[styles.tabSegment, activeTab === 'make' && styles.tabSegmentActive]}
            onPress={() => { setActiveTab('make'); setLogType(null); }}
          >
            <Text style={[styles.tabText, activeTab === 'make' && styles.tabTextActive]}>Make Log</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tabSegment, activeTab === 'view' && styles.tabSegmentActive]}
            onPress={() => setActiveTab('view')}
          >
            <Text style={[styles.tabText, activeTab === 'view' && styles.tabTextActive]}>Reports</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {activeTab === 'make' ? renderMakeLog() : renderReports()}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  // --- Tabs ---
  tabContainer: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 10,
    backgroundColor: COLORS.background,
  },
  tabPill: {
    flexDirection: 'row',
    backgroundColor: '#Dcedc8',
    borderRadius: 25,
    padding: 4,
  },
  tabSegment: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 20,
  },
  tabSegmentActive: {
    backgroundColor: COLORS.surface,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text_secondary,
  },
  tabTextActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  // --- Content ---
  scrollContent: {
    paddingBottom: 100,
  },
  contentContainer: {
    paddingHorizontal: 20,
  },
  headerSection: {
    marginTop: 10,
    marginBottom: 20,
  },
  screenTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.text_primary,
  },
  screenSubtitle: {
    fontSize: 14,
    color: COLORS.text_secondary,
    marginTop: 4,
  },
  // --- Grid Layout ---
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  gridCard: {
    width: '48%',
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.card_border,
    alignItems: 'center', 
    marginBottom: 0,
  },
  fullWidthCard: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center', 
    justifyContent: 'flex-start',
    marginTop: 4,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text_primary,
    marginBottom: 4,
    textAlign: 'center', 
  },
  cardSubtitle: {
    fontSize: 12,
    color: COLORS.text_secondary,
    textAlign: 'center', 
  },
  fullWidthContent: {
    flex: 1,
    marginLeft: 16,
    alignItems: 'flex-start', 
  },
  // --- Forms ---
  activeFormCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.card_border,
  },
  formHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  formTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text_primary,
  },
  // Voice
  voiceRecorderContainer: {
    height: 180,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: COLORS.card_border,
  },
  transcriptionBox: {
    backgroundColor: '#F5F5F5',
    padding: 12,
    borderRadius: 8,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  transcriptionLabel: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#666',
    marginBottom: 4,
  },
  transcriptionText: {
    fontSize: 16,
    color: '#333',
    fontStyle: 'italic',
    marginBottom: 12,
  },
  // Picklist
  picklistGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  picklistChip: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.card_border,
    backgroundColor: COLORS.background,
  },
  picklistChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  picklistChipText: {
    fontSize: 13,
    color: COLORS.text_primary,
  },
  picklistChipTextActive: {
    color: '#FFF',
    fontWeight: '600',
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    color: COLORS.text_primary,
  },
  textInput: {
    backgroundColor: COLORS.background,
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.card_border,
    textAlignVertical: 'top',
    fontSize: 14,
  },
  // --- Log List ---
  logListCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.card_border,
    marginBottom: 10,
  },
  logCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  logTypeBadge: {
    fontSize: 10,
    borderWidth: 1,
    paddingHorizontal: 6,
    borderRadius: 4,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  logTimestamp: {
    fontSize: 12,
    color: '#999',
  },
  // --- Reports ---
  alertItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    backgroundColor: '#FEF2F2',
    borderRadius: 8,
    marginBottom: 8,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.error,
  },
  successItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    backgroundColor: '#F0FDF4',
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.primary,
  }
});