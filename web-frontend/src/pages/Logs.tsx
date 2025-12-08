import { useState, useEffect, useRef } from 'react';
import {
  FileText,
  Mic,
  List,
  Download,
  TrendingUp,
  AlertTriangle,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Upload,
  FileImage,
  Loader2,
  X,
  Shield,
  Search,
  Filter,
  CheckCircle2,
  Car,
  Syringe,
  Skull,
  Droplets,
  Home,
  Trash2,
  Bug,
  Egg,
  StickyNote,
  Utensils,
  ChevronDown,
  User,
  RefreshCw,
  Package,
} from 'lucide-react';
import pdfGenerationService from '../services/pdfGenerationService';
import api from '../services/api';
import toast, { Toaster } from 'react-hot-toast';
import { GlowCard } from '../components/ui/glow-card';
import { StatCard } from '../components/ui/stat-card';
import { GradientText } from '../components/ui/sparkles-text';
import { cn } from '../lib/utils';
import { useAuth } from '../context/AuthContext';

type TabType = 'make' | 'view' | 'compliance';
type LogInputType = 'notes' | 'form' | 'voice';
type LogFormType =
  | 'visitor_entry'
  | 'vehicle_entry'
  | 'vaccination'
  | 'mortality'
  | 'footbath_disinfection'
  | 'shed_disinfection'
  | 'water_disinfection'
  | 'waste_disposal'
  | 'disease_report'
  | 'morbidity'
  | 'egg_production'
  | 'feed_check'
  | 'general_note'
  | 'inventory_log';

const logTypeConfig: Record<LogFormType, { label: string; icon: any; color: string }> = {
  visitor_entry: { label: 'Visitor Entry', icon: User, color: 'blue' },
  vehicle_entry: { label: 'Vehicle Entry', icon: Car, color: 'purple' },
  vaccination: { label: 'Vaccination', icon: Syringe, color: 'green' },
  mortality: { label: 'Mortality', icon: Skull, color: 'red' },
  footbath_disinfection: { label: 'Footbath Disinfection', icon: Droplets, color: 'cyan' },
  shed_disinfection: { label: 'Shed Disinfection', icon: Home, color: 'amber' },
  water_disinfection: { label: 'Water Disinfection', icon: Droplets, color: 'blue' },
  waste_disposal: { label: 'Waste Disposal', icon: Trash2, color: 'orange' },
  disease_report: { label: 'Disease Report', icon: Bug, color: 'red' },
  morbidity: { label: 'Morbidity', icon: AlertTriangle, color: 'amber' },
  egg_production: { label: 'Egg Production', icon: Egg, color: 'yellow' },
  feed_check: { label: 'Feed Check', icon: Utensils, color: 'emerald' },
  general_note: { label: 'General Note', icon: StickyNote, color: 'slate' },
  inventory_log: { label: 'Inventory Log', icon: Package, color: 'indigo' },
};

const locationOptions = ['poultry_shed_1', 'poultry_shed_2', 'pig_pen_1', 'pig_pen_2'];
const wasteTypeOptions = ['litter', 'manure', 'plastic', 'feed_waste'];
const disposalMethodOptions = ['compost_pit', 'deep_burial', 'incineration', 'vendor_pickup'];

// Mortality disposal methods with detailed steps
const mortalityDisposalMethods = {
  burial: {
    label: 'Burial (Common & Farmer-Friendly)',
    steps: [
      'Dig a pit 3–4 feet deep, away from poultry sheds and water sources',
      'Place the dead bird inside the pit',
      'Cover the bird fully with soil',
      'Press firmly so dogs or wild animals cannot dig it up'
    ]
  },
  incineration: {
    label: 'Incineration (Burning)',
    steps: [
      'Place the dead bird in an incinerator or controlled burning pit',
      'Burn until the bird is completely turned into ash',
      'Dispose the ash in a designated waste area, away from sheds'
    ]
  },
  rendering: {
    label: 'Rendering (If available locally)',
    steps: [
      'Collect the dead bird using gloves/shovel',
      'Put it in a sealed container or bag',
      'Send it to an approved rendering facility',
      'Facility processes it using high heat into by-products'
    ]
  },
  composting: {
    label: 'Composting',
    steps: [
      'Put a layer of litter/manure/leaves at the bottom of the compost pit',
      'Place the dead bird on top',
      'Fully cover with dry organic material',
      'Leave undisturbed for several weeks for natural decomposition'
    ]
  }
};

const Logs = () => {
  const [activeTab, setActiveTab] = useState<TabType>('make');
  const [logInputType, setLogInputType] = useState<LogInputType>('form');
  const [selectedLogType, setSelectedLogType] = useState<LogFormType>('visitor_entry');
  const [isRecording, setIsRecording] = useState(false);
  const [transcribedText, setTranscribedText] = useState('');
  const [recognition, setRecognition] = useState<any>(null);
  const accumulatedTextRef = useRef('');
  const [isReportExpanded, setIsReportExpanded] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisComplete, setAnalysisComplete] = useState(false);
  const logsPerPage = 10;
  const user = useAuth();
  const [activityLogs, setActivityLogs] = useState<any[]>([]);
  const [isLoadingLogs, setIsLoadingLogs] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploadedFileUrl, setUploadedFileUrl] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [extractedLogs, setExtractedLogs] = useState<any[]>([]);
  const [startDate, setStartDate] = useState(() => {
    const date = new Date();
    date.setMonth(date.getMonth() - 1);
    return date.toISOString().slice(0, 10);
  });
  console.log(user);
  const [endDate, setEndDate] = useState(() => {
    return new Date().toISOString().slice(0, 10);
  });
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [selectedFilterTypes, setSelectedFilterTypes] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isDisposalModalOpen, setIsDisposalModalOpen] = useState(false);

  // Form states for different log types
  const [visitorForm, setVisitorForm] = useState({
    visitor_name: '', purpose: '', ppe_used: 'yes', footbath_used: 'yes',
    entry_date: new Date().toISOString().slice(0, 10), entry_time: '',
    exit_date: '', exit_time: ''
  });
  const [vehicleForm, setVehicleForm] = useState({
    vehicle_number: '', purpose: '', vehicle_disinfected: 'yes',
    entry_date: new Date().toISOString().slice(0, 10), entry_time: '',
    exit_date: '', exit_time: ''
  });
  const [vaccinationForm, setVaccinationForm] = useState({
    vaccination_name: '', location: 'poultry_shed_1',
    date: new Date().toISOString().slice(0, 10), time: ''
  });
  const [mortalityForm, setMortalityForm] = useState({
    date: new Date().toISOString().slice(0, 10), count: 0,
    disposal_method: '', mortality_percent: 0,
    checklist: [] as boolean[]
  });
  const [footbathForm, setFootbathForm] = useState({
    location: 'poultry_shed_1', status: 'yes',
    date: new Date().toISOString().slice(0, 10), time: ''
  });
  const [shedDisinfectionForm, setShedDisinfectionForm] = useState({
    location: 'poultry_shed_1', status: 'yes',
    date: new Date().toISOString().slice(0, 10), time: ''
  });
  const [waterDisinfectionForm, setWaterDisinfectionForm] = useState({
    date: new Date().toISOString().slice(0, 10), time: '', chlorine_added: 'yes'
  });
  const [wasteDisposalForm, setWasteDisposalForm] = useState({
    waste_type: 'litter', location: 'poultry_shed_1',
    disposal_method: 'compost_pit',
    date: new Date().toISOString().slice(0, 10), time: ''
  });
  const [diseaseReportForm, setDiseaseReportForm] = useState({
    location: 'poultry_shed_1', disease_name: '',
    date: new Date().toISOString().slice(0, 10), time: ''
  });
  const [morbidityForm, setMorbidityForm] = useState({
    morbidity_reported: ['']
  });
  const [eggProductionForm, setEggProductionForm] = useState({
    count_status: 'medium', defect_noticed: 'no'
  });
  const [feedCheckForm, setFeedCheckForm] = useState({
    date: new Date().toISOString().slice(0, 10), time: '', percentage: 0
  });
  const [generalNoteForm, setGeneralNoteForm] = useState({
    location: 'poultry_shed_1', note: '',
    date: new Date().toISOString().slice(0, 10), time: ''
  });
  const [inventoryForm, setInventoryForm] = useState({
    type: 'food', // 'food' or 'tool'
    source_of_purchase: '',
    date_of_purchase: new Date().toISOString().slice(0, 10),
    name_of_product: '',
    quantity_of_purchase: ''
  });

  // Compliance analysis data from API
  type ComplianceAchievement = {
    count: number;
    days_active: string[];
    last_activity: string;
  };

  type ComplianceFinding = {
    activity_type: string;
    severity: string;
    count: number;
    examples: string[];
    description: string;
  };

  type ComplianceKeyAchievement = {
    activity_type: string;
    streak_days: number;
    consistency_percentage: number;
    description: string;
  };

  type ComplianceIncident = {
    incident_type: string;
    count: number;
    last_incident: string;
    description: string;
  };

  type ComplianceRecommendation = {
    priority: string;
    title: string;
    description: string;
    action_items: string[];
    estimated_impact: string;
  };

  type ComplianceAnalysis = {
    farmer_id: string;
    overall_score: number;
    grade: string;
    calculated_at: string;
    achievements: {
      access_control?: ComplianceAchievement;
      health_management?: ComplianceAchievement;
      sanitation?: ComplianceAchievement;
      feed_management?: ComplianceAchievement;
      bio_security?: ComplianceAchievement;
      [key: string]: ComplianceAchievement | undefined;
    };
    areas_requiring_attention: ComplianceFinding[];
    key_achievements: ComplianceKeyAchievement[];
    risk_incidents: ComplianceIncident[];
    recommendations: ComplianceRecommendation[];
    total_activities: number;
    compliance_rate: number;
  };

  const [complianceData, setComplianceData] = useState<ComplianceAnalysis | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const buildActivityJson = (): any => {
    switch (selectedLogType) {
      case 'visitor_entry':
        return {
          visitor_name: visitorForm.visitor_name,
          purpose: visitorForm.purpose,
          ppe_used: visitorForm.ppe_used,
          footbath_used: visitorForm.footbath_used,
          entry_date: visitorForm.entry_date,
          entry_time: visitorForm.entry_time,
          exit_date: visitorForm.exit_date,
          exit_time: visitorForm.exit_time,
        };
      case 'vehicle_entry':
        return {
          vehicle_number: vehicleForm.vehicle_number,
          purpose: vehicleForm.purpose,
          vehicle_disinfected: vehicleForm.vehicle_disinfected,
          entry_date: vehicleForm.entry_date,
          entry_time: vehicleForm.entry_time,
          exit_date: vehicleForm.exit_date,
          exit_time: vehicleForm.exit_time,
        };
      case 'vaccination':
        return {
          vaccination_name: vaccinationForm.vaccination_name,
          location: vaccinationForm.location,
          date: vaccinationForm.date,
          time: vaccinationForm.time,
        };
      case 'mortality':
        return {
          date: mortalityForm.date,
          count: mortalityForm.count,
          disposal_method: mortalityForm.disposal_method,
          mortality_percent: mortalityForm.mortality_percent,
        };
      case 'footbath_disinfection':
        return {
          location: footbathForm.location,
          status: footbathForm.status,
          date: footbathForm.date,
          time: footbathForm.time,
        };
      case 'shed_disinfection':
        return {
          location: shedDisinfectionForm.location,
          status: shedDisinfectionForm.status,
          date: shedDisinfectionForm.date,
          time: shedDisinfectionForm.time,
        };
      case 'water_disinfection':
        return {
          date: waterDisinfectionForm.date,
          time: waterDisinfectionForm.time,
          chlorine_added: waterDisinfectionForm.chlorine_added,
        };
      case 'waste_disposal':
        return {
          waste_type: wasteDisposalForm.waste_type,
          location: wasteDisposalForm.location,
          disposal_method: wasteDisposalForm.disposal_method,
          date: wasteDisposalForm.date,
          time: wasteDisposalForm.time,
        };
      case 'disease_report':
        return {
          location: diseaseReportForm.location,
          disease_name: diseaseReportForm.disease_name,
          date: diseaseReportForm.date,
          time: diseaseReportForm.time,
        };
      case 'morbidity':
        return {
          morbidity_reported: morbidityForm.morbidity_reported.filter(item => item.trim() !== ''),
        };
      case 'egg_production':
        return {
          count_status: eggProductionForm.count_status,
          defect_noticed: eggProductionForm.defect_noticed,
        };
      case 'feed_check':
        return {
          date: feedCheckForm.date,
          time: feedCheckForm.time,
          feed_given_percent: feedCheckForm.percentage,
          feed_consumed_percent: feedCheckForm.percentage, // Using same value as default, can be updated later if needed
        };
      case 'general_note':
        return {
          location: generalNoteForm.location,
          note: generalNoteForm.note,
          date: generalNoteForm.date,
          time: generalNoteForm.time,
        };
      case 'inventory_log':
        return {
          type: inventoryForm.type,
          source_of_purchase: inventoryForm.source_of_purchase,
          date_of_purchase: inventoryForm.date_of_purchase,
          name_of_product: inventoryForm.name_of_product,
          quantity_of_purchase: inventoryForm.quantity_of_purchase,
        };
      default:
        return {};
    }
  };

  const getEntryExitDates = () => {
    switch (selectedLogType) {
      case 'visitor_entry':
        return {
          entryDate: visitorForm.entry_date || undefined,
          entryTime: visitorForm.entry_time || undefined,
          exitDate: visitorForm.exit_date || undefined,
          exitTime: visitorForm.exit_time || undefined,
        };
      case 'vehicle_entry':
        return {
          entryDate: vehicleForm.entry_date || undefined,
          entryTime: vehicleForm.entry_time || undefined,
          exitDate: vehicleForm.exit_date || undefined,
          exitTime: vehicleForm.exit_time || undefined,
        };
      default:
        // For other types, use date and time fields
        const formMap: Record<string, { date?: string; time?: string }> = {
          vaccination: vaccinationForm,
          mortality: { date: mortalityForm.date },
          footbath_disinfection: footbathForm,
          shed_disinfection: shedDisinfectionForm,
          water_disinfection: waterDisinfectionForm,
          waste_disposal: wasteDisposalForm,
          disease_report: diseaseReportForm,
          feed_check: feedCheckForm,
          general_note: generalNoteForm,
          inventory_log: { date: inventoryForm.date_of_purchase },
        };
        const form = formMap[selectedLogType];
        return {
          entryDate: form?.date || undefined,
          entryTime: form?.time || undefined,
          exitDate: undefined,
          exitTime: undefined,
        };
    }
  };

  const handleSaveVoiceLog = async () => {
    try {
      // Check if user is authenticated (token exists)
      const token = localStorage.getItem('token');
      if (!token) {
        toast.error('Please login to save log entries');
        return;
      }

      // Validate transcribed text
      if (!transcribedText.trim()) {
        toast.error('Please record or enter some text');
        return;
      }

      // Show loading toast
      toast.loading('Saving voice log...', { id: 'save-voice-log' });

      // Special handling for inventory_log
      if (selectedLogType === 'inventory_log') {
        try {
          await api.post('/activity/create-inventory-log', {
            activity_type: selectedLogType,
            value: transcribedText.trim(),
          });

          toast.success('Voice log saved successfully!', { id: 'save-voice-log' });

          // Clear transcribed text and reset accumulated text ref
          setTranscribedText('');
          accumulatedTextRef.current = '';

          // Refresh logs if View Logs tab is active
          if (activeTab === 'view') {
            fetchActivityLogs();
          }
          return; // Exit early on success
        } catch (error: any) {
          // Handle 409 as success case (pending verification)
          if (error.response?.status === 409) {
            console.log('409 Response received (voice):', error.response?.data);

            // Store pending verification ID in localStorage
            // Backend returns: { status: 'conflict', data: { activity: created, isNewSource: true }, message: '...' }
            // where created is the ActivityLog with _id
            const responseData = error.response?.data;
            const pendingId =
              responseData?.data?.activity?._id ||  // Most likely location
              responseData?.data?.activity?.id ||
              responseData?.data?._id ||
              responseData?.data?.id ||
              responseData?._id ||
              responseData?.id ||
              responseData?.message?.match(/id[:\s]+([a-f0-9]{24})/i)?.[1] ||
              responseData?.data?.message?.match(/id[:\s]+([a-f0-9]{24})/i)?.[1];

            console.log('409 Response data (voice):', responseData);
            console.log('Extracted pending ID (voice):', pendingId);

            if (pendingId) {
              const pendingItems = JSON.parse(localStorage.getItem('pendingInventoryVerifications') || '[]');

              // Check if this ID already exists to avoid duplicates
              if (!pendingItems.some((item: any) => item.id === pendingId)) {
                const newPendingItem = {
                  id: pendingId,
                  transcribed_text: transcribedText.trim(),
                  date_of_purchase: new Date().toISOString().slice(0, 10),
                  timestamp: new Date().toISOString(),
                };

                pendingItems.push(newPendingItem);
                localStorage.setItem('pendingInventoryVerifications', JSON.stringify(pendingItems));

                console.log('Saved to localStorage (voice):', newPendingItem);
                console.log('All pending items:', pendingItems);

                // Trigger custom event to update navbar
                window.dispatchEvent(new CustomEvent('inventoryVerificationPending'));
              } else {
                console.log('ID already exists in pending verifications');
              }
            } else {
              console.warn('Could not extract ID from 409 response');
            }

            toast.success('Voice log submitted. Pending to be added to Verified Purchases.', { id: 'save-voice-log', duration: 5000 });

            // Clear transcribed text and reset accumulated text ref
            setTranscribedText('');
            accumulatedTextRef.current = '';

            // Refresh logs if View Logs tab is active
            if (activeTab === 'view') {
              fetchActivityLogs();
            }
            return; // Exit early - don't treat as error
          } else {
            // Only throw if it's not a 409
            throw error;
          }
        }
      } else {
        // Call API with value field (AI will parse it)
        await api.post('/activity/create', {
          activity_type: selectedLogType,
          value: transcribedText.trim(),
        });

        toast.success('Voice log saved successfully!', { id: 'save-voice-log' });
      }

      // Clear transcribed text and reset accumulated text ref
      setTranscribedText('');
      accumulatedTextRef.current = '';

      // Refresh logs if View Logs tab is active
      if (activeTab === 'view') {
        fetchActivityLogs();
      }
    } catch (error: any) {
      console.error('Error saving voice log:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to save voice log';
      toast.error(errorMessage, { id: 'save-voice-log' });
    }
  };

  const handleSaveLog = async () => {
    try {
      // Check if user is authenticated (token exists)
      const token = localStorage.getItem('token');
      if (!token) {
        toast.error('Please login to save log entries');
        return;
      }

      // Build activity_json from current form state
      const activity_json = buildActivityJson();

      // Validate required fields based on type
      if (selectedLogType === 'visitor_entry' && !visitorForm.visitor_name) {
        toast.error('Please enter visitor name');
        return;
      }
      if (selectedLogType === 'vehicle_entry' && !vehicleForm.vehicle_number) {
        toast.error('Please enter vehicle number');
        return;
      }
      if (selectedLogType === 'vaccination' && !vaccinationForm.vaccination_name) {
        toast.error('Please enter vaccination name');
        return;
      }
      if (selectedLogType === 'mortality') {
        if (!mortalityForm.disposal_method) {
          toast.error('Please select a disposal method');
          return;
        }
        const allStepsCompleted = mortalityForm.checklist.every(step => step === true);
        if (!allStepsCompleted) {
          toast.error('Please complete all disposal steps before saving');
          return;
        }
      }
      if (selectedLogType === 'morbidity' && morbidityForm.morbidity_reported.every(item => !item.trim())) {
        toast.error('Please enter at least one morbidity case');
        return;
      }
      if (selectedLogType === 'general_note' && !generalNoteForm.note.trim()) {
        toast.error('Please enter a note');
        return;
      }
      if (selectedLogType === 'inventory_log' && !inventoryForm.name_of_product.trim()) {
        toast.error('Please enter product name');
        return;
      }
      if (selectedLogType === 'inventory_log' && !inventoryForm.source_of_purchase.trim()) {
        toast.error('Please enter source of purchase');
        return;
      }
      if (selectedLogType === 'inventory_log' && !inventoryForm.quantity_of_purchase.trim()) {
        toast.error('Please enter quantity');
        return;
      }

      // Get entry/exit dates and times
      const { entryDate, entryTime, exitDate, exitTime } = getEntryExitDates();

      // Show loading toast
      toast.loading('Saving log entry...', { id: 'save-log' });

      // Special handling for inventory_log
      if (selectedLogType === 'inventory_log') {
        try {
          await api.post('/activity/create-inventory-log', {
            activity_type: selectedLogType,
            activity_json,
            entryDate: inventoryForm.date_of_purchase,
            entryTime: '',
          });

          toast.success('Inventory log saved successfully!', { id: 'save-log' });

          // Refresh logs if View Logs tab is active
          if (activeTab === 'view') {
            fetchActivityLogs();
          }

          // Reset form
          setInventoryForm({
            type: 'food',
            source_of_purchase: '',
            date_of_purchase: new Date().toISOString().slice(0, 10),
            name_of_product: '',
            quantity_of_purchase: ''
          });
          return; // Exit early on success
        } catch (error: any) {
          // Handle 409 as success case (pending verification)
          if (error.response?.status === 409) {
            console.log('409 Response received:', error.response?.data);

            // Store pending verification ID in localStorage
            // Backend returns: { status: 'conflict', data: { activity: created, isNewSource: true }, message: '...' }
            // where created is the ActivityLog with _id
            const responseData = error.response?.data;
            const pendingId =
              responseData?.data?.activity?._id ||  // Most likely location
              responseData?.data?.activity?.id ||
              responseData?.data?._id ||
              responseData?.data?.id ||
              responseData?._id ||
              responseData?.id ||
              responseData?.message?.match(/id[:\s]+([a-f0-9]{24})/i)?.[1] ||
              responseData?.data?.message?.match(/id[:\s]+([a-f0-9]{24})/i)?.[1];

            console.log('409 Response data:', responseData);
            console.log('Extracted pending ID:', pendingId);

            if (pendingId) {
              const pendingItems = JSON.parse(localStorage.getItem('pendingInventoryVerifications') || '[]');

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
                localStorage.setItem('pendingInventoryVerifications', JSON.stringify(pendingItems));

                console.log('Saved to localStorage:', newPendingItem);
                console.log('All pending items:', pendingItems);

                // Trigger custom event to update navbar
                window.dispatchEvent(new CustomEvent('inventoryVerificationPending'));
              } else {
                console.log('ID already exists in pending verifications');
              }
            } else {
              console.warn('Could not extract ID from 409 response');
            }

            toast.success('Inventory log submitted. Pending to be added to Verified Purchases.', { id: 'save-log', duration: 5000 });

            // Refresh logs if View Logs tab is active
            if (activeTab === 'view') {
              fetchActivityLogs();
            }

            // Reset form
            setInventoryForm({
              type: 'food',
              source_of_purchase: '',
              date_of_purchase: new Date().toISOString().slice(0, 10),
              name_of_product: '',
              quantity_of_purchase: ''
            });
            return; // Exit early - don't treat as error
          } else {
            // Only throw if it's not a 409
            throw error;
          }
        }
      } else {
        // Call API (token is automatically included via api interceptor)
        await api.post('/activity/create', {
          activity_type: selectedLogType,
          activity_json,
          entryDate,
          entryTime,
          exitDate,
          exitTime,
        });

        toast.success('Log saved successfully!', { id: 'save-log' });
      }

      // Refresh logs if View Logs tab is active
      if (activeTab === 'view') {
        fetchActivityLogs();
      }

      // Reset form based on type
      switch (selectedLogType as LogFormType) {
        case 'visitor_entry':
          setVisitorForm({
            visitor_name: '', purpose: '', ppe_used: 'yes', footbath_used: 'yes',
            entry_date: new Date().toISOString().slice(0, 10), entry_time: '',
            exit_date: '', exit_time: ''
          });
          break;
        case 'vehicle_entry':
          setVehicleForm({
            vehicle_number: '', purpose: '', vehicle_disinfected: 'yes',
            entry_date: new Date().toISOString().slice(0, 10), entry_time: '',
            exit_date: '', exit_time: ''
          });
          break;
        case 'vaccination':
          setVaccinationForm({
            vaccination_name: '', location: 'poultry_shed_1',
            date: new Date().toISOString().slice(0, 10), time: ''
          });
          break;
        case 'mortality':
          setMortalityForm({
            date: new Date().toISOString().slice(0, 10), count: 0,
            disposal_method: '', mortality_percent: 0,
            checklist: []
          });
          break;
        case 'footbath_disinfection':
          setFootbathForm({
            location: 'poultry_shed_1', status: 'yes',
            date: new Date().toISOString().slice(0, 10), time: ''
          });
          break;
        case 'shed_disinfection':
          setShedDisinfectionForm({
            location: 'poultry_shed_1', status: 'yes',
            date: new Date().toISOString().slice(0, 10), time: ''
          });
          break;
        case 'water_disinfection':
          setWaterDisinfectionForm({
            date: new Date().toISOString().slice(0, 10), time: '', chlorine_added: 'yes'
          });
          break;
        case 'waste_disposal':
          setWasteDisposalForm({
            waste_type: 'litter', location: 'poultry_shed_1',
            disposal_method: 'compost_pit',
            date: new Date().toISOString().slice(0, 10), time: ''
          });
          break;
        case 'disease_report':
          setDiseaseReportForm({
            location: 'poultry_shed_1', disease_name: '',
            date: new Date().toISOString().slice(0, 10), time: ''
          });
          break;
        case 'morbidity':
          setMorbidityForm({ morbidity_reported: [''] });
          break;
        case 'egg_production':
          setEggProductionForm({ count_status: 'medium', defect_noticed: 'no' });
          break;
        case 'feed_check':
          setFeedCheckForm({
            date: new Date().toISOString().slice(0, 10), time: '', percentage: 0
          });
          break;
        case 'general_note':
          setGeneralNoteForm({
            location: 'poultry_shed_1', note: '',
            date: new Date().toISOString().slice(0, 10), time: ''
          });
          break;
        case 'inventory_log' as LogFormType:
          setInventoryForm({
            type: 'food',
            source_of_purchase: '',
            date_of_purchase: new Date().toISOString().slice(0, 10),
            name_of_product: '',
            quantity_of_purchase: ''
          });
          break;
        default:
          // Handle any other types
          break;
      }
    } catch (error: any) {
      console.error('Error saving log:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to save log entry';
      toast.error(errorMessage, { id: 'save-log' });
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setUploadedFile(file);
      const url = URL.createObjectURL(file);
      setUploadedFileUrl(url);
      processFileWithOCR(file);
    }
  };

  const processFileWithOCR = async (file: File) => {
    setIsProcessing(true);
    toast.loading('Extracting data from uploaded file... This may take 30-40 seconds.', { id: 'ocr-loading', duration: Infinity });

    try {
      // Check if user is authenticated
      const token = localStorage.getItem('token');
      if (!token) {
        toast.error('Please login to upload notes', { id: 'ocr-loading' });
        setIsProcessing(false);
        return;
      }

      // Create FormData to send file
      const formData = new FormData();
      formData.append('note', file);

      // Call API endpoint with extended timeout for OCR/AI processing (60 seconds)
      const response = await api.post('/activity/create-from-note', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        timeout: 60000, // 60 seconds timeout for OCR and AI processing
      });

      // Handle response - can be single activity or multiple activities (tabular)
      const responseData = response.data?.data || response.data;

      if (responseData?.activities && Array.isArray(responseData.activities)) {
        // Tabular data - multiple activities created
        const activities = responseData.activities;
        const transformedLogs = activities.map((activity: any) => ({
          id: activity._id || activity.id,
          timestamp: activity.entryDate || activity.createdAt || new Date().toISOString(),
          type: activity.activity_type || 'other',
          description: activity.description || activity.value || 'No description',
          metadata: {
            status: activity.activity_json?.status || activity.meta?.status || '',
            ...activity.activity_json,
            ...activity.meta,
          },
        }));

        setExtractedLogs(transformedLogs);
        toast.success(`Successfully extracted ${activities.length} log entries!`, { id: 'ocr-loading' });
      } else if (responseData) {
        // Single activity created
        const activity = responseData;
        const transformedLog = {
          id: activity._id || activity.id,
          timestamp: activity.entryDate || activity.createdAt || new Date().toISOString(),
          type: activity.activity_type || 'other',
          description: activity.description || activity.value || 'No description',
          metadata: {
            status: activity.activity_json?.status || activity.meta?.status || '',
            ...activity.activity_json,
            ...activity.meta,
          },
        };

        setExtractedLogs([transformedLog]);
        toast.success('Activity logged from note successfully!', { id: 'ocr-loading' });
      } else {
        toast.error('Unexpected response format', { id: 'ocr-loading' });
        setExtractedLogs([]);
      }
    } catch (error: any) {
      console.error('Error processing file:', error);
      let errorMessage = 'Failed to extract data from file';

      // Check for timeout error
      if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
        errorMessage = 'Request timed out. The file processing is taking longer than expected. Please try again with a smaller file or contact support.';
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.message) {
        errorMessage = error.message;
      }

      toast.error(errorMessage, { id: 'ocr-loading', duration: 5000 });
      setExtractedLogs([]);
    } finally {
      setIsProcessing(false);
    }
  };

  const removeUploadedFile = () => {
    setUploadedFile(null);
    setUploadedFileUrl('');
    setExtractedLogs([]);
    if (uploadedFileUrl) URL.revokeObjectURL(uploadedFileUrl);
  };

  const handleSaveExtractedLogs = () => {
    // Logs are already created on the backend, just clear UI and refresh
    toast.success(`${extractedLogs.length} log(s) have been saved successfully!`);

    // Clear uploaded file and extracted logs
    removeUploadedFile();

    // Switch to View Logs tab and refresh
    setActiveTab('view');
    // fetchActivityLogs will be called by the useEffect when tab changes
  };

  const handleAnalyzeLogs = async () => {
    setIsAnalyzing(true);
    setAnalysisError(null);
    toast.loading('Analyzing compliance logs...', { id: 'analysis-loading', duration: Infinity });

    try {
      const farmerId =
        user?.farmer?.id ||
        (() => {
          const storedFarmer = localStorage.getItem('farmer');
          if (storedFarmer) {
            const farmerData = JSON.parse(storedFarmer);
            return farmerData.id;
          }
          return null;
        })();

      if (!farmerId) {
        toast.error('Please login to run compliance analysis', { id: 'analysis-loading', duration: 4000 });
        setIsAnalyzing(false);
        return;
      }

      const response = await api.get('/activity/compliance-analysis/', {
        params: { farmer_id: farmerId },
        timeout: 30000,
      });

      const payload =
        response.data?.method_name ||
        response.data?.data ||
        response.data;

      if (!payload || typeof payload.overall_score === 'undefined') {
        throw new Error('Unexpected response from compliance analysis');
      }

      setComplianceData(payload);
      setAnalysisComplete(true);
      toast.success('Compliance analysis completed!', { id: 'analysis-loading', duration: 3000 });
    } catch (error: any) {
      console.error('Compliance analysis failed:', error);
      const message = error?.response?.data?.message || error?.message || 'Analysis failed.';
      setAnalysisError(message);
      toast.error(message, { id: 'analysis-loading', duration: 4000 });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleGenerateReport = async () => {
    try {
      setIsDownloading(true);

      // Get the logged-in farmer's ID from localStorage
      const storedFarmer = localStorage.getItem('farmer');
      if (!storedFarmer) {
        toast.error('Please login to generate report', { duration: 3000 });
        setIsDownloading(false);
        return;
      }

      const farmerData = JSON.parse(storedFarmer);
      const farmerId = farmerData.id;

      if (!farmerId) {
        toast.error('Farmer ID not found. Please login again.', { duration: 3000 });
        setIsDownloading(false);
        return;
      }

      toast.loading('Fetching activity data...', { id: 'report-loading', duration: Infinity });

      // Fetch data from the API endpoint using the logged-in farmer's ID
      const response = await api.get(`/activity/get-by-farmer/${farmerId}`);

      // Console log the fetched data
      console.log('Fetched Activity Data:', response.data);
      console.log('Number of activities:', response.data?.activities?.length || 0);
      console.log('Farmer ID:', farmerId);

      toast.loading('Generating PDF report...', { id: 'report-loading', duration: Infinity });

      // Parse the API response data
      const apiActivities = response.data?.data || [];

      // Filter activities by date range
      const startDateObj = new Date(startDate);
      const endDateObj = new Date(endDate);
      endDateObj.setHours(23, 59, 59, 999); // Include the entire end date

      const filteredActivities = apiActivities.filter((activity: any) => {
        const activityDate = new Date(activity.entryDate || activity.createdAt);
        return activityDate >= startDateObj && activityDate <= endDateObj;
      });

      // Transform API activities to match the Activity interface expected by PDF service
      const transformedActivities = filteredActivities.map((activity: any) => ({
        _id: activity._id || activity.id || '',
        farmer_id: activity.farmer_id || farmerId,
        activity_type: activity.activity_type || 'general_note',
        value: activity.value || activity.description || '',
        impact_score: activity.impact_score || 0,
        weight: activity.weight || 1,
        description: activity.description || activity.value || '',
        confidence: activity.confidence || 0,
        entryDate: activity.entryDate || activity.createdAt || new Date().toISOString(),
        entryTime: activity.entryTime || '',
        activity_json: activity.activity_json || {},
        meta: {
          location: activity.meta?.location || activity.activity_json?.location || '',
          quantity: activity.meta?.quantity || 0,
        },
      }));

      // Prepare farm info
      const farmInfo = {
        name: farmerData.name || 'Farm',
        registrationId: farmerId,
        reportPeriod: `${startDate} to ${endDate}`,
        farmerName: farmerData.name || 'Farmer',
        contact: farmerData.phone || 'N/A',
      };

      // Use the processDataForReport method to generate proper ReportData
      const reportData = pdfGenerationService.processDataForReport(
        transformedActivities,
        farmInfo,
        `${startDate} to ${endDate}`
      );

      // Generate PDF with actual data
      const blob = await pdfGenerationService.generateComplianceReport(reportData);

      // Download the PDF
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `compliance_report_${startDate}_to_${endDate}.pdf`;
      document.body.appendChild(link);
      link.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(link);

      toast.success('Report downloaded successfully!', { id: 'report-loading', duration: 4000 });
    } catch (error) {
      console.error('Error generating report:', error);
      toast.error('Failed to generate report. Check console for details.', { id: 'report-loading', duration: 4000 });
    } finally {
      setIsDownloading(false);
    }
  };

  const addMorbidityItem = () => {
    setMorbidityForm({ ...morbidityForm, morbidity_reported: [...morbidityForm.morbidity_reported, ''] });
  };

  const updateMorbidityItem = (index: number, value: string) => {
    const updated = [...morbidityForm.morbidity_reported];
    updated[index] = value;
    setMorbidityForm({ ...morbidityForm, morbidity_reported: updated });
  };

  const removeMorbidityItem = (index: number) => {
    const updated = morbidityForm.morbidity_reported.filter((_, i) => i !== index);
    setMorbidityForm({ ...morbidityForm, morbidity_reported: updated.length ? updated : [''] });
  };

  // Fetch activity logs from API
  const fetchActivityLogs = async () => {
    try {
      // Get farmer ID from user context or localStorage
      const farmerId = user?.farmer?.id || (() => {
        const storedFarmer = localStorage.getItem('farmer');
        if (storedFarmer) {
          const farmerData = JSON.parse(storedFarmer);
          return farmerData.id;
        }
        return null;
      })();

      if (!farmerId) {
        toast.error('Please login to view logs');
        return;
      }

      setIsLoadingLogs(true);
      const response = await api.get(`/activity/get-by-farmer/${farmerId}`);

      // Get pending verifications from localStorage
      const pendingVerifications = JSON.parse(localStorage.getItem('pendingInventoryVerifications') || '[]');
      const pendingIds = new Set(pendingVerifications.map((item: any) => item.id));

      // Transform API response to match UI format
      const transformedLogs = (response.data?.data || response.data || []).map((log: any) => {
        const logId = log._id || log.id;
        const isInventoryLog = (log.activity_type || 'other') === 'inventory_log';
        const isPending = isInventoryLog && pendingIds.has(logId);

        return {
          id: logId,
          timestamp: log.entryDate || log.createdAt || new Date().toISOString(),
          type: log.activity_type || 'other',
          description: log.description || log.value || 'No description',
          metadata: {
            status: log.activity_json?.status || log.meta?.status || '',
            ...log.activity_json,
            ...log.meta,
          },
          // Check if this log is pending verification
          isPendingVerification: isPending,
        };
      });

      setActivityLogs(transformedLogs);
      setCurrentPage(1); // Reset to first page when logs are fetched
    } catch (error: any) {
      console.error('Error fetching activity logs:', error);
      toast.error(error.response?.data?.message || 'Failed to fetch activity logs');
      setActivityLogs([]);
    } finally {
      setIsLoadingLogs(false);
    }
  };

  // Fetch logs when View Logs tab is active
  useEffect(() => {
    if (activeTab === 'view') {
      fetchActivityLogs();
    }
  }, [activeTab]);

  // Refresh logs when localStorage changes (for pending verifications)
  useEffect(() => {
    if (activeTab === 'view') {
      const handleStorageChange = () => {
        // Re-check pending verifications and update logs
        setActivityLogs(prevLogs => prevLogs.map(log => ({
          ...log,
          isPendingVerification: (() => {
            const pendingItems = JSON.parse(localStorage.getItem('pendingInventoryVerifications') || '[]');
            return pendingItems.some((item: any) => item.id === log.id);
          })(),
        })));
      };

      window.addEventListener('inventoryVerificationPending', handleStorageChange);
      window.addEventListener('inventoryVerificationCompleted', handleStorageChange);
      window.addEventListener('storage', handleStorageChange);

      return () => {
        window.removeEventListener('inventoryVerificationPending', handleStorageChange);
        window.removeEventListener('inventoryVerificationCompleted', handleStorageChange);
        window.removeEventListener('storage', handleStorageChange);
      };
    }
  }, [activeTab]);

  // Get color classes for activity type chips
  const getTypeColorClasses = (type: string): string => {
    const config = logTypeConfig[type as LogFormType];
    if (!config) {
      return 'bg-slate-100 text-slate-700';
    }

    const colorMap: Record<string, string> = {
      blue: 'bg-blue-100 text-blue-700',
      purple: 'bg-purple-100 text-purple-700',
      green: 'bg-green-100 text-green-700',
      red: 'bg-red-100 text-red-700',
      cyan: 'bg-cyan-100 text-cyan-700',
      amber: 'bg-amber-100 text-amber-700',
      orange: 'bg-orange-100 text-orange-700',
      yellow: 'bg-yellow-100 text-yellow-700',
      emerald: 'bg-emerald-100 text-emerald-700',
      slate: 'bg-slate-100 text-slate-700',
    };

    return colorMap[config.color] || 'bg-slate-100 text-slate-700';
  };

  // Get unique activity types from logs
  const getUniqueActivityTypes = () => {
    const types = new Set(activityLogs.map(log => log.type));
    return Array.from(types).sort();
  };

  // Filter logs based on selected types and search query
  const filteredLogs = activityLogs.filter(log => {
    // Filter by type
    const matchesType = selectedFilterTypes.length === 0 || selectedFilterTypes.includes(log.type);

    // Filter by search query (search in description, type, and metadata)
    const matchesSearch = searchQuery.trim() === '' ||
      log.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.type.toLowerCase().includes(searchQuery.toLowerCase()) ||
      JSON.stringify(log.metadata || {}).toLowerCase().includes(searchQuery.toLowerCase());

    return matchesType && matchesSearch;
  });

  // Toggle filter type selection
  const toggleFilterType = (type: string) => {
    setSelectedFilterTypes(prev =>
      prev.includes(type)
        ? prev.filter(t => t !== type)
        : [...prev, type]
    );
    setCurrentPage(1); // Reset to first page when filter changes
  };

  // Clear all filters
  const clearFilters = () => {
    setSelectedFilterTypes([]);
    setCurrentPage(1);
  };

  // Initialize Speech Recognition
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognitionInstance = new SpeechRecognition();
        recognitionInstance.continuous = true;
        recognitionInstance.interimResults = true;
        recognitionInstance.lang = 'en-US';

        recognitionInstance.onresult = (event: any) => {
          let interimTranscript = '';
          let finalTranscript = '';

          for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              finalTranscript += transcript + ' ';
            } else {
              interimTranscript += transcript;
            }
          }

          // Update accumulated text using ref
          accumulatedTextRef.current += finalTranscript;
          setTranscribedText(accumulatedTextRef.current + interimTranscript);
        };

        recognitionInstance.onerror = (event: any) => {
          console.error('Speech recognition error:', event.error);
          if (event.error === 'no-speech') {
            toast.error('No speech detected. Please try again.');
          } else if (event.error === 'not-allowed') {
            toast.error('Microphone permission denied. Please enable microphone access.');
          } else if (event.error !== 'aborted') {
            toast.error('Speech recognition error. Please try again.');
          }
          setIsRecording(false);
        };

        recognitionInstance.onend = () => {
          setIsRecording(false);
        };

        setRecognition(recognitionInstance);
      } else {
        console.warn('Speech recognition is not supported in your browser');
      }
    }
  }, []);

  // Handle recording start/stop
  useEffect(() => {
    if (recognition) {
      if (isRecording) {
        // Reset accumulated text when starting a new recording
        // This ensures each recording session starts fresh
        accumulatedTextRef.current = transcribedText || '';
        try {
          recognition.start();
        } catch (error) {
          console.error('Error starting recognition:', error);
          setIsRecording(false);
        }
      } else {
        try {
          recognition.stop();
        } catch (error) {
          console.error('Error stopping recognition:', error);
        }
      }
    }
  }, [isRecording, recognition]);

  // Reset transcribed text when log type changes
  useEffect(() => {
    if (logInputType === 'voice') {
      setTranscribedText('');
      accumulatedTextRef.current = '';
    }
  }, [selectedLogType, logInputType]);

  const renderFormFields = () => {
    const inputClass = "w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all text-sm text-slate-800";
    const labelClass = "block text-sm font-medium text-slate-700 mb-1.5";
    const selectClass = inputClass + " cursor-pointer appearance-none";

    switch (selectedLogType) {
      case 'visitor_entry':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div><label className={labelClass}>Visitor Name</label><input type="text" value={visitorForm.visitor_name} onChange={(e) => setVisitorForm({ ...visitorForm, visitor_name: e.target.value })} className={inputClass} placeholder="Enter visitor name" /></div>
            <div><label className={labelClass}>Purpose</label><input type="text" value={visitorForm.purpose} onChange={(e) => setVisitorForm({ ...visitorForm, purpose: e.target.value })} className={inputClass} placeholder="Purpose of visit" /></div>
            <div><label className={labelClass}>PPE Used</label><select value={visitorForm.ppe_used} onChange={(e) => setVisitorForm({ ...visitorForm, ppe_used: e.target.value })} className={selectClass}><option value="yes">Yes</option><option value="no">No</option></select></div>
            <div><label className={labelClass}>Footbath Used</label><select value={visitorForm.footbath_used} onChange={(e) => setVisitorForm({ ...visitorForm, footbath_used: e.target.value })} className={selectClass}><option value="yes">Yes</option><option value="no">No</option></select></div>
            <div><label className={labelClass}>Entry Date</label><input type="date" value={visitorForm.entry_date} onChange={(e) => setVisitorForm({ ...visitorForm, entry_date: e.target.value })} className={inputClass} /></div>
            <div><label className={labelClass}>Entry Time</label><input type="time" value={visitorForm.entry_time} onChange={(e) => setVisitorForm({ ...visitorForm, entry_time: e.target.value })} className={inputClass} /></div>
            <div><label className={labelClass}>Exit Date</label><input type="date" value={visitorForm.exit_date} onChange={(e) => setVisitorForm({ ...visitorForm, exit_date: e.target.value })} className={inputClass} /></div>
            <div><label className={labelClass}>Exit Time</label><input type="time" value={visitorForm.exit_time} onChange={(e) => setVisitorForm({ ...visitorForm, exit_time: e.target.value })} className={inputClass} /></div>
          </div>
        );
      case 'vehicle_entry':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div><label className={labelClass}>Vehicle Number</label><input type="text" value={vehicleForm.vehicle_number} onChange={(e) => setVehicleForm({ ...vehicleForm, vehicle_number: e.target.value })} className={inputClass} placeholder="e.g., MH-12-AB-1234" /></div>
            <div><label className={labelClass}>Purpose</label><input type="text" value={vehicleForm.purpose} onChange={(e) => setVehicleForm({ ...vehicleForm, purpose: e.target.value })} className={inputClass} placeholder="Purpose of entry" /></div>
            <div><label className={labelClass}>Vehicle Disinfected</label><select value={vehicleForm.vehicle_disinfected} onChange={(e) => setVehicleForm({ ...vehicleForm, vehicle_disinfected: e.target.value })} className={selectClass}><option value="yes">Yes</option><option value="no">No</option></select></div>
            <div><label className={labelClass}>Entry Date</label><input type="date" value={vehicleForm.entry_date} onChange={(e) => setVehicleForm({ ...vehicleForm, entry_date: e.target.value })} className={inputClass} /></div>
            <div><label className={labelClass}>Entry Time</label><input type="time" value={vehicleForm.entry_time} onChange={(e) => setVehicleForm({ ...vehicleForm, entry_time: e.target.value })} className={inputClass} /></div>
            <div><label className={labelClass}>Exit Date</label><input type="date" value={vehicleForm.exit_date} onChange={(e) => setVehicleForm({ ...vehicleForm, exit_date: e.target.value })} className={inputClass} /></div>
            <div><label className={labelClass}>Exit Time</label><input type="time" value={vehicleForm.exit_time} onChange={(e) => setVehicleForm({ ...vehicleForm, exit_time: e.target.value })} className={inputClass} /></div>
          </div>
        );
      case 'vaccination':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div><label className={labelClass}>Vaccination Name</label><input type="text" value={vaccinationForm.vaccination_name} onChange={(e) => setVaccinationForm({ ...vaccinationForm, vaccination_name: e.target.value })} className={inputClass} placeholder="e.g., Newcastle Disease" /></div>
            <div><label className={labelClass}>Location</label><select value={vaccinationForm.location} onChange={(e) => setVaccinationForm({ ...vaccinationForm, location: e.target.value })} className={selectClass}>{locationOptions.map(loc => <option key={loc} value={loc}>{loc.replace('_', ' ')}</option>)}</select></div>
            <div><label className={labelClass}>Date</label><input type="date" value={vaccinationForm.date} onChange={(e) => setVaccinationForm({ ...vaccinationForm, date: e.target.value })} className={inputClass} /></div>
            <div><label className={labelClass}>Time</label><input type="time" value={vaccinationForm.time} onChange={(e) => setVaccinationForm({ ...vaccinationForm, time: e.target.value })} className={inputClass} /></div>
          </div>
        );
      case 'mortality':
        const selectedMethod = mortalityForm.disposal_method as keyof typeof mortalityDisposalMethods;
        const allStepsCompleted = mortalityForm.checklist.length > 0 && mortalityForm.checklist.every(step => step === true);

        return (
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div><label className={labelClass}>Date</label><input type="date" value={mortalityForm.date} onChange={(e) => setMortalityForm({ ...mortalityForm, date: e.target.value })} className={inputClass} /></div>
              <div><label className={labelClass}>Count</label><input type="number" min="0" value={mortalityForm.count} onChange={(e) => setMortalityForm({ ...mortalityForm, count: parseInt(e.target.value) || 0 })} className={inputClass} /></div>
              <div><label className={labelClass}>Mortality Percentage</label><input type="number" min="0" max="100" step="0.1" value={mortalityForm.mortality_percent} onChange={(e) => setMortalityForm({ ...mortalityForm, mortality_percent: parseFloat(e.target.value) || 0 })} className={inputClass} /></div>

              {/* Disposal Method Dropdown */}
              <div>
                <label className={labelClass}>Disposal Method *</label>
                <select
                  value={mortalityForm.disposal_method}
                  onChange={(e) => {
                    const newMethod = e.target.value;
                    if (newMethod) {
                      const steps = mortalityDisposalMethods[newMethod as keyof typeof mortalityDisposalMethods]?.steps || [];
                      setMortalityForm({
                        ...mortalityForm,
                        disposal_method: newMethod,
                        checklist: new Array(steps.length).fill(false)
                      });
                      setIsDisposalModalOpen(true);
                    } else {
                      setMortalityForm({
                        ...mortalityForm,
                        disposal_method: '',
                        checklist: []
                      });
                    }
                  }}
                  className={selectClass}
                >
                  <option value="">Select a disposal method</option>
                  {Object.entries(mortalityDisposalMethods).map(([key, method]) => (
                    <option key={key} value={key}>{method.label}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Show completion status if method selected */}
            {mortalityForm.disposal_method && (
              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-200">
                <div className="flex items-center gap-3">
                  {allStepsCompleted ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-amber-500" />
                  )}
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {mortalityDisposalMethods[selectedMethod]?.label}
                    </p>
                    <p className="text-xs text-slate-600">
                      {mortalityForm.checklist.filter(Boolean).length}/{mortalityForm.checklist.length} steps completed
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsDisposalModalOpen(true)}
                  className="px-4 py-2 text-sm font-medium text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                >
                  {allStepsCompleted ? 'Review Steps' : 'Complete Steps'}
                </button>
              </div>
            )}
          </div>
        );
      case 'footbath_disinfection':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div><label className={labelClass}>Location</label><select value={footbathForm.location} onChange={(e) => setFootbathForm({ ...footbathForm, location: e.target.value })} className={selectClass}>{locationOptions.map(loc => <option key={loc} value={loc}>{loc.replace('_', ' ')}</option>)}</select></div>
            <div><label className={labelClass}>Status</label><select value={footbathForm.status} onChange={(e) => setFootbathForm({ ...footbathForm, status: e.target.value })} className={selectClass}><option value="yes">Completed</option><option value="no">Not Completed</option></select></div>
            <div><label className={labelClass}>Date</label><input type="date" value={footbathForm.date} onChange={(e) => setFootbathForm({ ...footbathForm, date: e.target.value })} className={inputClass} /></div>
            <div><label className={labelClass}>Time</label><input type="time" value={footbathForm.time} onChange={(e) => setFootbathForm({ ...footbathForm, time: e.target.value })} className={inputClass} /></div>
          </div>
        );
      case 'shed_disinfection':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div><label className={labelClass}>Location</label><select value={shedDisinfectionForm.location} onChange={(e) => setShedDisinfectionForm({ ...shedDisinfectionForm, location: e.target.value })} className={selectClass}>{locationOptions.map(loc => <option key={loc} value={loc}>{loc.replace('_', ' ')}</option>)}</select></div>
            <div><label className={labelClass}>Status</label><select value={shedDisinfectionForm.status} onChange={(e) => setShedDisinfectionForm({ ...shedDisinfectionForm, status: e.target.value })} className={selectClass}><option value="yes">Completed</option><option value="no">Not Completed</option></select></div>
            <div><label className={labelClass}>Date</label><input type="date" value={shedDisinfectionForm.date} onChange={(e) => setShedDisinfectionForm({ ...shedDisinfectionForm, date: e.target.value })} className={inputClass} /></div>
            <div><label className={labelClass}>Time</label><input type="time" value={shedDisinfectionForm.time} onChange={(e) => setShedDisinfectionForm({ ...shedDisinfectionForm, time: e.target.value })} className={inputClass} /></div>
          </div>
        );
      case 'water_disinfection':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div><label className={labelClass}>Date</label><input type="date" value={waterDisinfectionForm.date} onChange={(e) => setWaterDisinfectionForm({ ...waterDisinfectionForm, date: e.target.value })} className={inputClass} /></div>
            <div><label className={labelClass}>Time</label><input type="time" value={waterDisinfectionForm.time} onChange={(e) => setWaterDisinfectionForm({ ...waterDisinfectionForm, time: e.target.value })} className={inputClass} /></div>
            <div className="md:col-span-2"><label className={labelClass}>Chlorine Added</label><select value={waterDisinfectionForm.chlorine_added} onChange={(e) => setWaterDisinfectionForm({ ...waterDisinfectionForm, chlorine_added: e.target.value })} className={selectClass}><option value="yes">Yes</option><option value="no">No</option></select></div>
          </div>
        );
      case 'waste_disposal':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div><label className={labelClass}>Waste Type</label><select value={wasteDisposalForm.waste_type} onChange={(e) => setWasteDisposalForm({ ...wasteDisposalForm, waste_type: e.target.value })} className={selectClass}>{wasteTypeOptions.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
            <div><label className={labelClass}>Location</label><select value={wasteDisposalForm.location} onChange={(e) => setWasteDisposalForm({ ...wasteDisposalForm, location: e.target.value })} className={selectClass}>{locationOptions.map(loc => <option key={loc} value={loc}>{loc.replace('_', ' ')}</option>)}</select></div>
            <div><label className={labelClass}>Disposal Method</label><select value={wasteDisposalForm.disposal_method} onChange={(e) => setWasteDisposalForm({ ...wasteDisposalForm, disposal_method: e.target.value })} className={selectClass}>{disposalMethodOptions.map(m => <option key={m} value={m}>{m.replace('_', ' ')}</option>)}</select></div>
            <div><label className={labelClass}>Date</label><input type="date" value={wasteDisposalForm.date} onChange={(e) => setWasteDisposalForm({ ...wasteDisposalForm, date: e.target.value })} className={inputClass} /></div>
            <div><label className={labelClass}>Time</label><input type="time" value={wasteDisposalForm.time} onChange={(e) => setWasteDisposalForm({ ...wasteDisposalForm, time: e.target.value })} className={inputClass} /></div>
          </div>
        );
      case 'disease_report':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div><label className={labelClass}>Location</label><select value={diseaseReportForm.location} onChange={(e) => setDiseaseReportForm({ ...diseaseReportForm, location: e.target.value })} className={selectClass}>{locationOptions.map(loc => <option key={loc} value={loc}>{loc.replace('_', ' ')}</option>)}</select></div>
            <div><label className={labelClass}>Disease Name</label><input type="text" value={diseaseReportForm.disease_name} onChange={(e) => setDiseaseReportForm({ ...diseaseReportForm, disease_name: e.target.value })} className={inputClass} placeholder="Enter disease name" /></div>
            <div><label className={labelClass}>Date</label><input type="date" value={diseaseReportForm.date} onChange={(e) => setDiseaseReportForm({ ...diseaseReportForm, date: e.target.value })} className={inputClass} /></div>
            <div><label className={labelClass}>Time</label><input type="time" value={diseaseReportForm.time} onChange={(e) => setDiseaseReportForm({ ...diseaseReportForm, time: e.target.value })} className={inputClass} /></div>
          </div>
        );
      case 'morbidity':
        return (
          <div className="space-y-4">
            <label className={labelClass}>Morbidity Cases Reported</label>
            {morbidityForm.morbidity_reported.map((item, index) => (
              <div key={index} className="flex gap-3">
                <input type="text" value={item} onChange={(e) => updateMorbidityItem(index, e.target.value)} className={inputClass} placeholder="Describe morbidity case..." />
                {morbidityForm.morbidity_reported.length > 1 && (
                  <button type="button" onClick={() => removeMorbidityItem(index)} className="px-3 py-2 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition-colors text-sm font-medium">Remove</button>
                )}
              </div>
            ))}
            <button type="button" onClick={addMorbidityItem} className="w-full py-2.5 border-2 border-dashed border-slate-300 rounded-xl text-slate-600 hover:border-emerald-400 hover:text-emerald-600 transition-colors text-sm font-medium">+ Add Another Case</button>
          </div>
        );
      case 'egg_production':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className={labelClass}>Count Status</label>
              <div className="grid grid-cols-3 gap-3 mt-1">
                {(['low', 'medium', 'high'] as const).map((status) => (
                  <button key={status} type="button" onClick={() => setEggProductionForm({ ...eggProductionForm, count_status: status })}
                    className={cn('px-4 py-2.5 rounded-xl border-2 text-sm font-medium capitalize transition-all',
                      eggProductionForm.count_status === status ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-slate-200 text-slate-600 hover:border-emerald-300'
                    )}>{status}</button>
                ))}
              </div>
            </div>
            <div>
              <label className={labelClass}>Defect Noticed</label>
              <div className="grid grid-cols-2 gap-3 mt-1">
                {(['yes', 'no'] as const).map((val) => (
                  <button key={val} type="button" onClick={() => setEggProductionForm({ ...eggProductionForm, defect_noticed: val })}
                    className={cn('px-4 py-2.5 rounded-xl border-2 text-sm font-medium capitalize transition-all',
                      eggProductionForm.defect_noticed === val ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-slate-200 text-slate-600 hover:border-emerald-300'
                    )}>{val}</button>
                ))}
              </div>
            </div>
          </div>
        );
      case 'feed_check':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div><label className={labelClass}>Date</label><input type="date" value={feedCheckForm.date} onChange={(e) => setFeedCheckForm({ ...feedCheckForm, date: e.target.value })} className={inputClass} /></div>
            <div><label className={labelClass}>Time</label><input type="time" value={feedCheckForm.time} onChange={(e) => setFeedCheckForm({ ...feedCheckForm, time: e.target.value })} className={inputClass} /></div>
            <div className="md:col-span-2">
              <label className={labelClass}>Percentage of Feed Given</label>
              <div className="relative">
                <input type="number" min="0" max="100" value={feedCheckForm.percentage} onChange={(e) => setFeedCheckForm({ ...feedCheckForm, percentage: parseFloat(e.target.value) || 0 })} className={inputClass} />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">%</span>
              </div>
              <div className="mt-2 h-2 bg-slate-100 rounded-full overflow-hidden">
                <div style={{ width: `${Math.min(100, Math.max(0, feedCheckForm.percentage))}%` }} className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all duration-300" />
              </div>
            </div>
          </div>
        );
      case 'general_note':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div><label className={labelClass}>Location</label><select value={generalNoteForm.location} onChange={(e) => setGeneralNoteForm({ ...generalNoteForm, location: e.target.value })} className={selectClass}>{locationOptions.map(loc => <option key={loc} value={loc}>{loc.replace('_', ' ')}</option>)}</select></div>
            <div><label className={labelClass}>Date</label><input type="date" value={generalNoteForm.date} onChange={(e) => setGeneralNoteForm({ ...generalNoteForm, date: e.target.value })} className={inputClass} /></div>
            <div><label className={labelClass}>Time</label><input type="time" value={generalNoteForm.time} onChange={(e) => setGeneralNoteForm({ ...generalNoteForm, time: e.target.value })} className={inputClass} /></div>
            <div className="md:col-span-2"><label className={labelClass}>Note</label><textarea value={generalNoteForm.note} onChange={(e) => setGeneralNoteForm({ ...generalNoteForm, note: e.target.value })} rows={4} className={cn(inputClass, 'resize-none')} placeholder="Enter your notes here..." /></div>
          </div>
        );
      case 'inventory_log':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div><label className={labelClass}>Type</label><select value={inventoryForm.type} onChange={(e) => setInventoryForm({ ...inventoryForm, type: e.target.value as 'food' | 'tool' })} className={selectClass}><option value="food">Food</option><option value="tool">Tool</option></select></div>
            <div><label className={labelClass}>Date of Purchase</label><input type="date" value={inventoryForm.date_of_purchase} onChange={(e) => setInventoryForm({ ...inventoryForm, date_of_purchase: e.target.value })} className={inputClass} /></div>
            <div className="md:col-span-2"><label className={labelClass}>Name of Product</label><input type="text" value={inventoryForm.name_of_product} onChange={(e) => setInventoryForm({ ...inventoryForm, name_of_product: e.target.value })} className={inputClass} placeholder="e.g., Feed, Medicine, etc." /></div>
            <div className="md:col-span-2"><label className={labelClass}>Source of Purchase</label><input type="text" value={inventoryForm.source_of_purchase} onChange={(e) => setInventoryForm({ ...inventoryForm, source_of_purchase: e.target.value })} className={inputClass} placeholder="e.g., XYZ Suppliers" /></div>
            <div className="md:col-span-2"><label className={labelClass}>Quantity of Purchase</label><input type="text" value={inventoryForm.quantity_of_purchase} onChange={(e) => setInventoryForm({ ...inventoryForm, quantity_of_purchase: e.target.value })} className={inputClass} placeholder="e.g., 50 kg, 10 units, etc." /></div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen pt-5">
      <Toaster position="top-right" />

      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-800 mb-2">
          <GradientText>Activity Logs</GradientText>
        </h1>
        <p className="text-slate-600">Track farm activities, record biosecurity events, and generate compliance reports</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 p-1.5 bg-white border border-slate-200 rounded-2xl w-fit mb-8 shadow-sm">
        {[
          { id: 'make', label: 'Create Log', icon: FileText },
          { id: 'view', label: 'View Logs', icon: List },
          { id: 'compliance', label: 'Compliance', icon: BarChart3 },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as TabType)}
              className={cn(
                'flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold transition-all duration-200',
                activeTab === tab.id
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/25'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              )}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Create Log Tab */}
      {activeTab === 'make' && (
        <div className="space-y-6">
          {/* Input Type Selection */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { id: 'form', label: 'Quick Entry', icon: List, desc: 'Digital form entry' },
              { id: 'notes', label: 'Upload Notes', icon: Upload, desc: 'Upload handwritten notes' },
              { id: 'voice', label: 'Voice Log', icon: Mic, desc: 'Record audio logs' },
            ].map((type) => {
              const Icon = type.icon;
              const isSelected = logInputType === type.id;
              return (
                <button
                  key={type.id}
                  onClick={() => setLogInputType(type.id as LogInputType)}
                  className={cn(
                    'relative p-5 rounded-2xl text-left transition-all duration-300 border-2 group',
                    isSelected
                      ? 'border-emerald-500 bg-gradient-to-br from-emerald-50 to-teal-50 shadow-lg shadow-emerald-500/10'
                      : 'border-slate-200 bg-white hover:border-emerald-300 hover:shadow-md'
                  )}
                >
                  <div className={cn(
                    'w-12 h-12 rounded-xl flex items-center justify-center mb-4 transition-all',
                    isSelected
                      ? 'bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/30'
                      : 'bg-slate-100 text-slate-500 group-hover:bg-emerald-100 group-hover:text-emerald-600'
                  )}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <div className="font-semibold text-slate-900 mb-1">{type.label}</div>
                  <div className="text-sm text-slate-500">{type.desc}</div>
                </button>
              );
            })}
          </div>

          {/* Quick Entry Form */}
          {logInputType === 'form' && (
            <GlowCard glowColor="green">
              {/* Log Type Selector - Dropdown */}
              <div className="mb-8">
                <label className="block text-sm font-semibold text-slate-700 mb-3">Select Log Type</label>
                <div className="relative">
                  <select
                    value={selectedLogType}
                    onChange={(e) => setSelectedLogType(e.target.value as LogFormType)}
                    className="w-full md:w-96 px-4 py-3 pr-10 rounded-xl border-2 border-slate-200 bg-white text-slate-800 font-medium focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all appearance-none cursor-pointer"
                  >
                    {(Object.keys(logTypeConfig) as LogFormType[]).map((type) => (
                      <option key={type} value={type}>
                        {logTypeConfig[type].label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
                </div>
              </div>

              {/* Dynamic Form */}
              <div className="bg-slate-50/50 rounded-2xl p-6 border border-slate-100">
                <div className="flex items-center gap-3 mb-6">
                  {(() => { const Icon = logTypeConfig[selectedLogType].icon; return <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/20"><Icon className="w-5 h-5 text-white" /></div>; })()}
                  <div>
                    <h3 className="font-bold text-slate-800">{logTypeConfig[selectedLogType].label}</h3>
                    <p className="text-sm text-slate-500">Fill in the details below</p>
                  </div>
                </div>
                {renderFormFields()}
              </div>

              <div className="mt-8 flex justify-end">
                <button onClick={handleSaveLog} className="px-8 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl font-semibold hover:shadow-xl hover:shadow-emerald-500/30 transition-all hover:-translate-y-0.5 active:translate-y-0">
                  Save Log Entry
                </button>
              </div>
            </GlowCard>
          )}

          {/* Upload Notes */}
          {logInputType === 'notes' && (
            <GlowCard glowColor="blue">
              <div className="border-2 border-dashed border-slate-300 rounded-2xl p-10 text-center hover:border-emerald-500 transition-colors bg-slate-50/50">
                {!uploadedFileUrl ? (
                  <div className="flex flex-col items-center">
                    <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center mb-6 shadow-xl shadow-emerald-500/30">
                      <Upload className="w-10 h-10 text-white" />
                    </div>
                    <h3 className="text-xl font-bold text-slate-800 mb-2">Upload Farmer Notes</h3>
                    <p className="text-slate-600 mb-6 max-w-md">
                      Upload PDF or image files of handwritten notes. AI will automatically extract and digitize the content.
                    </p>
                    <label className="px-8 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl font-semibold hover:shadow-lg hover:shadow-emerald-500/20 cursor-pointer transition-all">
                      <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={handleFileUpload} className="hidden" />
                      Select File
                    </label>
                    <p className="text-xs text-slate-400 mt-4">Supports: PDF, JPG, PNG (Max 10MB)</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                      <div className="flex items-center space-x-4">
                        <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center">
                          <FileImage className="w-6 h-6 text-emerald-600" />
                        </div>
                        <div className="text-left">
                          <p className="font-semibold text-slate-900">{uploadedFile?.name}</p>
                          <p className="text-xs text-slate-500">{uploadedFile ? (uploadedFile.size / 1024 / 1024).toFixed(2) + ' MB' : ''}</p>
                        </div>
                      </div>
                      <button onClick={removeUploadedFile} className="p-2 text-slate-400 hover:text-red-500 transition-colors"><X className="w-5 h-5" /></button>
                    </div>
                    {isProcessing && (
                      <div className="flex flex-col items-center py-8">
                        <Loader2 className="w-10 h-10 text-emerald-500 animate-spin mb-4" />
                        <p className="text-slate-600 font-medium">Extracting data with AI...</p>
                      </div>
                    )}
                    {extractedLogs.length > 0 && !isProcessing && (
                      <div className="text-left">
                        <div className="flex items-center gap-2 text-emerald-700 bg-emerald-50 p-4 rounded-xl mb-4 border border-emerald-100">
                          <CheckCircle2 className="w-5 h-5" />
                          <span className="font-semibold">Extracted {extractedLogs.length} entries</span>
                        </div>
                        <button onClick={handleSaveExtractedLogs} className="w-full px-6 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl font-semibold hover:shadow-lg transition-all">Done - View Logs</button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </GlowCard>
          )}

          {/* Voice Log */}
          {logInputType === 'voice' && (
            <GlowCard glowColor="purple">
              {/* Log Type Selector */}
              <div className="mb-8">
                <label className="block text-sm font-semibold text-slate-700 mb-3">Select Log Type</label>
                <div className="relative">
                  <select
                    value={selectedLogType}
                    onChange={(e) => setSelectedLogType(e.target.value as LogFormType)}
                    className="w-full md:w-96 px-4 py-3 pr-10 rounded-xl border-2 border-slate-200 bg-white text-slate-800 font-medium focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all appearance-none cursor-pointer"
                  >
                    {(Object.keys(logTypeConfig) as LogFormType[]).map((type) => (
                      <option key={type} value={type}>
                        {logTypeConfig[type].label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
                </div>
              </div>

              <div className="bg-slate-50/50 rounded-2xl p-6 border border-slate-100 mb-6">
                <div className="flex items-center gap-3 mb-4">
                  {(() => { const Icon = logTypeConfig[selectedLogType].icon; return <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-violet-500 flex items-center justify-center shadow-lg shadow-purple-500/20"><Icon className="w-5 h-5 text-white" /></div>; })()}
                  <div>
                    <h3 className="font-bold text-slate-800">{logTypeConfig[selectedLogType].label}</h3>
                    <p className="text-sm text-slate-500">Recording for this log type</p>
                  </div>
                </div>
              </div>

              <div className="space-y-6">
                <div className="text-center py-6">
                  <button
                    onClick={() => setIsRecording(!isRecording)}
                    className={cn(
                      'w-24 h-24 rounded-full flex items-center justify-center mb-6 mx-auto transition-all duration-300',
                      isRecording
                        ? 'bg-red-500 text-white shadow-2xl shadow-red-500/40 scale-110 animate-pulse'
                        : 'bg-gradient-to-br from-purple-500 to-violet-500 text-white shadow-xl shadow-purple-500/30 hover:scale-105'
                    )}
                  >
                    <Mic className="w-10 h-10" />
                  </button>
                  <h3 className="text-xl font-bold text-slate-800 mb-2">
                    {isRecording ? 'Recording in progress...' : 'Tap to Start Recording'}
                  </h3>
                  <p className="text-slate-600 max-w-md mx-auto">
                    Speak naturally in your preferred language. AI will transcribe and format the log automatically for <strong>{logTypeConfig[selectedLogType].label}</strong>.
                  </p>
                </div>

                {/* Transcribed Text Display */}
                {(transcribedText || isRecording) && (
                  <div className="bg-white rounded-xl border border-slate-200 p-6">
                    <div className="flex items-center justify-between mb-4">
                      <label className="block text-sm font-semibold text-slate-700">Transcribed Text</label>
                      {transcribedText && (
                        <button
                          onClick={() => {
                            setTranscribedText('');
                            accumulatedTextRef.current = '';
                          }}
                          className="text-xs text-slate-400 hover:text-red-500 transition-colors"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <textarea
                      value={transcribedText}
                      onChange={(e) => {
                        setTranscribedText(e.target.value);
                        // Sync ref when user manually edits
                        accumulatedTextRef.current = e.target.value;
                      }}
                      placeholder={isRecording ? 'Listening...' : 'Your transcribed text will appear here. You can edit it before saving.'}
                      rows={6}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none transition-all resize-none"
                    />
                    {isRecording && (
                      <div className="mt-3 flex items-center gap-2 text-purple-600 text-sm">
                        <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                        <span>Recording...</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Save Button */}
                {transcribedText.trim() && !isRecording && (
                  <div className="flex justify-end">
                    <button
                      onClick={handleSaveVoiceLog}
                      className="px-8 py-3 bg-gradient-to-r from-purple-500 to-violet-500 text-white rounded-xl font-semibold hover:shadow-xl hover:shadow-purple-500/30 transition-all hover:-translate-y-0.5 active:translate-y-0"
                    >
                      Save Voice Log
                    </button>
                  </div>
                )}
              </div>
            </GlowCard>
          )}
        </div>
      )}

      {/* View Logs Tab */}
      {activeTab === 'view' && (
        <div className="space-y-6">
          <GlowCard>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
              <div>
                <h2 className="text-xl font-bold text-slate-800">Biosecurity Logbook</h2>
                <p className="text-sm text-slate-500 mt-1">All activity logs in one place</p>
              </div>
              <div className="flex gap-3 flex-wrap">
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search logs..."
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setCurrentPage(1); // Reset to first page when search changes
                    }}
                    className="pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none w-64"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => {
                        setSearchQuery('');
                        setCurrentPage(1);
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <div className="relative">
                  <button
                    onClick={() => setIsFilterOpen(!isFilterOpen)}
                    className={cn(
                      "p-2.5 border rounded-xl transition-colors",
                      selectedFilterTypes.length > 0
                        ? "border-emerald-500 bg-emerald-50 text-emerald-600 hover:bg-emerald-100"
                        : "border-slate-200 hover:bg-slate-50 text-slate-600"
                    )}
                  >
                    <Filter className="w-4 h-4" />
                    {selectedFilterTypes.length > 0 && (
                      <span className="absolute -top-1 -right-1 w-5 h-5 bg-emerald-500 text-white text-xs rounded-full flex items-center justify-center">
                        {selectedFilterTypes.length}
                      </span>
                    )}
                  </button>

                  {/* Filter Popup */}
                  {isFilterOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-40"
                        onClick={() => setIsFilterOpen(false)}
                      />
                      <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 max-h-96 overflow-hidden flex flex-col">
                        {/* Header */}
                        <div className="p-4 border-b border-slate-200 bg-gradient-to-r from-emerald-50 to-teal-50">
                          <div className="flex items-center justify-between">
                            <h3 className="font-semibold text-slate-800">Filter by Activity Type</h3>
                            <button
                              onClick={() => setIsFilterOpen(false)}
                              className="p-1 hover:bg-white/50 rounded-lg transition-colors"
                            >
                              <X className="w-4 h-4 text-slate-600" />
                            </button>
                          </div>
                          {selectedFilterTypes.length > 0 && (
                            <button
                              onClick={clearFilters}
                              className="mt-2 text-xs text-emerald-600 hover:text-emerald-700 font-medium"
                            >
                              Clear all filters
                            </button>
                          )}
                        </div>

                        {/* Filter Options */}
                        <div className="overflow-y-auto p-4 space-y-2">
                          {getUniqueActivityTypes().length === 0 ? (
                            <p className="text-sm text-slate-500 text-center py-4">No activity types available</p>
                          ) : (
                            getUniqueActivityTypes().map((type) => {
                              const isSelected = selectedFilterTypes.includes(type);
                              const Icon = logTypeConfig[type as LogFormType]?.icon || FileText;
                              const label = logTypeConfig[type as LogFormType]?.label || type.replace('_', ' ');
                              const count = activityLogs.filter(log => log.type === type).length;

                              return (
                                <label
                                  key={type}
                                  className={cn(
                                    "flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all border-2",
                                    isSelected
                                      ? "bg-emerald-50 border-emerald-300"
                                      : "bg-slate-50 border-slate-200 hover:border-emerald-200"
                                  )}
                                >
                                  <input
                                    type="checkbox"
                                    checked={isSelected}
                                    onChange={() => toggleFilterType(type)}
                                    className="w-4 h-4 text-emerald-500 rounded focus:ring-emerald-500 focus:ring-2"
                                  />
                                  <div className="flex items-center gap-2 flex-1">
                                    <div className={cn(
                                      "w-8 h-8 rounded-lg flex items-center justify-center",
                                      isSelected ? "bg-emerald-100" : "bg-slate-100"
                                    )}>
                                      <Icon className={cn(
                                        "w-4 h-4",
                                        isSelected ? "text-emerald-600" : "text-slate-500"
                                      )} />
                                    </div>
                                    <div className="flex-1">
                                      <p className={cn(
                                        "text-sm font-medium",
                                        isSelected ? "text-emerald-900" : "text-slate-700"
                                      )}>
                                        {label}
                                      </p>
                                      <p className="text-xs text-slate-500">{count} log{count !== 1 ? 's' : ''}</p>
                                    </div>
                                  </div>
                                </label>
                              );
                            })
                          )}
                        </div>

                        {/* Footer */}
                        <div className="p-4 border-t border-slate-200 bg-slate-50">
                          <button
                            onClick={() => setIsFilterOpen(false)}
                            className="w-full px-4 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl font-semibold hover:shadow-lg transition-all"
                          >
                            Apply Filters
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
                <button
                  onClick={fetchActivityLogs}
                  disabled={isLoadingLogs}
                  className="p-2.5 border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-600 transition-colors disabled:opacity-50"
                  title="Refresh logs"
                >
                  <RefreshCw className={cn("w-4 h-4", isLoadingLogs && "animate-spin")} />
                </button>
                <button onClick={() => setIsReportExpanded(!isReportExpanded)} className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-slate-800 to-slate-900 text-white rounded-xl text-sm font-semibold hover:shadow-lg transition-all">
                  <Download className="w-4 h-4" />
                  <span>Generate Report</span>
                </button>
              </div>
            </div>

            {isReportExpanded && (
              <div className="mb-8 p-6 bg-gradient-to-br from-slate-50 to-slate-100/50 rounded-2xl border border-slate-200">
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <h3 className="font-bold text-slate-800 mb-1">Generate Compliance Report</h3>
                    <p className="text-sm text-slate-500">Select date range and download PDF report</p>
                  </div>
                  <button onClick={() => setIsReportExpanded(false)} className="p-1 text-slate-400 hover:text-slate-600 transition-colors"><X className="w-5 h-5" /></button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div><label className="text-xs font-semibold text-slate-500 uppercase mb-2 block">Start Date</label><input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 focus:border-emerald-500 outline-none" /></div>
                  <div><label className="text-xs font-semibold text-slate-500 uppercase mb-2 block">End Date</label><input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 focus:border-emerald-500 outline-none" /></div>
                  <div className="flex items-end"><button onClick={handleGenerateReport} disabled={isDownloading} className="w-full px-4 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl text-sm font-semibold hover:shadow-lg transition-all disabled:opacity-50">{isDownloading ? 'Generating...' : 'Download PDF'}</button></div>
                </div>
              </div>
            )}

            {isLoadingLogs ? (
              <div className="flex flex-col items-center justify-center py-12">
                <Loader2 className="w-8 h-8 text-emerald-500 animate-spin mb-4" />
                <p className="text-slate-600 font-medium">Loading activity logs...</p>
              </div>
            ) : filteredLogs.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12">
                <FileText className="w-12 h-12 text-slate-300 mb-4" />
                <p className="text-slate-600 font-medium">
                  {selectedFilterTypes.length > 0 || searchQuery.trim() !== ''
                    ? 'No logs match your search or filters'
                    : 'No activity logs found'}
                </p>
                <p className="text-sm text-slate-400 mt-1">
                  {selectedFilterTypes.length > 0 || searchQuery.trim() !== ''
                    ? 'Try adjusting your search or filters'
                    : 'Start creating logs to see them here'}
                </p>
                {(selectedFilterTypes.length > 0 || searchQuery.trim() !== '') && (
                  <button
                    onClick={() => {
                      clearFilters();
                      setSearchQuery('');
                    }}
                    className="mt-4 px-4 py-2 text-sm text-emerald-600 hover:text-emerald-700 font-medium"
                  >
                    Clear all filters
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                  <table className="w-full">
                    <thead className="bg-gradient-to-r from-slate-50 to-slate-100 border-b border-slate-200">
                      <tr>
                        <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Date & Time</th>
                        <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Type</th>
                        <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Details</th>
                        <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredLogs.slice((currentPage - 1) * logsPerPage, currentPage * logsPerPage).map((log) => (
                        <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm font-semibold text-slate-800">{new Date(log.timestamp).toLocaleDateString()}</div>
                            <div className="text-xs text-slate-400">{new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={cn("inline-flex items-center px-3 py-1 rounded-lg text-xs font-semibold capitalize", getTypeColorClasses(log.type))}>
                              {logTypeConfig[log.type as LogFormType]?.label || log.type.replace('_', ' ')}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-slate-600 max-w-xs truncate">{log.description}</td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex flex-col gap-2">
                              {log.metadata?.status && (
                                <span className={cn("inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold w-fit",
                                  log.metadata.status.toLowerCase() === 'completed' || log.metadata.status.toLowerCase() === 'disinfected'
                                    ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600"
                                )}>
                                  {(log.metadata.status.toLowerCase() === 'completed' || log.metadata.status.toLowerCase() === 'disinfected') && <CheckCircle2 className="w-3 h-3" />}
                                  {log.metadata.status}
                                </span>
                              )}
                              {(log as any).isPendingVerification && log.type === 'inventory_log' && (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-amber-100 text-amber-700 w-fit">
                                  <AlertTriangle className="w-3 h-3" />
                                  Verification Pending
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex items-center justify-between mt-6 pt-6 border-t border-slate-100">
                  <p className="text-sm text-slate-500">
                    Showing <span className="font-semibold text-slate-700">{(currentPage - 1) * logsPerPage + 1}-{Math.min(currentPage * logsPerPage, filteredLogs.length)}</span> of <span className="font-semibold text-slate-700">{filteredLogs.length}</span>
                    {(selectedFilterTypes.length > 0 || searchQuery.trim() !== '') && (
                      <span className="text-emerald-600 ml-2">({activityLogs.length} total)</span>
                    )}
                  </p>
                  <div className="flex gap-2">
                    <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} className="flex items-center gap-1 px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium hover:bg-slate-50 disabled:opacity-50 transition-colors"><ChevronLeft className="w-4 h-4" />Prev</button>
                    <button onClick={() => setCurrentPage(p => Math.min(Math.ceil(filteredLogs.length / logsPerPage), p + 1))} disabled={currentPage === Math.ceil(filteredLogs.length / logsPerPage)} className="flex items-center gap-1 px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium hover:bg-slate-50 disabled:opacity-50 transition-colors">Next<ChevronRight className="w-4 h-4" /></button>
                  </div>
                </div>
              </>
            )}
          </GlowCard>
        </div>
      )}

      {/* Compliance Tab */}
      {activeTab === 'compliance' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-800">Compliance Analysis</h2>
              <p className="text-sm text-slate-500 mt-1">AI-powered biosecurity compliance insights</p>
            </div>
            {!analysisComplete && (
              <button onClick={handleAnalyzeLogs} disabled={isAnalyzing} className="px-6 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl font-semibold hover:shadow-xl hover:shadow-emerald-500/25 transition-all disabled:opacity-70 flex items-center gap-2">
                {isAnalyzing ? <Loader2 className="w-5 h-5 animate-spin" /> : <BarChart3 className="w-5 h-5" />}
                {isAnalyzing ? 'Analyzing...' : 'Run Analysis'}
              </button>
            )}
          </div>

          {analysisError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {analysisError}
            </div>
          )}

          {analysisComplete ? (
            <div className="space-y-6">
              {/* Score Card */}
              <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-500 p-8 text-white shadow-2xl shadow-emerald-500/30">
                <div className="absolute inset-0 bg-grid-pattern opacity-10" />
                <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-8">
                  <div className="text-center lg:text-left">
                    <p className="text-emerald-100 font-medium mb-2">Overall Compliance Score</p>
                    <div className="text-6xl font-bold mb-2">
                      {typeof complianceData?.overall_score === 'number' ? `${complianceData.overall_score}%` : '—'}
                    </div>
                    <p className="text-xl font-semibold text-emerald-50">{complianceData?.grade || 'Grade not available'}</p>
                    <p className="text-xs text-emerald-100 mt-2">
                      Updated {complianceData?.calculated_at ? new Date(complianceData.calculated_at).toLocaleString() : '—'}
                    </p>
                  </div>
                  <div className="flex-1 max-w-xl bg-white/10 backdrop-blur-sm p-6 rounded-2xl border border-white/20">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0">
                        <TrendingUp className="w-6 h-6" />
                      </div>
                      <div>
                        <p className="font-semibold text-lg mb-1">Positive Trend</p>
                        <p className="text-emerald-100 text-sm">+4% improvement from last month. Sanitation protocols are effectively preventing cross-contamination.</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* KPI Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatCard
                  title="Compliance Rate"
                  value={complianceData?.compliance_rate || 0}
                  suffix="%"
                  icon={Shield}
                  color="green"
                  trend={{ value: 0, label: 'Latest run', positive: true }}
                />
                <StatCard
                  title="Total Activities"
                  value={complianceData?.total_activities || 0}
                  icon={List}
                  color="blue"
                  trend={{ value: 0, label: 'logged events', positive: true }}
                />
                <StatCard
                  title="Feed Management Logs"
                  value={complianceData?.achievements?.feed_management?.count || 0}
                  icon={Utensils}
                  color="green"
                  trend={{ value: 0, label: 'recent activity', positive: true }}
                />
              </div>

              {/* Details */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <GlowCard glowColor="orange">
                  <div className="flex items-center gap-3 mb-5">
                    <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center">
                      <AlertTriangle className="w-5 h-5 text-amber-600" />
                    </div>
                    <h3 className="font-bold text-slate-800">Areas Requiring Attention</h3>
                  </div>
                  {complianceData?.areas_requiring_attention?.length ? (
                    <div className="space-y-3">
                      {complianceData.areas_requiring_attention.map((item, i) => (
                        <div key={i} className="p-4 bg-amber-50 rounded-xl border border-amber-100 text-sm text-amber-900">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="font-semibold uppercase text-xs text-amber-700">{item.severity}</span>
                            <span className="px-2 py-1 rounded-md bg-white/70 text-amber-800 text-[11px] font-semibold">
                              {item.activity_type}
                            </span>
                            <span className="text-amber-600 text-xs">{item.count} instances</span>
                          </div>
                          <p className="text-amber-900 mb-2">{item.description}</p>
                          {item.examples?.length > 0 && (
                            <ul className="list-disc list-inside text-amber-800 space-y-1">
                              {item.examples.slice(0, 3).map((ex, idx) => (
                                <li key={idx} className="text-[13px]">{ex}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-amber-800">No attention items reported.</p>
                  )}
                </GlowCard>

                <GlowCard glowColor="green">
                  <div className="flex items-center gap-3 mb-5">
                    <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    </div>
                    <h3 className="font-bold text-slate-800">Key Achievements</h3>
                  </div>
                  {complianceData?.key_achievements?.length ? (
                    <div className="space-y-3">
                      {complianceData.key_achievements.map((achievement, i) => (
                        <div key={i} className="flex gap-3 p-4 bg-emerald-50 rounded-xl border border-emerald-100 text-sm text-emerald-900">
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                          <div>
                            <p className="font-semibold text-emerald-800">{achievement.activity_type}</p>
                            <p className="text-sm text-emerald-700">{achievement.description}</p>
                            <p className="text-xs text-emerald-600 mt-1">
                              Streak: {achievement.streak_days} days • Consistency {achievement.consistency_percentage}%
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-emerald-700">No achievements available.</p>
                  )}
                </GlowCard>
              </div>

              {/* Risk Alerts & Incidents */}
              <GlowCard glowColor="red">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-red-500 to-rose-500 flex items-center justify-center shadow-lg shadow-red-500/20">
                    <AlertTriangle className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800 text-lg">Risk Alerts & Incidents</h3>
                    <p className="text-sm text-slate-500">Recent incidents requiring immediate attention</p>
                  </div>
                </div>
                {complianceData?.risk_incidents?.length ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {complianceData.risk_incidents.map((alert, i) => (
                      <div key={i} className="p-4 rounded-xl border-l-4 transition-all hover:shadow-md bg-red-50 border-red-500">
                        <div className="flex items-start gap-3">
                          <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 bg-red-100">
                            <AlertTriangle className="w-4 h-4 text-red-600" />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="font-semibold text-sm text-red-900 capitalize">{alert.incident_type.replace('_', ' ')}</h4>
                              <span className="px-2 py-0.5 rounded text-xs font-medium uppercase bg-red-200 text-red-800">
                                {alert.count} incidents
                              </span>
                            </div>
                            <p className="text-sm text-red-700">{alert.description}</p>
                            {alert.last_incident && (
                              <p className="text-xs text-red-600 mt-1">
                                Last incident: {new Date(alert.last_incident).toLocaleString()}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-red-700">No incidents detected.</p>
                )}
              </GlowCard>

              {/* Actionable Improvement Recommendations */}
              <GlowCard glowColor="blue">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-blue-500/20">
                    <TrendingUp className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800 text-lg">Actionable Improvement Recommendations</h3>
                    <p className="text-sm text-slate-500">AI-generated suggestions to enhance biosecurity</p>
                  </div>
                </div>
                {complianceData?.recommendations?.length ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {complianceData.recommendations.map((item, idx) => (
                      <div key={`${item.title}-${idx}`} className="p-5 rounded-xl bg-gradient-to-br from-blue-50 to-cyan-50 border border-blue-100 hover:shadow-md transition-all">
                        <div className="flex items-start gap-4">
                          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center flex-shrink-0 shadow-md">
                            <span className="text-white font-bold text-sm">{item.priority}</span>
                          </div>
                          <div className="flex-1">
                            <h4 className="font-semibold text-blue-900 mb-1">{item.title}</h4>
                            <p className="text-sm text-blue-700 mb-2">{item.description}</p>
                            {item.action_items?.length > 0 && (
                              <ul className="list-disc list-inside text-sm text-blue-800 space-y-1">
                                {item.action_items.map((action, actionIdx) => (
                                  <li key={actionIdx}>{action}</li>
                                ))}
                              </ul>
                            )}
                            {item.estimated_impact && (
                              <p className="text-xs text-blue-600 mt-2">Impact: {item.estimated_impact}</p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-blue-700">No recommendations available.</p>
                )}
              </GlowCard>

              <button onClick={() => setAnalysisComplete(false)} className="px-6 py-3 bg-slate-800 text-white rounded-xl font-semibold hover:bg-slate-700 transition-colors flex items-center gap-2">
                <BarChart3 className="w-4 h-4" />
                Run New Analysis
              </button>
            </div>
          ) : (
            <GlowCard className="text-center py-20">
              <div className="w-24 h-24 bg-gradient-to-br from-slate-100 to-slate-200 rounded-3xl flex items-center justify-center mx-auto mb-8">
                <BarChart3 className="w-12 h-12 text-slate-400" />
              </div>
              <h3 className="text-2xl font-bold text-slate-800 mb-3">Ready to Analyze</h3>
              <p className="text-slate-500 max-w-md mx-auto">
                Click the button above to process recent logs and generate AI-powered insights about your farm's biosecurity compliance.
              </p>
            </GlowCard>
          )}
        </div>
      )}

      {/* Disposal Method Modal */}
      {isDisposalModalOpen && mortalityForm.disposal_method && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={() => setIsDisposalModalOpen(false)}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden" onClick={(e) => e.stopPropagation()}>
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-emerald-500 to-teal-500 px-6 py-5 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-bold">
                    {mortalityDisposalMethods[mortalityForm.disposal_method as keyof typeof mortalityDisposalMethods]?.label}
                  </h3>
                  <p className="text-emerald-50 text-sm mt-1">Complete all steps in order before saving</p>
                </div>
                <button
                  onClick={() => setIsDisposalModalOpen(false)}
                  className="p-2 hover:bg-white/20 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-200px)]">
              <div className="space-y-3">
                {mortalityDisposalMethods[mortalityForm.disposal_method as keyof typeof mortalityDisposalMethods]?.steps.map((step, index) => {
                  const isCurrentStep = index === 0 || mortalityForm.checklist[index - 1] === true;
                  const isCompleted = mortalityForm.checklist[index] === true;
                  const isDisabled = !isCurrentStep && !isCompleted;

                  return (
                    <label
                      key={index}
                      className={cn(
                        "flex items-start gap-3 p-4 rounded-xl border-2 transition-all",
                        isDisabled
                          ? "bg-slate-50 border-slate-100 opacity-50 cursor-not-allowed"
                          : isCompleted
                            ? "bg-emerald-50 border-emerald-500 cursor-pointer"
                            : "bg-white border-slate-200 hover:border-emerald-300 cursor-pointer group"
                      )}
                    >
                      <div className="flex items-center gap-2 min-w-[24px] mt-0.5">
                        <input
                          type="checkbox"
                          checked={mortalityForm.checklist[index] || false}
                          disabled={isDisabled}
                          onChange={(e) => {
                            if (!isDisabled) {
                              const newChecklist = [...mortalityForm.checklist];
                              newChecklist[index] = e.target.checked;
                              setMortalityForm({ ...mortalityForm, checklist: newChecklist });
                            }
                          }}
                          className={cn(
                            "w-6 h-6 rounded border-slate-300 focus:ring-2 focus:ring-emerald-500/20",
                            isDisabled ? "cursor-not-allowed" : "cursor-pointer text-emerald-600"
                          )}
                        />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className={cn(
                            "text-xs font-bold px-2 py-1 rounded-full",
                            isCompleted ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-600"
                          )}>
                            Step {index + 1}
                          </span>
                        </div>
                        <p className={cn(
                          "text-sm leading-relaxed",
                          isDisabled ? "text-slate-400" : isCompleted ? "text-slate-700" : "text-slate-700 group-hover:text-slate-900"
                        )}>
                          {step}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>

              {/* Progress Bar */}
              {mortalityForm.checklist.length > 0 && (
                <div className="mt-6 p-4 bg-slate-50 rounded-xl">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-slate-700">Progress</span>
                    <span className="text-sm font-bold text-emerald-600">
                      {mortalityForm.checklist.filter(Boolean).length}/{mortalityForm.checklist.length} completed
                    </span>
                  </div>
                  <div className="bg-slate-200 rounded-full h-3 overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-emerald-500 to-teal-500 h-full transition-all duration-300"
                      style={{
                        width: `${(mortalityForm.checklist.filter(Boolean).length / mortalityForm.checklist.length) * 100}%`
                      }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <button
                onClick={() => setIsDisposalModalOpen(false)}
                className="px-4 py-2 text-slate-600 hover:bg-slate-200 rounded-lg transition-colors font-medium"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  const allCompleted = mortalityForm.checklist.every(step => step === true);
                  if (allCompleted) {
                    setIsDisposalModalOpen(false);
                    toast.success('All disposal steps completed!');
                  } else {
                    toast.error('Please complete all steps before closing');
                  }
                }}
                disabled={!mortalityForm.checklist.every(step => step === true)}
                className="px-6 py-2 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-lg font-semibold hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Logs;