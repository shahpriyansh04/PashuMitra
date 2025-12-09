import React, { useState, useEffect, useRef } from 'react';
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
  Modal,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { CameraView, useCameraPermissions } from 'expo-camera';
// DISABLED: Speech-to-text and text-to-speech functionality
// import * as Speech from 'expo-speech';
// import Voice, { SpeechResultsEvent, SpeechErrorEvent } from '@react-native-voice/voice';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { useAuth } from '@/context/AuthContext';
import {
  Mic, Camera, FileText, List, TrendingUp, Eye, Scan,
  RefreshCw, Zap, Volume2, StopCircle, X, ChevronDown, CheckCircle
} from 'lucide-react-native';
import { router } from 'expo-router';

// --- CONFIGURATION ---
const BASE_URL = 'http://172.16.211.2:3000';

// --- TYPES ---
type Tab = 'make' | 'view';
type LogType = 'voice' | 'inventory' | 'handwritten' | 'picklist' | 'manual' | 'viewlogs' | 'qrcode';
type LogFormType =
  | 'visitor_entry' | 'vehicle_entry' | 'vaccination' | 'mortality'
  | 'footbath_disinfection' | 'shed_disinfection' | 'water_disinfection'
  | 'waste_disposal' | 'disease_report' | 'morbidity' | 'egg_production'
  | 'feed_check' | 'general_note';

// --- API SETUP ---
const api = axios.create({ 
  baseURL: BASE_URL, 
  headers: { 'Content-Type': 'application/json' } 
});

api.interceptors.request.use(async (config) => {
  try {
    const jsonValue = await AsyncStorage.getItem('@auth_user');
    const token = jsonValue != null ? JSON.parse(jsonValue).token : null;
    if (token) config.headers.Authorization = `Bearer ${token}`;
  } catch (e) { 
    console.error(e); 
  }
  return config;
}, (error) => Promise.reject(error));

// --- CONSTANTS ---
const activityOptions = [
  { value: 'visitor_entry', label: 'Visitor Entry' },
  { value: 'vehicle_entry', label: 'Vehicle Entry' },
  { value: 'vaccination', label: 'Vaccination Drive' },
  { value: 'mortality', label: 'Mortality' },
  { value: 'feed_check', label: 'Feed Check' },
  { value: 'shed_disinfection', label: 'Cleaning/Disinfection' },
  { value: 'general_note', label: 'General Note' },
];

export default function LogsScreen() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>('make');
  const [logType, setLogType] = useState<LogType | null>(null);
  const [selectedActivityType, setSelectedActivityType] = useState<string>('');
  const [description, setDescription] = useState('');
  
  // Camera States
  const [permission, requestPermission] = useCameraPermissions();
  const [isCameraVisible, setIsCameraVisible] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [facing, setFacing] = useState<'back' | 'front'>('back');
  const [isUploading, setIsUploading] = useState(false);
  const cameraRef = useRef<CameraView>(null);

  // Voice & TTS States - DISABLED
  // const [isRecording, setIsRecording] = useState(false);
  // const [isSpeaking, setIsSpeaking] = useState(false);
  // const [transcribedText, setTranscribedText] = useState('');
  // const [partialResults, setPartialResults] = useState('');
  // const [isTranscribing, setIsTranscribing] = useState(false);

  // Data States
  const [activityLogs, setActivityLogs] = useState<any[]>([]);
  const [isLoadingLogs, setIsLoadingLogs] = useState(false);
  const [complianceData, setComplianceData] = useState<any>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisComplete, setAnalysisComplete] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [startDate, setStartDate] = useState(
    new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  );
  const [endDate, setEndDate] = useState(new Date().toISOString().slice(0, 10));

  // Detailed Form States
  const [showDetailedForm, setShowDetailedForm] = useState(false);
  const [formData, setFormData] = useState<any>({
    visitor_name: '',
    purpose: '',
    vehicle_number: '',
    vaccination_name: '',
    count: 0,
    location: 'poultry_shed_1',
    date: new Date().toISOString().slice(0, 10),
    time: '',
  });

  // Inventory Form States
  const [inventoryForm, setInventoryForm] = useState({
    type: 'food' as 'food' | 'tool',
    date_of_purchase: new Date().toISOString().slice(0, 10),
    name_of_product: '',
    source_of_purchase: '',
    quantity_of_purchase: '',
  });

  // --- FETCH DATA ---
  const fetchActivityLogs = async () => {
    try {
      setIsLoadingLogs(true);
      const jsonValue = await AsyncStorage.getItem('@auth_user');
      const userData = jsonValue != null ? JSON.parse(jsonValue) : null;
      const userId = userData?.id || user?.id;
      
      if (!userId) return;

      const response = await api.get(`/activity/get-by-farmer/${userId}`);
      const data = response.data?.data || response.data || [];
      
      // Get pending verifications from AsyncStorage
      const pendingData = await AsyncStorage.getItem('pendingInventoryVerifications');
      const pendingVerifications = pendingData ? JSON.parse(pendingData) : [];
      const pendingIds = new Set(pendingVerifications.map((item: any) => item.id));
      
      const transformed = data.map((log: any) => {
        const logId = log._id || log.id;
        const isInventoryLog = (log.activity_type || 'other') === 'inventory_log';
        const isPending = isInventoryLog && pendingIds.has(logId);
        
        return {
          id: logId,
          timestamp: log.entryDate || log.createdAt,
          type: log.activity_type || 'other',
          logType: log.activity_type || 'Manual',
          description: log.description || log.value || 'No description',
          metadata: { ...log.activity_json, ...log.meta },
          language: 'English',
          title: log.activity_type?.replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase()) || 'Activity Log',
          isPendingVerification: isPending,
        };
      });
      setActivityLogs(transformed);
    } catch (error) { 
      console.error('Error fetching logs:', error); 
    } finally { 
      setIsLoadingLogs(false); 
    }
  };

  const fetchComplianceData = async () => {
    try {
      setIsAnalyzing(true);
      setAnalysisError(null);
      
      const jsonValue = await AsyncStorage.getItem('@auth_user');
      const userData = jsonValue != null ? JSON.parse(jsonValue) : null;
      const userId = userData?.id || user?.id;
      
      if (!userId) {
        Alert.alert('Error', 'Please login to run compliance analysis');
        setIsAnalyzing(false);
        return;
      }

      const response = await api.get('/activity/compliance-analysis/', { 
        params: { farmer_id: userId },
        timeout: 30000,
      });
      
      const payload = response.data?.method_name || response.data?.data || response.data;

      if (!payload || typeof payload.overall_score === 'undefined') {
        throw new Error('Unexpected response from compliance analysis');
      }

      setComplianceData(payload);
      setAnalysisComplete(true);
      Alert.alert('Success', 'Compliance analysis completed!');
    } catch (error: any) { 
      console.error('Error fetching compliance:', error);
      const message = error?.response?.data?.message || error?.message || 'Analysis failed.';
      setAnalysisError(message);
      Alert.alert('Error', message);
    } finally { 
      setIsAnalyzing(false); 
    }
  };

  const handleAnalyzeLogs = async () => {
    await fetchComplianceData();
  };

  useEffect(() => {
    if (activeTab === 'view') { 
      fetchActivityLogs(); 
      fetchComplianceData(); 
    }
  }, [activeTab]);

  // Voice recognition setup - DISABLED
  // useEffect(() => {
  //   const onSpeechResults = (e: SpeechResultsEvent) => {
  //     if (e.value && e.value.length > 0) {
  //       setTranscribedText(e.value[0]);
  //       setIsTranscribing(false);
  //     }
  //   };

  //   const onSpeechPartialResults = (e: SpeechResultsEvent) => {
  //     if (e.value && e.value.length > 0) {
  //       setPartialResults(e.value[0]);
  //     }
  //   };

  //   const onSpeechError = (e: SpeechErrorEvent) => {
  //     console.error('Speech recognition error:', e.error);
  //     setIsRecording(false);
  //     setIsTranscribing(false);
  //     if (e.error?.message) {
  //       Alert.alert('Speech Error', e.error.message);
  //     }
  //   };

  //   const onSpeechEnd = () => {
  //     setIsRecording(false);
  //     if (partialResults && !transcribedText) {
  //       setTranscribedText(partialResults);
  //     }
  //     setIsTranscribing(false);
  //   };

  //   Voice.onSpeechResults = onSpeechResults;
  //   Voice.onSpeechPartialResults = onSpeechPartialResults;
  //   Voice.onSpeechError = onSpeechError;
  //   Voice.onSpeechEnd = onSpeechEnd;

  //   return () => {
  //     Voice.destroy().then(Voice.removeAllListeners);
  //   };
  // }, [partialResults, transcribedText]);

  // --- VOICE LOGIC --- DISABLED
  // const handleVoiceRecording = async () => {
  //   if (isRecording) {
  //     try {
  //       await Voice.stop();
  //       setIsRecording(false);
  //       setIsTranscribing(true);
  //       if (!transcribedText && partialResults) {
  //         setTranscribedText(partialResults);
  //       }
  //     } catch (error) {
  //       console.error('Error stopping voice:', error);
  //       setIsRecording(false);
  //       setIsTranscribing(false);
  //     }
  //   } else {
  //     try {
  //       setTranscribedText('');
  //       setPartialResults('');
  //       await Voice.start('en-US');
  //       setIsRecording(true);
  //     } catch (error: any) {
  //       console.error('Error starting voice:', error);
  //       Alert.alert('Error', 'Failed to start speech recognition. Please check microphone permissions.');
  //     }
  //   }
  // };

  // const speakText = () => {
  //   if (isSpeaking) {
  //     Speech.stop();
  //     setIsSpeaking(false);
  //   } else {
  //     setIsSpeaking(true);
  //     Speech.speak(transcribedText, {
  //       onDone: () => { setIsSpeaking(false) },
  //       onError: () => setIsSpeaking(false),
  //     });
  //   }
  // };

  // const saveVoiceLog = async () => {
  //   if (!transcribedText) return;
  //   try {
  //     // For inventory_log, use the special endpoint
  //     if (inventoryForm.type === 'food'  || inventoryForm.type==="tool") {
  //       try {
  //         await api.post('/activity/create-inventory-log', {
  //           activity_type: inventoryForm.type,
  //           value: transcribedText.trim(),
  //         });

  //         Alert.alert("Success", "Voice note saved!", [
  //           { text: 'OK', onPress: () => {
  //             setTranscribedText('');
  //             setPartialResults('');
  //             setLogType(null);
  //             fetchActivityLogs();
  //           }}
  //         ]);
  //         return; // Exit early on success
  //       } catch (error: any) {
  //         // Handle 409 as success case (pending verification for new source)
  //         if (error.response?.status === 409) {
  //           console.log('409 Response received (voice):', error.response?.data);

  //           // Extract pending ID from response
  //           const responseData = error.response?.data;
  //           const pendingId =
  //             responseData?.data?.activity?._id ||
  //             responseData?.data?.activity?.id ||
  //             responseData?.data?._id ||
  //             responseData?.data?.id ||
  //             responseData?._id ||
  //             responseData?.id ||
  //             responseData?.message?.match(/id[:\s]+([a-f0-9]{24})/i)?.[1];

  //           console.log('Extracted pending ID (voice):', pendingId);

  //           if (pendingId) {
  //             try {
  //               // Get existing pending items from AsyncStorage
  //               const existingData = await AsyncStorage.getItem('pendingInventoryVerifications');
  //               const pendingItems = existingData ? JSON.parse(existingData) : [];

  //               // Check if this ID already exists to avoid duplicates
  //               if (!pendingItems.some((item: any) => item.id === pendingId)) {
  //                 const newPendingItem = {
  //                   id: pendingId,
  //                   transcribed_text: transcribedText.trim(),
  //                   date_of_purchase: new Date().toISOString().slice(0, 10),
  //                   timestamp: new Date().toISOString(),
  //                 };

  //                 pendingItems.push(newPendingItem);
  //                 await AsyncStorage.setItem('pendingInventoryVerifications', JSON.stringify(pendingItems));

  //                 console.log('Saved to AsyncStorage (voice):', newPendingItem);
  //                 console.log('All pending items:', pendingItems);
  //               }
  //             } catch (storageError) {
  //               console.error('Error saving to AsyncStorage:', storageError);
  //             }
  //           }

  //           Alert.alert(
  //             'Pending Verification',
  //             'This is a new source! Your voice log has been submitted and is pending verification. It will be added to Verified Purchases after review.',
  //             [
  //               {
  //                 text: 'OK',
  //                 onPress: () => {
  //                   setTranscribedText('');
  //                   setPartialResults('');
  //                   setLogType(null);
  //                   fetchActivityLogs();
  //                 }
  //               }
  //             ]
  //           );
  //           return; // Exit early - don't treat as error
  //         } else {
  //           // Only throw if it's not a 409
  //           throw error;
  //         }
  //       }
  //     } else {
  //       // For other log types, use the standard endpoint
  //       await api.post('/activity/create', {
  //         value: transcribedText
  //       });

  //       Alert.alert("Success", "Voice note saved!", [
  //         { text: 'OK', onPress: () => {
  //           setTranscribedText('');
  //           setPartialResults('');
  //           setLogType(null);
  //           fetchActivityLogs();
  //         }}
  //       ]);
  //     }
  //   } catch (error: any) {
  //     Alert.alert("Error", error.response?.data?.message || 'Failed to save voice log');
  //   }
  // };

  // --- CAMERA LOGIC ---
  const openCamera = async () => {
    if (!permission) return;
    if (!permission.granted) {
      const result = await requestPermission();
      if (!result.granted) { 
        Alert.alert("Permission Required", "Camera access is needed."); 
        return; 
      }
    }
    setIsCameraVisible(true);
  };

  const takePicture = async () => {
    if (cameraRef.current) {
      try {
        const photo = await cameraRef.current.takePictureAsync({ quality: 0.5 });
        if (photo?.uri) { 
          setCapturedImage(photo.uri); 
          setIsCameraVisible(false); 
        }
      } catch (error) { 
        Alert.alert("Error", "Failed to take picture"); 
      }
    }
  };

  const savePhotoLog = async () => {
    if (!capturedImage) return;
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('note', { 
        uri: capturedImage, 
        name: 'photo.jpg', 
        type: 'image/jpeg' 
      } as any);
      
      await api.post('/activity/create-from-note', formData, { 
        headers: { 'Content-Type': 'multipart/form-data' } 
      });
      
      Alert.alert("Success", "Photo uploaded and processed!", [
        { text: 'OK', onPress: () => {
          setCapturedImage(null);
          setLogType(null);
          fetchActivityLogs();
        }}
      ]);
    } catch (error: any) {
      Alert.alert("Error", "Upload failed. " + (error.response?.data?.message || error.message));
    } finally { 
      setIsUploading(false); 
    }
  };

  // --- INVENTORY SAVE ---
  const handleSaveInventoryLog = async () => {
    if (!inventoryForm.name_of_product || !inventoryForm.source_of_purchase || !inventoryForm.quantity_of_purchase) {
      Alert.alert('Error', 'Please fill all required fields');
      return;
    }

    try {
      const activity_json = {
        type: inventoryForm.type,
        date_of_purchase: inventoryForm.date_of_purchase,
        name_of_product: inventoryForm.name_of_product,
        source_of_purchase: inventoryForm.source_of_purchase,
        quantity_of_purchase: inventoryForm.quantity_of_purchase,
      };
      
      await api.post('/activity/create-inventory-log', { 
        activity_type: 'inventory_log', 
        activity_json,
        entryDate: inventoryForm.date_of_purchase,
      });
      
      Alert.alert('Success', 'Inventory log saved successfully', [
        { text: 'OK', onPress: () => {
          setInventoryForm({
            type: 'food',
            date_of_purchase: new Date().toISOString().slice(0, 10),
            name_of_product: '',
            source_of_purchase: '',
            quantity_of_purchase: '',
          });
          setLogType(null);
          fetchActivityLogs();
        }}
      ]);
    } catch (error: any) {
      // Handle 409 as success case (pending verification for new source)
      if (error.response?.status === 409) {
        console.log('409 Response received:', error.response?.data);

        // Extract pending ID from response
        const responseData = error.response?.data;
        const pendingId =
          responseData?.data?.activity?._id ||
          responseData?.data?.activity?.id ||
          responseData?.data?._id ||
          responseData?.data?.id ||
          responseData?._id ||
          responseData?.id ||
          responseData?.message?.match(/id[:\s]+([a-f0-9]{24})/i)?.[1];

        console.log('Extracted pending ID:', pendingId);

        if (pendingId) {
          try {
            // Get existing pending items from AsyncStorage
            const existingData = await AsyncStorage.getItem('pendingInventoryVerifications');
            const pendingItems = existingData ? JSON.parse(existingData) : [];

            // Check if this ID already exists to avoid duplicates
            if (!pendingItems.some((item: any) => item.id === pendingId)) {
              const newPendingItem = {
                id: pendingId,
                name_of_product: inventoryForm.name_of_product,
                quantity_of_purchase: inventoryForm.quantity_of_purchase,
                source_of_purchase: inventoryForm.source_of_purchase,
                type: inventoryForm.type,
                date_of_purchase: inventoryForm.date_of_purchase,
                timestamp: new Date().toISOString(),
              };

              pendingItems.push(newPendingItem);
              await AsyncStorage.setItem('pendingInventoryVerifications', JSON.stringify(pendingItems));

              console.log('Saved to AsyncStorage:', newPendingItem);
              console.log('All pending items:', pendingItems);
            }
          } catch (storageError) {
            console.error('Error saving to AsyncStorage:', storageError);
          }
        }

        Alert.alert(
          'Pending Verification',
          'This is a new source! Your inventory log has been submitted and is pending verification. It will be added to Verified Purchases after review.',
          [
            {
              text: 'OK',
              onPress: () => {
                setInventoryForm({
                  type: 'food',
                  date_of_purchase: new Date().toISOString().slice(0, 10),
                  name_of_product: '',
                  source_of_purchase: '',
                  quantity_of_purchase: '',
                });
                setLogType(null);
                fetchActivityLogs();
              }
            }
          ]
        );
        return; // Exit early - don't treat as error
      }
      
      // For other errors, show error message
      Alert.alert('Error', error.response?.data?.message || 'Failed to save inventory log'); 
    }
  };
  const handleSavePicklistLog = async () => {
    if (!selectedActivityType || !description) {
      Alert.alert('Error', 'Please fill all fields');
      return;
    }

    try {
      const activity_json = showDetailedForm ? formData : { description };
      const entryDate = formData.date || new Date().toISOString();
      
      await api.post('/activity/create', { 
        activity_type: selectedActivityType, 
        activity_json, 
        entryDate 
      });
      
      Alert.alert('Success', 'Log entry saved successfully', [
        { text: 'OK', onPress: () => {
          setSelectedActivityType('');
          setDescription('');
          setShowDetailedForm(false);
          setFormData({
            visitor_name: '',
            purpose: '',
            vehicle_number: '',
            vaccination_name: '',
            count: 0,
            location: 'poultry_shed_1',
            date: new Date().toISOString().slice(0, 10),
            time: '',
          });
          setLogType(null);
          fetchActivityLogs();
        }}
      ]);
    } catch (error: any) { 
      Alert.alert('Error', error.response?.data?.message || 'Failed to save'); 
    }
  };

  // --- REPORT GENERATION ---
  const handleGenerateReport = async () => {
    try {
      setIsDownloading(true);

      // Get the logged-in farmer's ID
      const jsonValue = await AsyncStorage.getItem('@auth_user');
      if (!jsonValue) {
        Alert.alert('Error', 'Please login to generate report');
        setIsDownloading(false);
        return;
      }

      const userData = JSON.parse(jsonValue);
      const farmerId = userData?.id || user?.id;

      if (!farmerId) {
        Alert.alert('Error', 'Farmer ID not found. Please login again.');
        setIsDownloading(false);
        return;
      }

      Alert.alert('Generating Report', 'Fetching activity data...');

      // Fetch data from the API endpoint
      const response = await api.get(`/activity/get-by-farmer/${farmerId}`);

      console.log('Fetched Activity Data:', response.data);
      console.log('Number of activities:', response.data?.data?.length || 0);

      // Parse the API response data
      const apiActivities = response.data?.data || [];

      // Filter activities by date range
      const startDateObj = new Date(startDate);
      const endDateObj = new Date(endDate);
      endDateObj.setHours(23, 59, 59, 999);

      const filteredActivities = apiActivities.filter((activity: any) => {
        const activityDate = new Date(activity.entryDate || activity.createdAt);
        return activityDate >= startDateObj && activityDate <= endDateObj;
      });

      console.log('Filtered Activities:', filteredActivities.length);

      // Generate report summary
      const reportSummary = {
        totalActivities: filteredActivities.length,
        period: `${startDate} to ${endDate}`,
        farmerName: userData.name || 'Farmer',
        farmerId: farmerId,
        activityBreakdown: filteredActivities.reduce((acc: any, activity: any) => {
          const type = activity.activity_type || 'other';
          acc[type] = (acc[type] || 0) + 1;
          return acc;
        }, {}),
      };

      // For now, show a summary alert (in a real app, you'd generate PDF)
      Alert.alert(
        'Report Summary',
        `Total Activities: ${reportSummary.totalActivities}\n` +
        `Period: ${reportSummary.period}\n` +
        `Farmer: ${reportSummary.farmerName}\n\n` +
        `Activity Breakdown:\n` +
        Object.entries(reportSummary.activityBreakdown)
          .map(([type, count]) => `• ${type}: ${count}`)
          .join('\n') +
        // '\n\nNote: PDF generation requires additional setup for React Native.',
        [
          { text: 'OK' }
        ]
      );

      console.log('Report Summary:', reportSummary);
    } catch (error: any) {
      console.error('Error generating report:', error);
      Alert.alert('Error', 'Failed to generate report: ' + (error.message || 'Unknown error'));
    } finally {
      setIsDownloading(false);
    }
  };

  const showDateRangeSelector = () => {
    Alert.alert(
      'Select Report Period',
      'Choose date range for the report',
      [
        { 
          text: 'Last Week', 
          onPress: () => {
            const end = new Date();
            const start = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
            setStartDate(start.toISOString().slice(0, 10));
            setEndDate(end.toISOString().slice(0, 10));
            handleGenerateReport();
          }
        },
        { 
          text: 'Last Month', 
          onPress: () => {
            const end = new Date();
            const start = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
            setStartDate(start.toISOString().slice(0, 10));
            setEndDate(end.toISOString().slice(0, 10));
            handleGenerateReport();
          }
        },
        { 
          text: 'All Time', 
          onPress: () => {
            const end = new Date();
            const start = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000);
            setStartDate(start.toISOString().slice(0, 10));
            setEndDate(end.toISOString().slice(0, 10));
            handleGenerateReport();
          }
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  // --- RENDER DETAILED FORM ---
  const renderDetailedForm = () => {
    switch (selectedActivityType) {
      case 'visitor_entry':
        return (
          <View>
            <Input
              label="Visitor Name"
              value={formData.visitor_name}
              onChangeText={(text) => setFormData({ ...formData, visitor_name: text })}
              placeholder="Enter visitor name"
            />
            <Input
              label="Purpose"
              value={formData.purpose}
              onChangeText={(text) => setFormData({ ...formData, purpose: text })}
              placeholder="Purpose of visit"
            />
          </View>
        );
      case 'vehicle_entry':
        return (
          <View>
            <Input
              label="Vehicle Number"
              value={formData.vehicle_number}
              onChangeText={(text) => setFormData({ ...formData, vehicle_number: text })}
              placeholder="Enter vehicle number"
            />
            <Input
              label="Purpose"
              value={formData.purpose}
              onChangeText={(text) => setFormData({ ...formData, purpose: text })}
              placeholder="Purpose of visit"
            />
          </View>
        );
      case 'vaccination':
        return (
          <View>
            <Input
              label="Vaccination Name"
              value={formData.vaccination_name}
              onChangeText={(text) => setFormData({ ...formData, vaccination_name: text })}
              placeholder="Enter vaccine name"
            />
          </View>
        );
      case 'mortality':
        return (
          <View>
            <Input
              label="Count"
              value={formData.count.toString()}
              onChangeText={(text) => setFormData({ ...formData, count: parseInt(text) || 0 })}
              placeholder="Number of deaths"
              keyboardType="numeric"
            />
          </View>
        );
      default:
        return null;
    }
  };

  // --- RENDER MAKE LOG ---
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
              onPress={() => setLogType('inventory')}
            >
              <Camera size={40} color="#10b981" />
              <Text style={styles.logTypeTitle}>Inventory Log</Text>
              <Text style={styles.logTypeDesc}>Track purchases & stock</Text>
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

        {/* VOICE INPUT - DISABLED */}
        {logType === 'voice' && (
          <Card style={styles.logFormCard}>
            <Text style={styles.formTitle}>Voice Log Entry (Disabled)</Text>
            <Text style={styles.formSubtitle}>Voice entry functionality has been disabled.</Text>
            <Button
              title="Back to Options"
              onPress={() => {
                setLogType(null);
              }}
              variant="outline"
              style={styles.backButton}
            />
          </Card>
        )}
        {/* ORIGINAL VOICE INPUT CODE - COMMENTED OUT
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
              onPress={handleVoiceRecording}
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
                    <Text style={styles.voiceButtonSubText}>Tap to Stop</Text>
                  )}
                </>
              )}
            </TouchableOpacity>

            {isRecording && partialResults ? (
              <View style={styles.transcriptionContainer}>
                <Text style={styles.transcriptionLabel}>Hearing:</Text>
                <View style={[styles.transcriptionBox, { backgroundColor: '#fef3c7', borderColor: '#fcd34d' }]}>
                  <Text style={[styles.transcriptionText, { color: '#92400e' }]}>{partialResults}</Text>
                </View>
              </View>
            ) : null}

            {transcribedText ? (
              <View style={styles.transcriptionContainer}>
                <Text style={styles.transcriptionLabel}>Transcript:</Text>
                <View style={styles.transcriptionBox}>
                  <Text style={styles.transcriptionText}>{transcribedText}</Text>
                </View>

                <View style={styles.transcriptionActions}>
                  <TouchableOpacity style={styles.ttsButton} onPress={speakText}>
                    {isSpeaking ? <StopCircle size={20} color="#2563eb" /> : <Volume2 size={20} color="#2563eb" />}
                    <Text style={styles.ttsButtonText}>
                      {isSpeaking ? "Stop" : "Read Aloud"}
                    </Text>
                  </TouchableOpacity>

                  <Button
                    title="Save Log"
                    onPress={saveVoiceLog}
                    style={{ flex: 1, marginLeft: 8 }}
                  />
                </View>
              </View>
            ) : null}

            <Button
              title="Back to Options"
              onPress={() => {
                setLogType(null);
                setTranscribedText('');
                setPartialResults('');
                setIsRecording(false);
                setIsTranscribing(false);
              }}
              variant="outline"
              style={styles.backButton}
            />
          </Card>
        )}
        */}

        {/* INVENTORY INPUT */}
        {logType === 'inventory' && (
          <Card style={styles.logFormCard}>
            <Text style={styles.formTitle}>Inventory Log</Text>
            <Text style={styles.formSubtitle}>Track your purchases and stock</Text>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Type</Text>
              <View style={styles.segmentedControl}>
                <TouchableOpacity
                  style={[
                    styles.segmentButton,
                    inventoryForm.type === 'food' && styles.segmentButtonActive
                  ]}
                  onPress={() => setInventoryForm({ ...inventoryForm, type: 'food' })}
                >
                  <Text style={[
                    styles.segmentButtonText,
                    inventoryForm.type === 'food' && styles.segmentButtonTextActive
                  ]}>
                    Food
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.segmentButton,
                    inventoryForm.type === 'tool' && styles.segmentButtonActive
                  ]}
                  onPress={() => setInventoryForm({ ...inventoryForm, type: 'tool' })}
                >
                  <Text style={[
                    styles.segmentButtonText,
                    inventoryForm.type === 'tool' && styles.segmentButtonTextActive
                  ]}>
                    Tool
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            <Input
              label="Date of Purchase"
              value={inventoryForm.date_of_purchase}
              onChangeText={(text) => setInventoryForm({ ...inventoryForm, date_of_purchase: text })}
              placeholder="YYYY-MM-DD"
            />

            <Input
              label="Name of Product"
              value={inventoryForm.name_of_product}
              onChangeText={(text) => setInventoryForm({ ...inventoryForm, name_of_product: text })}
              placeholder="e.g., Feed, Medicine, etc."
            />

            <Input
              label="Source of Purchase"
              value={inventoryForm.source_of_purchase}
              onChangeText={(text) => setInventoryForm({ ...inventoryForm, source_of_purchase: text })}
              placeholder="e.g., XYZ Suppliers"
            />

            <Input
              label="Quantity of Purchase"
              value={inventoryForm.quantity_of_purchase}
              onChangeText={(text) => setInventoryForm({ ...inventoryForm, quantity_of_purchase: text })}
              placeholder="e.g., 50 kg, 10 units, etc."
            />

            <Button
              title="Save Inventory Log"
              onPress={handleSaveInventoryLog}
              style={{ marginTop: 16 }}
            />

            <Button
              title="Back to Options"
              onPress={() => {
                setLogType(null);
                setInventoryForm({
                  type: 'food',
                  date_of_purchase: new Date().toISOString().slice(0, 10),
                  name_of_product: '',
                  source_of_purchase: '',
                  quantity_of_purchase: '',
                });
              }}
              variant="outline"
              style={styles.backButton}
            />
          </Card>
        )}

        {/* PICKLIST INPUT */}
        {logType === 'picklist' && (
          <Card style={styles.logFormCard}>
            <Text style={styles.formTitle}>Quick Log Entry</Text>

            <Text style={styles.label}>Select Activity Type</Text>
            <View style={styles.picklistGrid}>
              {activityOptions.map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.picklistOption,
                    selectedActivityType === option.value && styles.picklistOptionActive
                  ]}
                  onPress={() => setSelectedActivityType(option.value)}
                >
                  <Text style={[
                    styles.picklistText,
                    selectedActivityType === option.value && styles.picklistTextActive
                  ]}>
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {selectedActivityType && (
              <>
                <TouchableOpacity
                  style={styles.detailedFormToggle}
                  onPress={() => setShowDetailedForm(!showDetailedForm)}
                >
                  <Text style={styles.detailedFormToggleText}>
                    {showDetailedForm ? 'Hide' : 'Show'} Detailed Form
                  </Text>
                  <ChevronDown 
                    size={20} 
                    color="#2563eb" 
                    style={{ transform: [{ rotate: showDetailedForm ? '180deg' : '0deg' }] }}
                  />
                </TouchableOpacity>

                {showDetailedForm && renderDetailedForm()}

                <Input
                  label="Additional Details"
                  value={description}
                  onChangeText={setDescription}
                  placeholder="Enter additional details"
                  multiline
                  numberOfLines={3}
                />

                <Button
                  title="Save Log Entry"
                  onPress={handleSavePicklistLog}
                  style={{ marginTop: 12 }}
                />
              </>
            )}

            <Button
              title="Back to Options"
              onPress={() => {
                setLogType(null);
                setSelectedActivityType('');
                setDescription('');
                setShowDetailedForm(false);
              }}
              variant="outline"
              style={styles.backButton}
            />
          </Card>
        )}

        {/* VIEW LOGS */}
        {logType === 'viewlogs' && (
          <Card style={styles.logFormCard}>
            <View style={styles.viewLogsHeader}>
              <View>
                <Text style={styles.formTitle}>Browse Log Entries</Text>
                <Text style={styles.formSubtitle}>
                  {activityLogs.length} log entries from your farm
                </Text>
              </View>
              <Button
                title="Back"
                onPress={() => setLogType(null)}
                variant="outline"
                style={styles.backButtonSmall}
              />
            </View>

            {isLoadingLogs ? (
              <ActivityIndicator size="large" color="#2563eb" style={{ marginVertical: 40 }} />
            ) : activityLogs.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateText}>No logs found</Text>
                <Text style={styles.emptyStateSubText}>Start creating logs to see them here</Text>
              </View>
            ) : (
              <ScrollView 
                style={styles.logsListScrollable} 
                showsVerticalScrollIndicator={true}
                nestedScrollEnabled={true}
              >
                {activityLogs.map((log) => (
                  <View key={log.id} style={styles.logEntryCard}>
                    <View style={styles.logEntryHeader}>
                      <View style={styles.logTypebadge}>
                        <Text style={styles.logTypeBadgeText}>{log.logType}</Text>
                      </View>
                      <Text style={styles.logLanguageBadge}>{log.language}</Text>
                    </View>
                    
                    <Text style={styles.logEntryTitle}>{log.title}</Text>
                    <Text style={styles.logEntryDescription}>{log.description}</Text>
                    
                    {log.metadata && Object.keys(log.metadata).length > 0 && (
                      <View style={styles.metadataContainer}>
                        {Object.entries(log.metadata).slice(0, 3).map(([key, value]) => (
                          <Text key={key} style={styles.metadataText}>
                            <Text style={styles.metadataKey}>{key}: </Text>
                            {String(value)}
                          </Text>
                        ))}
                      </View>
                    )}
                    
                    {/* Pending Verification Badge */}
                    {log.isPendingVerification && (
                      <View style={styles.pendingBadge}>
                        <Text style={styles.pendingBadgeText}>⚠️ Pending Verification</Text>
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
            )}
          </Card>
        )}

        {/* CAMERA MODAL */}
        <Modal visible={isCameraVisible} animationType="slide">
          <View style={styles.cameraContainer}>
            <CameraView style={styles.camera} facing={facing} ref={cameraRef}>
              <View style={styles.cameraControls}>
                <TouchableOpacity 
                  style={styles.cameraCloseBtn} 
                  onPress={() => setIsCameraVisible(false)}
                >
                  <X size={28} color="#fff" />
                </TouchableOpacity>
                <View style={styles.cameraBottomBar}>
                  <TouchableOpacity 
                    onPress={() => setFacing(current => (current === 'back' ? 'front' : 'back'))}
                  >
                    <RefreshCw size={28} color="#fff" />
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.captureBtn} onPress={takePicture}>
                    <View style={styles.captureBtnInner} />
                  </TouchableOpacity>
                  <TouchableOpacity>
                    <Zap size={28} color="#fff" />
                  </TouchableOpacity>
                </View>
              </View>
            </CameraView>
          </View>
        </Modal>
      </View>
    );
  };

  // --- RENDER VIEW TAB ---
  const renderViewLogs = () => {
    return (
      <View style={styles.tabContent}>
        <Card style={styles.complianceCard}>
          <View style={styles.complianceHeader}>
            <TrendingUp size={24} color="#10b981" />
            <Text style={styles.tabTitle}>Compliance Analysis</Text>
          </View>

          {!analysisComplete && !isAnalyzing && (
            <View style={styles.analysisPrompt}>
              <Text style={styles.analysisPromptText}>
                Run compliance analysis to see your farm's biosecurity score and recommendations
              </Text>
              <Button
                title="Analyze Logs"
                onPress={handleAnalyzeLogs}
                style={{ marginTop: 12 }}
              />
            </View>
          )}

          {isAnalyzing && (
            <View style={styles.loadingContainer}>
              <ActivityIndicator color="#10b981" size="large" />
              <Text style={styles.loadingText}>Analyzing compliance logs...</Text>
            </View>
          )}

          {analysisError && (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>{analysisError}</Text>
              <Button
                title="Try Again"
                onPress={handleAnalyzeLogs}
                variant="outline"
                style={{ marginTop: 12 }}
              />
            </View>
          )}

          {analysisComplete && complianceData && !isAnalyzing && (
            <>
              <View style={styles.complianceScore}>
                <Text style={styles.scoreValue}>
                  {complianceData?.overall_score || '--'}%
                </Text>
                <Text style={styles.scoreLabel}>
                  {complianceData?.grade || 'Overall Compliance'}
                </Text>
              </View>

              {complianceData?.missed_tasks && complianceData.missed_tasks.length > 0 && (
                <>
                  <Text style={styles.sectionTitle}>Missed Tasks</Text>
                  {complianceData.missed_tasks.slice(0, 3).map((task: string, idx: number) => (
                    <View key={idx} style={styles.issueItem}>
                      <Text style={styles.issueText}>• {task}</Text>
                    </View>
                  ))}
                </>
              )}

              {complianceData?.suggestions && complianceData.suggestions.length > 0 && (
                <>
                  <Text style={styles.sectionTitle}>Improvement Suggestions</Text>
                  {complianceData.suggestions.slice(0, 3).map((suggestion: string, idx: number) => (
                    <View key={idx} style={styles.suggestionItem}>
                      <Text style={styles.suggestionText}>✓ {suggestion}</Text>
                    </View>
                  ))}
                </>
              )}

              <Button
                title="Refresh Analysis"
                onPress={handleAnalyzeLogs}
                variant="outline"
                style={{ marginTop: 16 }}
              />
            </>
          )}
        </Card>

        <Card style={styles.reportCard}>
          <Text style={styles.tabTitle}>Generate Report</Text>
          <Text style={styles.tabSubtitle}>
            Create comprehensive report with activity logs and compliance data
          </Text>

          <View style={styles.dateRangeContainer}>
            <View style={styles.dateInputContainer}>
              <Text style={styles.dateLabel}>From:</Text>
              <Text style={styles.dateValue}>{startDate}</Text>
            </View>
            <View style={styles.dateInputContainer}>
              <Text style={styles.dateLabel}>To:</Text>
              <Text style={styles.dateValue}>{endDate}</Text>
            </View>
          </View>

          <Button
            title={isDownloading ? "Generating..." : "Generate Report"}
            onPress={showDateRangeSelector}
            variant="secondary"
            size="large"
            style={{ marginTop: 16 }}
            disabled={isDownloading}
          />

          {isDownloading && (
            <View style={styles.downloadingContainer}>
              <ActivityIndicator color="#2563eb" />
              <Text style={styles.downloadingText}>Preparing report...</Text>
            </View>
          )}
        </Card>

        <Card style={styles.historyCard}>
          <Text style={styles.tabTitle}>Recent Activity Logs</Text>

          {isLoadingLogs ? (
            <ActivityIndicator size="large" color="#2563eb" style={{ marginVertical: 20 }} />
          ) : activityLogs.length === 0 ? (
            <Text style={styles.noLogsText}>No logs found. Start creating logs!</Text>
          ) : (
            activityLogs.slice(0, 10).map((log) => (
              <View key={log.id} style={styles.logItem}>
                <View style={styles.logTypebadge}>
                  <Text style={styles.logTypeBadgeText}>{log.logType}</Text>
                </View>
                <View style={styles.logContent}>
                  <Text style={styles.logActivity}>{log.title}</Text>
                  <Text style={styles.logDescription}>{log.description}</Text>
                  <Text style={styles.logTime}>
                    {new Date(log.timestamp).toLocaleString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </Text>
                </View>
              </View>
            ))
          )}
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
  transcriptionBox: {
    backgroundColor: '#ffffff',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  transcriptionText: {
    fontSize: 16,
    color: '#374151',
    lineHeight: 24,
    fontStyle: 'italic',
  },
  transcriptionActions: {
    flexDirection: 'row',
    gap: 12,
  },
  ttsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#2563eb',
    flex: 1,
    justifyContent: 'center',
  },
  ttsButtonText: {
    color: '#2563eb',
    fontWeight: '600',
    marginLeft: 6,
  },
  backButton: {
    marginTop: 16,
  },
  capturedImage: {
    width: '100%',
    height: 250,
    borderRadius: 12,
    marginBottom: 16,
  },
  photoActions: {
    flexDirection: 'row',
    gap: 10,
  },
  photoPlaceholder: {
    height: 150,
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  photoPlaceholderText: {
    color: '#9ca3af',
    marginTop: 8,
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
  detailedFormToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    backgroundColor: '#f0f9ff',
    borderRadius: 8,
    marginBottom: 12,
  },
  detailedFormToggleText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2563eb',
  },
  logsList: {
    maxHeight: 400,
    marginTop: 16,
  },
  logsListScrollable: {
    maxHeight: 500,
    marginTop: 16,
  },
  viewLogsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  backButtonSmall: {
    paddingHorizontal: 16,
    minWidth: 80,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyStateText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6b7280',
    marginBottom: 4,
  },
  emptyStateSubText: {
    fontSize: 14,
    color: '#9ca3af',
  },
  metadataContainer: {
    marginTop: 8,
    padding: 8,
    backgroundColor: '#f0f9ff',
    borderRadius: 6,
    borderLeftWidth: 3,
    borderLeftColor: '#2563eb',
  },
  metadataText: {
    fontSize: 12,
    color: '#374151',
    marginBottom: 2,
  },
  metadataKey: {
    fontWeight: '600',
    color: '#1e40af',
  },
  logEntryCard: {
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  logEntryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  logTypebadge: {
    backgroundColor: '#dbeafe',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  logTypeBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#2563eb',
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
  logEntryTimestamp: {
    fontSize: 12,
    color: '#9ca3af',
    fontWeight: '500',
    marginTop: 8,
  },
  cameraContainer: {
    flex: 1,
    backgroundColor: 'black',
  },
  camera: {
    flex: 1,
  },
  cameraControls: {
    flex: 1,
    justifyContent: 'space-between',
    padding: 20,
  },
  cameraCloseBtn: {
    alignSelf: 'flex-end',
    marginTop: 40,
    padding: 10,
    backgroundColor: 'rgba(0,0,0,0.4)',
    borderRadius: 20,
  },
  cameraBottomBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingBottom: 30,
  },
  captureBtn: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: 'rgba(255,255,255,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureBtnInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#fff',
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
  reportCard: {
    marginBottom: 16,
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
  logContent: {
    flex: 1,
    marginLeft: 12,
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
  noLogsText: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    marginVertical: 20,
    fontStyle: 'italic',
  },
  analysisPrompt: {
    padding: 20,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    alignItems: 'center',
  },
  analysisPromptText: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6b7280',
  },
  errorContainer: {
    padding: 20,
    backgroundColor: '#fee2e2',
    borderRadius: 12,
    alignItems: 'center',
  },
  errorText: {
    fontSize: 14,
    color: '#991b1b',
    textAlign: 'center',
    lineHeight: 20,
  },
  dateRangeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 16,
  },
  dateInputContainer: {
    flex: 1,
    backgroundColor: '#f9fafb',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  dateLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
    marginBottom: 4,
  },
  dateValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  downloadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    padding: 12,
    backgroundColor: '#f0f9ff',
    borderRadius: 8,
    gap: 8,
  },
  downloadingText: {
    fontSize: 14,
    color: '#2563eb',
    fontWeight: '500',
  },
  inputGroup: {
    marginBottom: 16,
  },
  segmentedControl: {
    flexDirection: 'row',
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
    padding: 4,
  },
  segmentButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 6,
  },
  segmentButtonActive: {
    backgroundColor: '#2563eb',
  },
  segmentButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
  },
  segmentButtonTextActive: {
    color: '#ffffff',
  },
  quickActionsOverlay: {
    position: 'absolute',
    top: 60,
    right: 16,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    minWidth: 200,
    zIndex: 1000,
  },
  quickActionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  quickActionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginLeft: 12,
  },
});