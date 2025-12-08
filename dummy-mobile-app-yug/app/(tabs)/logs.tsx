import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Modal,
  TextInput,
  Image,
  Platform
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Speech from 'expo-speech'; // TTS Package
import Voice, { SpeechResultsEvent, SpeechErrorEvent } from '@react-native-voice/voice'; // Speech-to-Text
import {
  Mic, Camera, List, TrendingUp, ChevronDown, X,
  CheckCircle, AlertTriangle, User, Car, Syringe,
  Skull, Droplets, Home, Trash2, Bug, Egg, Utensils, StickyNote,
  RefreshCw, Zap, Volume2, StopCircle
} from 'lucide-react-native';

// --- CONFIGURATION ---
// REPLACE with your PC's IP address
const BASE_URL = 'https://0a26f58abeb9.ngrok-free.app';

// --- TYPES ---
type TabType = 'make' | 'view' | 'compliance';
type LogInputType = 'form' | 'voice' | 'photo';
type LogFormType =
  | 'visitor_entry' | 'vehicle_entry' | 'vaccination' | 'mortality'
  | 'footbath_disinfection' | 'shed_disinfection' | 'water_disinfection'
  | 'waste_disposal' | 'disease_report' | 'morbidity' | 'egg_production'
  | 'feed_check' | 'general_note';

// --- CONSTANTS ---
const logTypeConfig: Record<LogFormType, { label: string; icon: any; color: string }> = {
  visitor_entry: { label: 'Visitor Entry', icon: User, color: '#2563eb' },
  vehicle_entry: { label: 'Vehicle Entry', icon: Car, color: '#9333ea' },
  vaccination: { label: 'Vaccination', icon: Syringe, color: '#16a34a' },
  mortality: { label: 'Mortality', icon: Skull, color: '#dc2626' },
  footbath_disinfection: { label: 'Footbath Disinfection', icon: Droplets, color: '#06b6d4' },
  shed_disinfection: { label: 'Shed Disinfection', icon: Home, color: '#d97706' },
  water_disinfection: { label: 'Water Disinfection', icon: Droplets, color: '#2563eb' },
  waste_disposal: { label: 'Waste Disposal', icon: Trash2, color: '#ea580c' },
  disease_report: { label: 'Disease Report', icon: Bug, color: '#dc2626' },
  morbidity: { label: 'Morbidity', icon: AlertTriangle, color: '#d97706' },
  egg_production: { label: 'Egg Production', icon: Egg, color: '#eab308' },
  feed_check: { label: 'Feed Check', icon: Utensils, color: '#10b981' },
  general_note: { label: 'General Note', icon: StickyNote, color: '#64748b' },
};

// --- API SETUP ---
const api = axios.create({ baseURL: BASE_URL, headers: { 'Content-Type': 'application/json' } });
api.interceptors.request.use(async (config) => {
  try {
    const jsonValue = await AsyncStorage.getItem('@auth_user');
    const token = jsonValue != null ? JSON.parse(jsonValue).token : null;
    if (token) config.headers.Authorization = `Bearer ${token}`;
  } catch (e) { console.error(e); }
  return config;
}, (error) => Promise.reject(error));

// --- MAIN COMPONENT ---
export default function LogsScreen() {
  const [activeTab, setActiveTab] = useState<TabType>('make');
  const [logInputType, setLogInputType] = useState<LogInputType>('form');
  const [selectedLogType, setSelectedLogType] = useState<LogFormType>('visitor_entry');
  const [showTypePicker, setShowTypePicker] = useState(false);

  // Camera States
  const [permission, requestPermission] = useCameraPermissions();
  const [isCameraVisible, setIsCameraVisible] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [facing, setFacing] = useState<'back' | 'front'>('back');
  const [isUploading, setIsUploading] = useState(false);
  const cameraRef = useRef<CameraView>(null);

  // Voice & TTS States
  const [isRecording, setIsRecording] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcribedText, setTranscribedText] = useState('');
  const [partialResults, setPartialResults] = useState('');

  // Data States
  const [activityLogs, setActivityLogs] = useState<any[]>([]);
  const [isLoadingLogs, setIsLoadingLogs] = useState(false);
  const [complianceData, setComplianceData] = useState<any>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // --- FORM STATES ---
  const [visitorForm, setVisitorForm] = useState({ visitor_name: '', purpose: '', ppe_used: 'yes', footbath_used: 'yes', entry_date: new Date().toISOString().slice(0, 10), entry_time: '', exit_date: '', exit_time: '' });
  const [vehicleForm, setVehicleForm] = useState({ vehicle_number: '', purpose: '', vehicle_disinfected: 'yes', entry_date: new Date().toISOString().slice(0, 10), entry_time: '', exit_date: '', exit_time: '' });
  const [vaccinationForm, setVaccinationForm] = useState({ vaccination_name: '', location: 'poultry_shed_1', date: new Date().toISOString().slice(0, 10), time: '' });
  const [mortalityForm, setMortalityForm] = useState({ date: new Date().toISOString().slice(0, 10), count: 0, disposal_method: '', mortality_percent: 0 });
  const [generalNoteForm, setGeneralNoteForm] = useState({ location: 'poultry_shed_1', note: '', date: new Date().toISOString().slice(0, 10), time: '' });

  // --- LOGIC ---
  const buildActivityJson = () => {
    switch (selectedLogType) {
      case 'visitor_entry': return { ...visitorForm };
      case 'vehicle_entry': return { ...vehicleForm };
      case 'vaccination': return { ...vaccinationForm };
      case 'mortality': return { ...mortalityForm };
      case 'general_note': return { ...generalNoteForm };
      default: return {};
    }
  };

  const fetchActivityLogs = async () => {
    try {
      setIsLoadingLogs(true);
      const jsonValue = await AsyncStorage.getItem('@auth_user');
      const user = jsonValue != null ? JSON.parse(jsonValue) : null;
      if (!user?.id) return;

      const response = await api.get(`/activity/get-by-farmer/${user.id}`);
      const data = response.data?.data || response.data || [];
      const transformed = data.map((log: any) => ({
        id: log._id || log.id,
        timestamp: log.entryDate || log.createdAt,
        type: log.activity_type || 'other',
        description: log.description || log.value || 'No description',
        metadata: { ...log.activity_json, ...log.meta },
      }));
      setActivityLogs(transformed);
    } catch (error) { console.error(error); } finally { setIsLoadingLogs(false); }
  };

  const fetchComplianceData = async () => {
    try {
      setIsAnalyzing(true);
      const jsonValue = await AsyncStorage.getItem('@auth_user');
      const user = jsonValue != null ? JSON.parse(jsonValue) : null;
      if (!user?.id) return;

      const response = await api.get('/activity/compliance-analysis/', { params: { farmer_id: user.id } });
      setComplianceData(response.data?.data || response.data);
    } catch (error) { console.error(error); } finally { setIsAnalyzing(false); }
  };

  useEffect(() => {
    if (activeTab === 'view') { fetchActivityLogs(); fetchComplianceData(); }
  }, [activeTab]);

  // Voice recognition setup
  useEffect(() => {
    const onSpeechResults = (e: SpeechResultsEvent) => {
      if (e.value && e.value.length > 0) {
        setTranscribedText(e.value[0]);
      }
    };

    const onSpeechPartialResults = (e: SpeechResultsEvent) => {
      if (e.value && e.value.length > 0) {
        setPartialResults(e.value[0]);
      }
    };

    const onSpeechError = (e: SpeechErrorEvent) => {
      console.error('Speech recognition error:', e.error);
      setIsRecording(false);
      if (e.error?.message) {
        Alert.alert('Speech Error', e.error.message);
      }
    };

    const onSpeechEnd = () => {
      setIsRecording(false);
    };

    Voice.onSpeechResults = onSpeechResults;
    Voice.onSpeechPartialResults = onSpeechPartialResults;
    Voice.onSpeechError = onSpeechError;
    Voice.onSpeechEnd = onSpeechEnd;

    return () => {
      Voice.destroy().then(Voice.removeAllListeners);
    };
  }, []);

  const handleSaveLog = async () => {
    try {
      const activity_json = buildActivityJson();
      const entryDate = activity_json.date || activity_json.entry_date || new Date().toISOString();
      await api.post('/activity/create', { activity_type: selectedLogType, activity_json, entryDate });
      Alert.alert('Success', 'Log Saved!');
    } catch (error: any) { Alert.alert('Error', error.response?.data?.message || 'Failed to save'); }
  };

  // --- CAMERA LOGIC ---
  const openCamera = async () => {
    if (!permission) return;
    if (!permission.granted) {
      const result = await requestPermission();
      if (!result.granted) { Alert.alert("Permission Required", "Camera access is needed."); return; }
    }
    setIsCameraVisible(true);
  };

  const takePicture = async () => {
    if (cameraRef.current) {
      try {
        const photo = await cameraRef.current.takePictureAsync({ quality: 0.5 });
        if (photo?.uri) { setCapturedImage(photo.uri); setIsCameraVisible(false); }
      } catch (error) { Alert.alert("Error", "Failed to take picture"); }
    }
  };

  const savePhotoLog = async () => {
    if (!capturedImage) return;
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('note', { uri: capturedImage, name: 'photo.jpg', type: 'image/jpeg' } as any);
      await api.post('/activity/create-from-note', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      Alert.alert("Success", "Photo uploaded and processed!");
      setCapturedImage(null);
      setLogInputType('form');
      fetchActivityLogs();
    } catch (error: any) {
      Alert.alert("Error", "Upload failed. " + (error.response?.data?.message || error.message));
    } finally { setIsUploading(false); }
  };

  // --- VOICE & TTS LOGIC ---
  const handleVoiceRecording = async () => {
    if (isRecording) {
      // STOP Recording
      try {
        await Voice.stop();
        setIsRecording(false);
        // Use partial results if final results haven't come through
        if (!transcribedText && partialResults) {
          setTranscribedText(partialResults);
        }
      } catch (error) {
        console.error('Error stopping voice:', error);
        setIsRecording(false);
      }
    } else {
      // START Recording
      try {
        setTranscribedText('');
        setPartialResults('');
        await Voice.start('en-US');
        setIsRecording(true);
      } catch (error: any) {
        console.error('Error starting voice:', error);
        Alert.alert('Error', 'Failed to start speech recognition. Please check microphone permissions.');
      }
    }
  };

  const speakText = () => {
    if (isSpeaking) {
      Speech.stop();
      setIsSpeaking(false);
    } else {
      setIsSpeaking(true);
      Speech.speak(transcribedText, {
        onDone: () => { setIsSpeaking(false) },
        onError: () => setIsSpeaking(false),
      });
    }
  };

  const saveVoiceLog = async () => {
    if (!transcribedText) return;
    try {
      // Hits the exact endpoint and structure as your cURL
      await api.post('/activity/create', {
        value: transcribedText
      });

      Alert.alert("Success", "Voice note saved!");
      setTranscribedText('');
      setLogInputType('form');
      fetchActivityLogs();
    } catch (error: any) {
      Alert.alert("Error", error.response?.data?.message || 'Failed to save voice log');
    }
  };

  // --- RENDERERS ---
  const renderForm = () => {
    switch (selectedLogType) {
      case 'visitor_entry': return (
        <View>
          <InputField label="Visitor Name" value={visitorForm.visitor_name} onChangeText={t => setVisitorForm({ ...visitorForm, visitor_name: t })} />
          <InputField label="Purpose" value={visitorForm.purpose} onChangeText={t => setVisitorForm({ ...visitorForm, purpose: t })} />
          <InputField label="Entry Date" value={visitorForm.entry_date} onChangeText={t => setVisitorForm({ ...visitorForm, entry_date: t })} />
        </View>
      );
      case 'general_note': return (
        <InputField label="Note" value={generalNoteForm.note} onChangeText={t => setGeneralNoteForm({ ...generalNoteForm, note: t })} multiline />
      );
      default: return <InputField label="Description/Details" value="" onChangeText={() => { }} placeholder="Enter details..." />;
    }
  };

  const renderCreateTab = () => (
    <View style={styles.tabContent}>
      <View style={styles.inputTypeRow}>
        {['form', 'voice', 'photo'].map((t) => (
          <TouchableOpacity key={t} style={[styles.inputTypeBtn, logInputType === t && styles.inputTypeBtnActive]} onPress={() => setLogInputType(t as any)}>
            {t === 'form' && <List size={20} color={logInputType === t ? '#fff' : '#666'} />}
            {t === 'voice' && <Mic size={20} color={logInputType === t ? '#fff' : '#666'} />}
            {t === 'photo' && <Camera size={20} color={logInputType === t ? '#fff' : '#666'} />}
            <Text style={[styles.inputTypeText, logInputType === t && { color: '#fff' }]}>{t.toUpperCase()}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* --- FORM INPUT --- */}
      {logInputType === 'form' && (
        <Card>
          <Text style={styles.sectionTitle}>Log Entry</Text>
          <TouchableOpacity style={styles.dropdown} onPress={() => setShowTypePicker(true)}>
            <Text style={styles.dropdownText}>{logTypeConfig[selectedLogType].label}</Text>
            <ChevronDown size={20} color="#666" />
          </TouchableOpacity>
          <View style={{ marginTop: 16 }}>{renderForm()}</View>
          <PrimaryButton title="Save Entry" onPress={handleSaveLog} style={{ marginTop: 20 }} />
        </Card>
      )}

      {/* --- VOICE INPUT --- */}
      {logInputType === 'voice' && (
        <Card>
          <Text style={styles.sectionTitle}>Voice Note</Text>
          <View style={{ alignItems: 'center', marginVertical: 20 }}>
            <TouchableOpacity
              style={[styles.micButton, isRecording && styles.micButtonActive]}
              onPress={handleVoiceRecording}
            >
              <Mic size={40} color="#fff" />
            </TouchableOpacity>
            <Text style={{ marginTop: 12, color: '#666' }}>
              {isRecording ? "Listening..." : "Tap to Speak"}
            </Text>
          </View>

          {/* Show partial results while recording */}
          {isRecording && partialResults ? (
            <View style={styles.transcriptContainer}>
              <Text style={styles.transcriptLabel}>Hearing:</Text>
              <View style={[styles.transcriptBox, { backgroundColor: '#fef3c7', borderColor: '#fcd34d' }]}>
                <Text style={[styles.transcriptText, { color: '#92400e' }]}>{partialResults}</Text>
              </View>
            </View>
          ) : null}

          {transcribedText ? (
            <View style={styles.transcriptContainer}>
              <Text style={styles.transcriptLabel}>Transcript:</Text>
              <View style={styles.transcriptBox}>
                <Text style={styles.transcriptText}>{transcribedText}</Text>
              </View>

              <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
                <TouchableOpacity style={styles.ttsButton} onPress={speakText}>
                  {isSpeaking ? <StopCircle size={20} color="#2563eb" /> : <Volume2 size={20} color="#2563eb" />}
                  <Text style={{ color: '#2563eb', fontWeight: '600', marginLeft: 6 }}>
                    {isSpeaking ? "Stop" : "Read Aloud"}
                  </Text>
                </TouchableOpacity>

                <PrimaryButton title="Send to API" onPress={saveVoiceLog} style={{ flex: 1 }} />
              </View>
            </View>
          ) : null}
        </Card>
      )}

      {/* --- PHOTO INPUT --- */}
      {logInputType === 'photo' && (
        <Card>
          <Text style={styles.sectionTitle}>Photo Event Log</Text>
          {capturedImage ? (
            <View>
              <Image source={{ uri: capturedImage }} style={{ width: '100%', height: 250, borderRadius: 12, marginBottom: 16 }} resizeMode="cover" />
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <TouchableOpacity style={[styles.outlineBtn, { flex: 1 }]} onPress={() => setCapturedImage(null)}>
                  <Text style={{ color: '#666', fontWeight: '600' }}>Retake</Text>
                </TouchableOpacity>
                <PrimaryButton title={isUploading ? "Uploading..." : "Upload Photo"} onPress={savePhotoLog} style={{ flex: 1, backgroundColor: isUploading ? '#93c5fd' : '#2563eb' }} />
              </View>
            </View>
          ) : (
            <>
              <View style={{ height: 150, backgroundColor: '#f3f4f6', borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
                <Camera size={48} color="#9ca3af" />
                <Text style={{ color: '#9ca3af', marginTop: 8 }}>No photo taken</Text>
              </View>
              <PrimaryButton title="Open Camera" onPress={openCamera} />
            </>
          )}
        </Card>
      )}

      {/* CAMERA MODAL */}
      <Modal visible={isCameraVisible} animationType="slide">
        <View style={{ flex: 1, backgroundColor: 'black' }}>
          <CameraView style={{ flex: 1 }} facing={facing} ref={cameraRef}>
            <View style={styles.cameraControlsContainer}>
              <TouchableOpacity style={styles.cameraCloseBtn} onPress={() => setIsCameraVisible(false)}><X size={28} color="#fff" /></TouchableOpacity>
              <View style={styles.cameraBottomBar}>
                <TouchableOpacity onPress={() => setFacing(current => (current === 'back' ? 'front' : 'back'))}><RefreshCw size={28} color="#fff" /></TouchableOpacity>
                <TouchableOpacity style={styles.captureBtn} onPress={takePicture}><View style={styles.captureBtnInner} /></TouchableOpacity>
                <TouchableOpacity><Zap size={28} color="#fff" /></TouchableOpacity>
              </View>
            </View>
          </CameraView>
        </View>
      </Modal>

      {/* Type Picker Modal */}
      <Modal visible={showTypePicker} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Activity Type</Text>
              <TouchableOpacity onPress={() => setShowTypePicker(false)}><X size={24} color="#000" /></TouchableOpacity>
            </View>
            <ScrollView>
              {(Object.keys(logTypeConfig) as LogFormType[]).map((key) => (
                <TouchableOpacity key={key} style={styles.modalItem} onPress={() => { setSelectedLogType(key); setShowTypePicker(false); }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    {React.createElement(logTypeConfig[key].icon, { size: 20, color: logTypeConfig[key].color })}
                    <Text style={{ fontSize: 16 }}>{logTypeConfig[key].label}</Text>
                  </View>
                  {selectedLogType === key && <CheckCircle size={18} color="green" />}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );

  const renderViewTab = () => (
    <View style={styles.tabContent}>
      <Card style={{ backgroundColor: '#f0fdf4', marginBottom: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <TrendingUp size={24} color="#10b981" />
          <Text style={styles.sectionTitle}>Compliance Score</Text>
        </View>
        {isAnalyzing ? <ActivityIndicator color="#10b981" /> : (
          <View style={{ alignItems: 'center' }}>
            <Text style={{ fontSize: 40, fontWeight: 'bold', color: '#10b981' }}>{complianceData?.overall_score || '--'}%</Text>
            <Text style={{ color: '#666' }}>{complianceData?.grade || 'No Grade'}</Text>
          </View>
        )}
      </Card>
      <Text style={styles.sectionTitle}>History</Text>
      {isLoadingLogs ? <ActivityIndicator size="large" color="#2563eb" /> : (
        activityLogs.map((log) => (
          <View key={log.id} style={styles.logItem}>
            <View style={[styles.badge, { backgroundColor: logTypeConfig[log.type as LogFormType]?.color || '#94a3b8' }]}>
              {logTypeConfig[log.type as LogFormType]?.icon && React.createElement(logTypeConfig[log.type as LogFormType].icon, { size: 12, color: '#fff' })}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '600', color: '#333' }}>{logTypeConfig[log.type as LogFormType]?.label || log.type}</Text>
              <Text style={{ fontSize: 12, color: '#666' }}>{log.description}</Text>
              <Text style={{ fontSize: 10, color: '#999', marginTop: 4 }}>{new Date(log.timestamp).toLocaleDateString()}</Text>
            </View>
          </View>
        ))
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.topTabs}>
        <TouchableOpacity style={[styles.tab, activeTab === 'make' && styles.activeTab]} onPress={() => setActiveTab('make')}>
          <Text style={[styles.tabText, activeTab === 'make' && styles.activeTabText]}>Make Log</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, activeTab === 'view' && styles.activeTab]} onPress={() => setActiveTab('view')}>
          <Text style={[styles.tabText, activeTab === 'view' && styles.activeTabText]}>Logs & Compliance</Text>
        </TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 50 }}>
        {activeTab === 'make' ? renderCreateTab() : renderViewTab()}
      </ScrollView>
    </View>
  );
}

// --- UI COMPONENTS ---
const Card = ({ children, style }: any) => (
  <View style={[{ backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 16, elevation: 2 }, style]}>{children}</View>
);
const InputField = ({ label, value, onChangeText, placeholder, multiline }: any) => (
  <View style={{ marginBottom: 12 }}>
    <Text style={styles.label}>{label}</Text>
    <TextInput style={[styles.input, multiline && { height: 80, textAlignVertical: 'top' }]} value={value} onChangeText={onChangeText} placeholder={placeholder} multiline={multiline} />
  </View>
);
const PrimaryButton = ({ title, onPress, style }: any) => (
  <TouchableOpacity style={[{ backgroundColor: '#2563eb', padding: 14, borderRadius: 10, alignItems: 'center' }, style]} onPress={onPress}>
    <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 16 }}>{title}</Text>
  </TouchableOpacity>
);

// --- STYLES ---
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6' },
  topTabs: { flexDirection: 'row', backgroundColor: '#fff', paddingTop: 20, borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
  tab: { flex: 1, paddingVertical: 16, alignItems: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  activeTab: { borderBottomColor: '#2563eb' },
  tabText: { fontSize: 14, fontWeight: '600', color: '#6b7280' },
  activeTabText: { color: '#2563eb' },
  tabContent: {},
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#111827', marginBottom: 16 },
  inputTypeRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  inputTypeBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, padding: 12, backgroundColor: '#fff', borderRadius: 10, borderWidth: 1, borderColor: '#e5e7eb' },
  inputTypeBtnActive: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  inputTypeText: { fontSize: 12, fontWeight: 'bold', color: '#666' },
  label: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 6 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, padding: 10, fontSize: 14 },
  dropdown: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12, borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, backgroundColor: '#f9fafb' },
  dropdownText: { fontSize: 16, fontWeight: '500', color: '#1f2937' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 16, borderTopRightRadius: 16, maxHeight: '60%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1, borderBottomColor: '#eee' },
  modalTitle: { fontSize: 16, fontWeight: 'bold' },
  modalItem: { flexDirection: 'row', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  logItem: { flexDirection: 'row', backgroundColor: '#fff', padding: 12, borderRadius: 10, marginBottom: 10, gap: 12, alignItems: 'center' },
  badge: { width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  outlineBtn: { borderWidth: 1, borderColor: '#d1d5db', padding: 14, borderRadius: 10, alignItems: 'center', backgroundColor: '#fff' },

  // Voice Styles
  micButton: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#2563eb', justifyContent: 'center', alignItems: 'center', elevation: 4 },
  micButtonActive: { backgroundColor: '#ef4444' },
  transcriptContainer: { marginTop: 20 },
  transcriptLabel: { fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 6 },
  transcriptBox: { backgroundColor: '#f0f9ff', padding: 12, borderRadius: 8, borderWidth: 1, borderColor: '#bae6fd' },
  transcriptText: { fontSize: 14, color: '#1e3a8a', lineHeight: 20 },
  ttsButton: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 10, borderWidth: 1, borderColor: '#2563eb', flex: 1, justifyContent: 'center', marginRight: 10 },

  // Camera Styles
  cameraControlsContainer: { flex: 1, justifyContent: 'space-between', padding: 20 },
  cameraCloseBtn: { alignSelf: 'flex-end', marginTop: 40, padding: 10, backgroundColor: 'rgba(0,0,0,0.4)', borderRadius: 20 },
  cameraBottomBar: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingBottom: 30 },
  captureBtn: { width: 70, height: 70, borderRadius: 35, backgroundColor: 'rgba(255,255,255,0.3)', justifyContent: 'center', alignItems: 'center' },
  captureBtnInner: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#fff' }
});