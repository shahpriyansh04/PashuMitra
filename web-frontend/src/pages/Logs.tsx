import { ReactNode, useState, useEffect, useRef } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Filter,
  List,
  Loader2,
  Mic,
  RefreshCw,
  Search,
  Upload,
  X,
} from 'lucide-react';
import pdfGenerationService from '../services/pdfGenerationService';
import api, { errorMessage } from '../services/api';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { DemoBadge } from '../components/shared/DemoBadge';
import { Notice } from '../components/shared/Notice';
import { SAMPLE_NOTE_URL, SAMPLE_SENTENCES } from '../data/demoSamples';
import { Figures } from '../components/shared/Figures';
import { Loading } from '../components/shared/Loading';
import { PageHead } from '../components/shared/PageHead';
import { Tabs } from '../components/shared/Tabs';
import { Toasts } from '../components/shared/Toasts';
import toast from 'react-hot-toast';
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

const logTypeConfig: Record<LogFormType, { label: string }> = {
  visitor_entry: { label: 'Visitor Entry' },
  vehicle_entry: { label: 'Vehicle Entry' },
  vaccination: { label: 'Vaccination' },
  mortality: { label: 'Mortality' },
  footbath_disinfection: { label: 'Footbath Disinfection' },
  shed_disinfection: { label: 'Shed Disinfection' },
  water_disinfection: { label: 'Water Disinfection' },
  waste_disposal: { label: 'Waste Disposal' },
  disease_report: { label: 'Disease Report' },
  morbidity: { label: 'Morbidity' },
  egg_production: { label: 'Egg Production' },
  feed_check: { label: 'Feed Check' },
  general_note: { label: 'General Note' },
  inventory_log: { label: 'Inventory Log' },
};

const TABS = [
  { id: 'make', label: 'Create Log' },
  { id: 'view', label: 'View Logs' },
  { id: 'compliance', label: 'Compliance' },
] as const;

const INPUT_TYPES = [
  { id: 'form', label: 'Quick Entry', icon: List, desc: 'Digital form entry' },
  { id: 'notes', label: 'Upload Notes', icon: Upload, desc: 'Upload handwritten notes' },
  { id: 'voice', label: 'Voice Log', icon: Mic, desc: 'Record audio logs' },
] as const;

const typeLabel = (type: string) => logTypeConfig[type as LogFormType]?.label || type.replace(/_/g, ' ');

const LogTypeSelect = ({ value, onChange }: { value: LogFormType; onChange: (type: LogFormType) => void }) => (
  <label className="block md:max-w-sm">
    <span className="field-label">Select Log Type</span>
    <select value={value} onChange={(e) => onChange(e.target.value as LogFormType)} className="field min-h-[48px] cursor-pointer text-lg font-medium">
      {(Object.keys(logTypeConfig) as LogFormType[]).map((type) => <option key={type} value={type}>{logTypeConfig[type].label}</option>)}
    </select>
  </label>
);

/** Two or three answers side by side */
const OptionRow = ({ label, options, value, onChange }: { label: string; options: readonly string[]; value: string; onChange: (value: string) => void }) => (
  <div role="group" aria-label={label}>
    <span className="field-label">{label}</span>
    <div className="flex gap-2.5">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={value === option}
          onClick={() => onChange(option)}
          className={cn('min-h-[48px] flex-1 border px-3 font-medium capitalize transition-colors', value === option ? 'border-ink bg-ink text-white' : 'border-stone hover:border-ink')}
        >
          {option}
        </button>
      ))}
    </div>
  </div>
);

const Block = ({ title, note, children }: { title: string; note?: string; children: ReactNode }) => (
  <section className="min-w-0">
    <h3 className="font-display text-2xl font-medium leading-tight">{title}</h3>
    {note && <p className="text-stone">{note}</p>}
    <div className="mt-3">{children}</div>
  </section>
);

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
  const [transcribedText, setTranscribedText] = useState('');
  const accumulatedTextRef = useRef('');
  const speech = useSpeechRecognition(
    'en-IN',
    (text) => setTranscribedText(`${accumulatedTextRef.current} ${text}`.trim()),
    (message) => toast.error(message)
  );
  const isRecording = speech.isRecording;
  const setIsRecording = (record: boolean) => {
    if (!record) return speech.stop();
    // Keep what is already written and add the new recording to it
    accumulatedTextRef.current = transcribedText;
    speech.start();
  };
  const [isDemoReading, setIsDemoReading] = useState(false);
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
    return date.toLocaleDateString('en-CA');
  });
  const [endDate, setEndDate] = useState(() => {
    return new Date().toLocaleDateString('en-CA');
  });
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [selectedFilterTypes, setSelectedFilterTypes] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isDisposalModalOpen, setIsDisposalModalOpen] = useState(false);

  // Form states for different log types
  const [visitorForm, setVisitorForm] = useState({
    visitor_name: '', purpose: '', ppe_used: 'yes', footbath_used: 'yes',
    entry_date: new Date().toLocaleDateString('en-CA'), entry_time: '',
    exit_date: '', exit_time: ''
  });
  const [vehicleForm, setVehicleForm] = useState({
    vehicle_number: '', purpose: '', vehicle_disinfected: 'yes',
    entry_date: new Date().toLocaleDateString('en-CA'), entry_time: '',
    exit_date: '', exit_time: ''
  });
  const [vaccinationForm, setVaccinationForm] = useState({
    vaccination_name: '', location: 'poultry_shed_1',
    date: new Date().toLocaleDateString('en-CA'), time: ''
  });
  const [mortalityForm, setMortalityForm] = useState({
    date: new Date().toLocaleDateString('en-CA'), count: 0,
    disposal_method: '', mortality_percent: 0,
    checklist: [] as boolean[]
  });
  const [footbathForm, setFootbathForm] = useState({
    location: 'poultry_shed_1', status: 'yes',
    date: new Date().toLocaleDateString('en-CA'), time: ''
  });
  const [shedDisinfectionForm, setShedDisinfectionForm] = useState({
    location: 'poultry_shed_1', status: 'yes',
    date: new Date().toLocaleDateString('en-CA'), time: ''
  });
  const [waterDisinfectionForm, setWaterDisinfectionForm] = useState({
    date: new Date().toLocaleDateString('en-CA'), time: '', chlorine_added: 'yes'
  });
  const [wasteDisposalForm, setWasteDisposalForm] = useState({
    waste_type: 'litter', location: 'poultry_shed_1',
    disposal_method: 'compost_pit',
    date: new Date().toLocaleDateString('en-CA'), time: ''
  });
  const [diseaseReportForm, setDiseaseReportForm] = useState({
    location: 'poultry_shed_1', disease_name: '',
    date: new Date().toLocaleDateString('en-CA'), time: ''
  });
  const [morbidityForm, setMorbidityForm] = useState({
    morbidity_reported: ['']
  });
  const [eggProductionForm, setEggProductionForm] = useState({
    count_status: 'medium', defect_noticed: 'no'
  });
  const [feedCheckForm, setFeedCheckForm] = useState({
    date: new Date().toLocaleDateString('en-CA'), time: '', percentage: 0
  });
  const [generalNoteForm, setGeneralNoteForm] = useState({
    location: 'poultry_shed_1', note: '',
    date: new Date().toLocaleDateString('en-CA'), time: ''
  });
  const [inventoryForm, setInventoryForm] = useState({
    type: 'food', // 'food' or 'tool'
    source_of_purchase: '',
    date_of_purchase: new Date().toLocaleDateString('en-CA'),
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
    recommendations_error?: string | null;
    demo_recommendations?: boolean;
  };

  const [complianceData, setComplianceData] = useState<ComplianceAnalysis | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  // Score of this month minus last month, null when there is only one month
  const [trendChange, setTrendChange] = useState<number | null>(null);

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
          date: new Date().toLocaleDateString('en-CA'),
        };
      case 'egg_production':
        return {
          count_status: eggProductionForm.count_status,
          defect_noticed: eggProductionForm.defect_noticed === 'yes',
          date: new Date().toLocaleDateString('en-CA'),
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


            if (pendingId) {
              const pendingItems = JSON.parse(localStorage.getItem('pendingInventoryVerifications') || '[]');

              // Check if this ID already exists to avoid duplicates
              if (!pendingItems.some((item: any) => item.id === pendingId)) {
                const newPendingItem = {
                  id: pendingId,
                  ...responseData.data.activity.activity_json,
                  transcribed_text: transcribedText.trim(),
                  date_of_purchase: new Date().toLocaleDateString('en-CA'),
                  timestamp: new Date().toISOString(),
                };

                pendingItems.push(newPendingItem);
                localStorage.setItem('pendingInventoryVerifications', JSON.stringify(pendingItems));


                // Trigger custom event to update navbar
                window.dispatchEvent(new CustomEvent('inventoryVerificationPending'));
              }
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
        const { data } = await api.post('/activity/create', {
          activity_type: selectedLogType,
          value: transcribedText.trim(),
        });

        toast.success(
          data.data.demo ? 'Voice log saved. Details were filled in with keyword rules (demo mode).' : 'Voice log saved successfully!',
          { id: 'save-voice-log' }
        );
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
      toast.error(errorMessage(error, 'Failed to save voice log'), { id: 'save-voice-log' });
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
            date_of_purchase: new Date().toLocaleDateString('en-CA'),
            name_of_product: '',
            quantity_of_purchase: ''
          });
          return; // Exit early on success
        } catch (error: any) {
          // Handle 409 as success case (pending verification)
          if (error.response?.status === 409) {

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


                // Trigger custom event to update navbar
                window.dispatchEvent(new CustomEvent('inventoryVerificationPending'));
              }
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
              date_of_purchase: new Date().toLocaleDateString('en-CA'),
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
            entry_date: new Date().toLocaleDateString('en-CA'), entry_time: '',
            exit_date: '', exit_time: ''
          });
          break;
        case 'vehicle_entry':
          setVehicleForm({
            vehicle_number: '', purpose: '', vehicle_disinfected: 'yes',
            entry_date: new Date().toLocaleDateString('en-CA'), entry_time: '',
            exit_date: '', exit_time: ''
          });
          break;
        case 'vaccination':
          setVaccinationForm({
            vaccination_name: '', location: 'poultry_shed_1',
            date: new Date().toLocaleDateString('en-CA'), time: ''
          });
          break;
        case 'mortality':
          setMortalityForm({
            date: new Date().toLocaleDateString('en-CA'), count: 0,
            disposal_method: '', mortality_percent: 0,
            checklist: []
          });
          break;
        case 'footbath_disinfection':
          setFootbathForm({
            location: 'poultry_shed_1', status: 'yes',
            date: new Date().toLocaleDateString('en-CA'), time: ''
          });
          break;
        case 'shed_disinfection':
          setShedDisinfectionForm({
            location: 'poultry_shed_1', status: 'yes',
            date: new Date().toLocaleDateString('en-CA'), time: ''
          });
          break;
        case 'water_disinfection':
          setWaterDisinfectionForm({
            date: new Date().toLocaleDateString('en-CA'), time: '', chlorine_added: 'yes'
          });
          break;
        case 'waste_disposal':
          setWasteDisposalForm({
            waste_type: 'litter', location: 'poultry_shed_1',
            disposal_method: 'compost_pit',
            date: new Date().toLocaleDateString('en-CA'), time: ''
          });
          break;
        case 'disease_report':
          setDiseaseReportForm({
            location: 'poultry_shed_1', disease_name: '',
            date: new Date().toLocaleDateString('en-CA'), time: ''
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
            date: new Date().toLocaleDateString('en-CA'), time: '', percentage: 0
          });
          break;
        case 'general_note':
          setGeneralNoteForm({
            location: 'poultry_shed_1', note: '',
            date: new Date().toLocaleDateString('en-CA'), time: ''
          });
          break;
        case 'inventory_log' as LogFormType:
          setInventoryForm({
            type: 'food',
            source_of_purchase: '',
            date_of_purchase: new Date().toLocaleDateString('en-CA'),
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
      toast.error(errorMessage(error, 'Failed to save log entry'), { id: 'save-log' });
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

  const handleSampleNote = async () => {
    const response = await fetch(SAMPLE_NOTE_URL);
    const file = new File([await response.blob()], 'handwritten-note.jpg', { type: 'image/jpeg' });
    setUploadedFile(file);
    setUploadedFileUrl(URL.createObjectURL(file));
    processFileWithOCR(file);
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
      });

      // Handle response - can be single activity or multiple activities (tabular)
      const responseData = response.data?.data || response.data;
      setIsDemoReading(Boolean(responseData?.demo));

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
        toast.success(responseData.demo ? 'Demo: showing the entries of the sample note' : `Successfully extracted ${activities.length} log entries!`, { id: 'ocr-loading', duration: 4000 });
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
      toast.error(errorMessage(error, 'Failed to extract data from file'), { id: 'ocr-loading', duration: 5000 });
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
    if (isDemoReading) toast('Demo entries are not saved to your logs.');
    else toast.success(`${extractedLogs.length} log(s) have been saved successfully!`);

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
      });

      const payload =
        response.data?.method_name ||
        response.data?.data ||
        response.data;

      if (!payload || typeof payload.overall_score === 'undefined') {
        throw new Error('Unexpected response');
      }

      setComplianceData(payload);
      const months = (await api.get('/activity/compliance-analysis/trend')).data?.method_name?.trends || [];
      setTrendChange(months.length > 1 ? months[months.length - 1].compliance_score - months[months.length - 2].compliance_score : null);
      setAnalysisComplete(true);
      toast.success('Compliance analysis completed!', { id: 'analysis-loading', duration: 3000 });
    } catch (error: any) {
      console.error('Compliance analysis failed:', error);
      const message = errorMessage(error, 'Analysis failed.');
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
      toast.error(errorMessage(error, 'Failed to fetch activity logs'));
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

  // Reset transcribed text when log type changes
  useEffect(() => {
    if (logInputType === 'voice') {
      setTranscribedText('');
      accumulatedTextRef.current = '';
    }
  }, [selectedLogType, logInputType]);

  const renderFormFields = () => {
    const inputClass = 'field';
    const selectClass = 'field cursor-pointer';

    switch (selectedLogType) {
      case 'visitor_entry':
        return (
          <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
            <label className="block"><span className="field-label">Visitor Name</span><input type="text" value={visitorForm.visitor_name} onChange={(e) => setVisitorForm({ ...visitorForm, visitor_name: e.target.value })} className={inputClass} placeholder="Enter visitor name" /></label>
            <label className="block"><span className="field-label">Purpose</span><input type="text" value={visitorForm.purpose} onChange={(e) => setVisitorForm({ ...visitorForm, purpose: e.target.value })} className={inputClass} placeholder="Purpose of visit" /></label>
            <label className="block"><span className="field-label">PPE Used</span><select value={visitorForm.ppe_used} onChange={(e) => setVisitorForm({ ...visitorForm, ppe_used: e.target.value })} className={selectClass}><option value="yes">Yes</option><option value="no">No</option></select></label>
            <label className="block"><span className="field-label">Footbath Used</span><select value={visitorForm.footbath_used} onChange={(e) => setVisitorForm({ ...visitorForm, footbath_used: e.target.value })} className={selectClass}><option value="yes">Yes</option><option value="no">No</option></select></label>
            <label className="block"><span className="field-label">Entry Date</span><input type="date" value={visitorForm.entry_date} onChange={(e) => setVisitorForm({ ...visitorForm, entry_date: e.target.value })} className={inputClass} /></label>
            <label className="block"><span className="field-label">Entry Time</span><input type="time" value={visitorForm.entry_time} onChange={(e) => setVisitorForm({ ...visitorForm, entry_time: e.target.value })} className={inputClass} /></label>
            <label className="block"><span className="field-label">Exit Date</span><input type="date" value={visitorForm.exit_date} onChange={(e) => setVisitorForm({ ...visitorForm, exit_date: e.target.value })} className={inputClass} /></label>
            <label className="block"><span className="field-label">Exit Time</span><input type="time" value={visitorForm.exit_time} onChange={(e) => setVisitorForm({ ...visitorForm, exit_time: e.target.value })} className={inputClass} /></label>
          </div>
        );
      case 'vehicle_entry':
        return (
          <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
            <label className="block"><span className="field-label">Vehicle Number</span><input type="text" value={vehicleForm.vehicle_number} onChange={(e) => setVehicleForm({ ...vehicleForm, vehicle_number: e.target.value })} className={inputClass} placeholder="e.g., MH-12-AB-1234" /></label>
            <label className="block"><span className="field-label">Purpose</span><input type="text" value={vehicleForm.purpose} onChange={(e) => setVehicleForm({ ...vehicleForm, purpose: e.target.value })} className={inputClass} placeholder="Purpose of entry" /></label>
            <label className="block"><span className="field-label">Vehicle Disinfected</span><select value={vehicleForm.vehicle_disinfected} onChange={(e) => setVehicleForm({ ...vehicleForm, vehicle_disinfected: e.target.value })} className={selectClass}><option value="yes">Yes</option><option value="no">No</option></select></label>
            <label className="block"><span className="field-label">Entry Date</span><input type="date" value={vehicleForm.entry_date} onChange={(e) => setVehicleForm({ ...vehicleForm, entry_date: e.target.value })} className={inputClass} /></label>
            <label className="block"><span className="field-label">Entry Time</span><input type="time" value={vehicleForm.entry_time} onChange={(e) => setVehicleForm({ ...vehicleForm, entry_time: e.target.value })} className={inputClass} /></label>
            <label className="block"><span className="field-label">Exit Date</span><input type="date" value={vehicleForm.exit_date} onChange={(e) => setVehicleForm({ ...vehicleForm, exit_date: e.target.value })} className={inputClass} /></label>
            <label className="block"><span className="field-label">Exit Time</span><input type="time" value={vehicleForm.exit_time} onChange={(e) => setVehicleForm({ ...vehicleForm, exit_time: e.target.value })} className={inputClass} /></label>
          </div>
        );
      case 'vaccination':
        return (
          <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
            <label className="block"><span className="field-label">Vaccination Name</span><input type="text" value={vaccinationForm.vaccination_name} onChange={(e) => setVaccinationForm({ ...vaccinationForm, vaccination_name: e.target.value })} className={inputClass} placeholder="e.g., Newcastle Disease" /></label>
            <label className="block"><span className="field-label">Location</span><select value={vaccinationForm.location} onChange={(e) => setVaccinationForm({ ...vaccinationForm, location: e.target.value })} className={selectClass}>{locationOptions.map(loc => <option key={loc} value={loc}>{loc.replace(/_/g, ' ')}</option>)}</select></label>
            <label className="block"><span className="field-label">Date</span><input type="date" value={vaccinationForm.date} onChange={(e) => setVaccinationForm({ ...vaccinationForm, date: e.target.value })} className={inputClass} /></label>
            <label className="block"><span className="field-label">Time</span><input type="time" value={vaccinationForm.time} onChange={(e) => setVaccinationForm({ ...vaccinationForm, time: e.target.value })} className={inputClass} /></label>
          </div>
        );
      case 'mortality':
        const selectedMethod = mortalityForm.disposal_method as keyof typeof mortalityDisposalMethods;
        const allStepsCompleted = mortalityForm.checklist.length > 0 && mortalityForm.checklist.every(step => step === true);

        return (
          <div className="space-y-5">
            <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
              <label className="block"><span className="field-label">Date</span><input type="date" value={mortalityForm.date} onChange={(e) => setMortalityForm({ ...mortalityForm, date: e.target.value })} className={inputClass} /></label>
              <label className="block"><span className="field-label">Count</span><input type="number" min="0" value={mortalityForm.count} onChange={(e) => setMortalityForm({ ...mortalityForm, count: parseInt(e.target.value) || 0 })} className={inputClass} /></label>
              <label className="block"><span className="field-label">Mortality Percentage</span><input type="number" min="0" max="100" step="0.1" value={mortalityForm.mortality_percent} onChange={(e) => setMortalityForm({ ...mortalityForm, mortality_percent: parseFloat(e.target.value) || 0 })} className={inputClass} /></label>

              {/* Disposal Method Dropdown */}
              <label className="block">
                <span className="field-label">Disposal Method *</span>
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
              </label>
            </div>

            {/* Show completion status if method selected */}
            {mortalityForm.disposal_method && (
              <div className="flex flex-wrap items-center justify-between gap-3 border border-rule px-4 py-3">
                <div className="flex items-start gap-2.5 leading-snug">
                  {allStepsCompleted
                    ? <CheckCircle2 className="mt-0.5 h-5 w-5 flex-none text-leaf" aria-hidden />
                    : <AlertTriangle className="mt-0.5 h-5 w-5 flex-none text-ochre" aria-hidden />}
                  <div>
                    <p className="font-semibold">{mortalityDisposalMethods[selectedMethod]?.label}</p>
                    <p className="text-stone">{mortalityForm.checklist.filter(Boolean).length}/{mortalityForm.checklist.length} steps completed</p>
                  </div>
                </div>
                <button type="button" onClick={() => setIsDisposalModalOpen(true)} className="btn-outline">
                  {allStepsCompleted ? 'Review Steps' : 'Complete Steps'}
                </button>
              </div>
            )}
          </div>
        );
      case 'footbath_disinfection':
        return (
          <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
            <label className="block"><span className="field-label">Location</span><select value={footbathForm.location} onChange={(e) => setFootbathForm({ ...footbathForm, location: e.target.value })} className={selectClass}>{locationOptions.map(loc => <option key={loc} value={loc}>{loc.replace(/_/g, ' ')}</option>)}</select></label>
            <label className="block"><span className="field-label">Status</span><select value={footbathForm.status} onChange={(e) => setFootbathForm({ ...footbathForm, status: e.target.value })} className={selectClass}><option value="yes">Completed</option><option value="no">Not Completed</option></select></label>
            <label className="block"><span className="field-label">Date</span><input type="date" value={footbathForm.date} onChange={(e) => setFootbathForm({ ...footbathForm, date: e.target.value })} className={inputClass} /></label>
            <label className="block"><span className="field-label">Time</span><input type="time" value={footbathForm.time} onChange={(e) => setFootbathForm({ ...footbathForm, time: e.target.value })} className={inputClass} /></label>
          </div>
        );
      case 'shed_disinfection':
        return (
          <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
            <label className="block"><span className="field-label">Location</span><select value={shedDisinfectionForm.location} onChange={(e) => setShedDisinfectionForm({ ...shedDisinfectionForm, location: e.target.value })} className={selectClass}>{locationOptions.map(loc => <option key={loc} value={loc}>{loc.replace(/_/g, ' ')}</option>)}</select></label>
            <label className="block"><span className="field-label">Status</span><select value={shedDisinfectionForm.status} onChange={(e) => setShedDisinfectionForm({ ...shedDisinfectionForm, status: e.target.value })} className={selectClass}><option value="yes">Completed</option><option value="no">Not Completed</option></select></label>
            <label className="block"><span className="field-label">Date</span><input type="date" value={shedDisinfectionForm.date} onChange={(e) => setShedDisinfectionForm({ ...shedDisinfectionForm, date: e.target.value })} className={inputClass} /></label>
            <label className="block"><span className="field-label">Time</span><input type="time" value={shedDisinfectionForm.time} onChange={(e) => setShedDisinfectionForm({ ...shedDisinfectionForm, time: e.target.value })} className={inputClass} /></label>
          </div>
        );
      case 'water_disinfection':
        return (
          <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
            <label className="block"><span className="field-label">Date</span><input type="date" value={waterDisinfectionForm.date} onChange={(e) => setWaterDisinfectionForm({ ...waterDisinfectionForm, date: e.target.value })} className={inputClass} /></label>
            <label className="block"><span className="field-label">Time</span><input type="time" value={waterDisinfectionForm.time} onChange={(e) => setWaterDisinfectionForm({ ...waterDisinfectionForm, time: e.target.value })} className={inputClass} /></label>
            <label className="block sm:col-span-2"><span className="field-label">Chlorine Added</span><select value={waterDisinfectionForm.chlorine_added} onChange={(e) => setWaterDisinfectionForm({ ...waterDisinfectionForm, chlorine_added: e.target.value })} className={selectClass}><option value="yes">Yes</option><option value="no">No</option></select></label>
          </div>
        );
      case 'waste_disposal':
        return (
          <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
            <label className="block"><span className="field-label">Waste Type</span><select value={wasteDisposalForm.waste_type} onChange={(e) => setWasteDisposalForm({ ...wasteDisposalForm, waste_type: e.target.value })} className={selectClass}>{wasteTypeOptions.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}</select></label>
            <label className="block"><span className="field-label">Location</span><select value={wasteDisposalForm.location} onChange={(e) => setWasteDisposalForm({ ...wasteDisposalForm, location: e.target.value })} className={selectClass}>{locationOptions.map(loc => <option key={loc} value={loc}>{loc.replace(/_/g, ' ')}</option>)}</select></label>
            <label className="block"><span className="field-label">Disposal Method</span><select value={wasteDisposalForm.disposal_method} onChange={(e) => setWasteDisposalForm({ ...wasteDisposalForm, disposal_method: e.target.value })} className={selectClass}>{disposalMethodOptions.map(m => <option key={m} value={m}>{m.replace(/_/g, ' ')}</option>)}</select></label>
            <label className="block"><span className="field-label">Date</span><input type="date" value={wasteDisposalForm.date} onChange={(e) => setWasteDisposalForm({ ...wasteDisposalForm, date: e.target.value })} className={inputClass} /></label>
            <label className="block"><span className="field-label">Time</span><input type="time" value={wasteDisposalForm.time} onChange={(e) => setWasteDisposalForm({ ...wasteDisposalForm, time: e.target.value })} className={inputClass} /></label>
          </div>
        );
      case 'disease_report':
        return (
          <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
            <label className="block"><span className="field-label">Location</span><select value={diseaseReportForm.location} onChange={(e) => setDiseaseReportForm({ ...diseaseReportForm, location: e.target.value })} className={selectClass}>{locationOptions.map(loc => <option key={loc} value={loc}>{loc.replace(/_/g, ' ')}</option>)}</select></label>
            <label className="block"><span className="field-label">Disease Name</span><input type="text" value={diseaseReportForm.disease_name} onChange={(e) => setDiseaseReportForm({ ...diseaseReportForm, disease_name: e.target.value })} className={inputClass} placeholder="Enter disease name" /></label>
            <label className="block"><span className="field-label">Date</span><input type="date" value={diseaseReportForm.date} onChange={(e) => setDiseaseReportForm({ ...diseaseReportForm, date: e.target.value })} className={inputClass} /></label>
            <label className="block"><span className="field-label">Time</span><input type="time" value={diseaseReportForm.time} onChange={(e) => setDiseaseReportForm({ ...diseaseReportForm, time: e.target.value })} className={inputClass} /></label>
          </div>
        );
      case 'morbidity':
        return (
          <div className="space-y-3">
            <p className="field-label">Morbidity Cases Reported</p>
            {morbidityForm.morbidity_reported.map((item, index) => (
              <div key={index} className="flex gap-2.5">
                <input type="text" value={item} onChange={(e) => updateMorbidityItem(index, e.target.value)} className={inputClass} aria-label={`Case ${index + 1}`} placeholder="Describe morbidity case..." />
                {morbidityForm.morbidity_reported.length > 1 && (
                  <button type="button" onClick={() => removeMorbidityItem(index)} className="btn-outline">Remove</button>
                )}
              </div>
            ))}
            <button type="button" onClick={addMorbidityItem} className="btn-outline">+ Add Another Case</button>
          </div>
        );
      case 'egg_production':
        return (
          <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
            <OptionRow label="Count Status" options={['low', 'medium', 'high']} value={eggProductionForm.count_status} onChange={(count_status) => setEggProductionForm({ ...eggProductionForm, count_status })} />
            <OptionRow label="Defect Noticed" options={['yes', 'no']} value={eggProductionForm.defect_noticed} onChange={(defect_noticed) => setEggProductionForm({ ...eggProductionForm, defect_noticed })} />
          </div>
        );
      case 'feed_check':
        return (
          <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
            <label className="block"><span className="field-label">Date</span><input type="date" value={feedCheckForm.date} onChange={(e) => setFeedCheckForm({ ...feedCheckForm, date: e.target.value })} className={inputClass} /></label>
            <label className="block"><span className="field-label">Time</span><input type="time" value={feedCheckForm.time} onChange={(e) => setFeedCheckForm({ ...feedCheckForm, time: e.target.value })} className={inputClass} /></label>
            <label className="block sm:col-span-2">
              <span className="field-label">Percentage of Feed Given</span>
              <span className="relative block">
                <input type="number" min="0" max="100" value={feedCheckForm.percentage} onChange={(e) => setFeedCheckForm({ ...feedCheckForm, percentage: parseFloat(e.target.value) || 0 })} className="field pr-12" />
                <span className="absolute right-9 top-1/2 -translate-y-1/2 text-stone">%</span>
              </span>
              <span aria-hidden className="mt-2 block h-1.5 bg-rule">
                <span style={{ width: `${Math.min(100, Math.max(0, feedCheckForm.percentage))}%` }} className="block h-full bg-ink transition-[width] duration-200" />
              </span>
            </label>
          </div>
        );
      case 'general_note':
        return (
          <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
            <label className="block"><span className="field-label">Location</span><select value={generalNoteForm.location} onChange={(e) => setGeneralNoteForm({ ...generalNoteForm, location: e.target.value })} className={selectClass}>{locationOptions.map(loc => <option key={loc} value={loc}>{loc.replace(/_/g, ' ')}</option>)}</select></label>
            <label className="block"><span className="field-label">Date</span><input type="date" value={generalNoteForm.date} onChange={(e) => setGeneralNoteForm({ ...generalNoteForm, date: e.target.value })} className={inputClass} /></label>
            <label className="block"><span className="field-label">Time</span><input type="time" value={generalNoteForm.time} onChange={(e) => setGeneralNoteForm({ ...generalNoteForm, time: e.target.value })} className={inputClass} /></label>
            <label className="block sm:col-span-2"><span className="field-label">Note</span><textarea value={generalNoteForm.note} onChange={(e) => setGeneralNoteForm({ ...generalNoteForm, note: e.target.value })} rows={4} className={"field resize-none leading-normal"} placeholder="Enter your notes here..." /></label>
          </div>
        );
      case 'inventory_log':
        return (
          <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
            <label className="block"><span className="field-label">Type</span><select value={inventoryForm.type} onChange={(e) => setInventoryForm({ ...inventoryForm, type: e.target.value as 'food' | 'tool' })} className={selectClass}><option value="food">Food</option><option value="tool">Tool</option></select></label>
            <label className="block"><span className="field-label">Date of Purchase</span><input type="date" value={inventoryForm.date_of_purchase} onChange={(e) => setInventoryForm({ ...inventoryForm, date_of_purchase: e.target.value })} className={inputClass} /></label>
            <label className="block sm:col-span-2"><span className="field-label">Name of Product</span><input type="text" value={inventoryForm.name_of_product} onChange={(e) => setInventoryForm({ ...inventoryForm, name_of_product: e.target.value })} className={inputClass} placeholder="e.g., Feed, Medicine, etc." /></label>
            <label className="block sm:col-span-2"><span className="field-label">Source of Purchase</span><input type="text" value={inventoryForm.source_of_purchase} onChange={(e) => setInventoryForm({ ...inventoryForm, source_of_purchase: e.target.value })} className={inputClass} placeholder="e.g., XYZ Suppliers" /></label>
            <label className="block sm:col-span-2"><span className="field-label">Quantity of Purchase</span><input type="text" value={inventoryForm.quantity_of_purchase} onChange={(e) => setInventoryForm({ ...inventoryForm, quantity_of_purchase: e.target.value })} className={inputClass} placeholder="e.g., 50 kg, 10 units, etc." /></label>
          </div>
        );
      default:
        return null;
    }
  };

  const hasFilters = selectedFilterTypes.length > 0 || searchQuery.trim() !== '';
  const pageCount = Math.ceil(filteredLogs.length / logsPerPage);
  const disposalMethod = mortalityDisposalMethods[mortalityForm.disposal_method as keyof typeof mortalityDisposalMethods];
  const doneSteps = mortalityForm.checklist.filter(Boolean).length;

  return (
    <div>
      <Toasts />
      <PageHead title="Activity Logs" note="Track farm activities, record biosecurity events, and generate compliance reports" />
      <Tabs tabs={TABS} active={activeTab} onChange={setActiveTab} />

      {/* Create Log */}
      {activeTab === 'make' && (
        <div className="grid gap-x-10 pt-6 lg:grid-cols-[17rem_minmax(0,1fr)]">
          <div className="grid content-start border-rule max-lg:mb-6 max-lg:grid-cols-3 max-lg:border-y lg:border-b">
            {INPUT_TYPES.map(({ id, label, icon: Icon, desc }) => {
              const isSelected = logInputType === id;
              return (
                <button
                  key={id}
                  onClick={() => setLogInputType(id)}
                  aria-pressed={isSelected}
                  className={cn(
                    'flex gap-x-3 gap-y-1 border-rule px-2 py-3 text-left leading-snug transition-colors max-lg:flex-col max-lg:border-l max-lg:first:border-l-0 sm:px-4 lg:border-t lg:py-4',
                    isSelected ? 'bg-brick-wash' : 'hover:text-brick'
                  )}
                >
                  <Icon className="h-5 w-5 flex-none lg:mt-0.5" strokeWidth={1.8} aria-hidden />
                  <span>
                    <span className={cn('block', isSelected ? 'font-semibold' : 'font-medium')}>{label}</span>
                    <span className="text-stone max-sm:sr-only">{desc}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="min-w-0 max-w-3xl">
            {logInputType === 'form' && (
              <>
                <LogTypeSelect value={selectedLogType} onChange={setSelectedLogType} />
                <div className="mb-5 mt-7 border-t-[1.5px] border-ink pt-4">
                  <h3 className="font-display text-[26px] font-medium leading-tight">{logTypeConfig[selectedLogType].label}</h3>
                  <p className="text-stone">Fill in the details below</p>
                </div>
                {renderFormFields()}
                <div className="mt-7 border-t border-rule pt-5">
                  <button onClick={handleSaveLog} className="btn-primary min-h-[48px] px-7">Save Log Entry</button>
                </div>
              </>
            )}

            {logInputType === 'notes' && !uploadedFileUrl && (
              <div className="border border-dashed border-stone px-5 py-8 sm:px-8">
                <h3 className="font-display text-[26px] font-medium leading-tight">Upload Farmer Notes</h3>
                <p className="mb-5 mt-2 max-w-[60ch] leading-relaxed">
                  Upload PDF or image files of handwritten notes. AI will automatically extract and digitize the content.
                </p>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                  <label className="btn-primary cursor-pointer focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-ink">
                    <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={handleFileUpload} className="sr-only" />
                    Select File
                  </label>
                  <button type="button" onClick={handleSampleNote} className="text-link min-h-[44px]">Try the sample note</button>
                </div>
                <p className="mt-4 text-stone">Supports: PDF, JPG, PNG (Max 10MB)</p>
              </div>
            )}

            {logInputType === 'notes' && uploadedFileUrl && (
              <div>
                <div className="flex items-center justify-between gap-4 border-b border-rule pb-3">
                  <p className="min-w-0 break-words"><span className="font-semibold">{uploadedFile?.name}</span> <span className="text-stone">{uploadedFile ? (uploadedFile.size / 1024 / 1024).toFixed(2) + ' MB' : ''}</span></p>
                  <button onClick={removeUploadedFile} aria-label="Remove file" className="icon-btn -mr-3"><X className="h-5 w-5" /></button>
                </div>
                {isProcessing && <Loading className="py-8">Extracting data with AI...</Loading>}
                {extractedLogs.length > 0 && !isProcessing && (
                  <div className="pt-5">
                    {isDemoReading && (
                      <div className="mb-5">
                        <DemoBadge>Demo: these are the entries of the sample note, not of your own photo. They are not saved. Add a Gemini key to read your notes.</DemoBadge>
                      </div>
                    )}
                    <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
                      {uploadedFile?.type.startsWith('image/') && <img src={uploadedFileUrl} alt="Uploaded note" className="max-h-[28rem] border border-rule object-contain" />}
                      <div>
                        <p className="section-title mb-2">Extracted {extractedLogs.length} entries</p>
                        <ul className="border-b border-rule">
                          {extractedLogs.map((log, index) => (
                            <li key={log.id || index} className="border-t border-rule py-2.5 leading-snug">
                              <strong className="font-semibold">{logTypeConfig[log.type as LogFormType]?.label || log.type}:</strong> {log.description}
                            </li>
                          ))}
                        </ul>
                        <button onClick={handleSaveExtractedLogs} className="btn-primary mt-5">Done - View Logs</button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {logInputType === 'voice' && (
              <>
                <LogTypeSelect value={selectedLogType} onChange={setSelectedLogType} />
                <div className="mt-7 border-t-[1.5px] border-ink pt-4">
                  <h3 className="font-display text-[26px] font-medium leading-tight">{logTypeConfig[selectedLogType].label}</h3>
                  <p className="text-stone">Recording for this log type</p>
                </div>

                <div className="mt-5 flex items-center gap-5">
                  <button
                    onClick={() => setIsRecording(!isRecording)}
                    aria-label={isRecording ? 'Stop recording' : 'Start recording'}
                    className={cn('flex h-20 w-20 flex-none items-center justify-center rounded-full border transition-colors', isRecording ? 'border-ink bg-ink text-white' : 'border-brick bg-brick text-white hover:bg-brick-dark')}
                  >
                    <Mic className="h-8 w-8" />
                  </button>
                  <div>
                    <p role="status" className="font-display text-xl font-medium">{isRecording ? 'Recording in progress...' : 'Tap to Start Recording'}</p>
                    <p className="max-w-[60ch] leading-normal">
                      Speak naturally in your preferred language. AI will transcribe and format the log automatically for <strong className="font-semibold">{logTypeConfig[selectedLogType].label}</strong>.
                    </p>
                  </div>
                </div>
                {!isRecording && (
                  <button type="button" onClick={() => setTranscribedText(SAMPLE_SENTENCES[selectedLogType])} className="text-link mt-3 min-h-[44px]">Use a sample sentence</button>
                )}

                {(transcribedText || isRecording) && (
                  <div className="mt-4">
                    <div className="flex items-end justify-between gap-4">
                      <label htmlFor="transcribed" className="field-label">Transcribed Text</label>
                      {transcribedText && (
                        <button
                          onClick={() => {
                            setTranscribedText('');
                            accumulatedTextRef.current = '';
                          }}
                          className="text-link min-h-[36px]"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <textarea
                      id="transcribed"
                      value={transcribedText}
                      onChange={(e) => {
                        setTranscribedText(e.target.value);
                        // Sync ref when user manually edits
                        accumulatedTextRef.current = e.target.value;
                      }}
                      placeholder={isRecording ? 'Listening...' : 'Your transcribed text will appear here. You can edit it before saving.'}
                      rows={5}
                      className="field resize-none leading-normal"
                    />
                    {isRecording && <p className="mt-2 font-medium text-brick">Recording...</p>}
                  </div>
                )}
                {transcribedText.trim() && !isRecording && (
                  <button onClick={handleSaveVoiceLog} className="btn-primary mt-5 min-h-[48px] px-7">Save Voice Log</button>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* View Logs */}
      {activeTab === 'view' && (
        <div className="pt-6">
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 pb-5">
            <div>
              <h2 className="font-display text-2xl font-medium leading-tight">Biosecurity Logbook</h2>
              <p className="text-stone">All activity logs in one place</p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 max-sm:w-full">
              <div className="relative max-sm:w-full">
                <Search className="absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-stone" aria-hidden />
                <input
                  type="text"
                  placeholder="Search logs..."
                  aria-label="Search logs"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1); // Reset to first page when search changes
                  }}
                  className="field px-10 sm:w-64"
                />
                {searchQuery && (
                  <button
                    onClick={() => {
                      setSearchQuery('');
                      setCurrentPage(1);
                    }}
                    aria-label="Clear search"
                    className="absolute right-0 top-0 flex h-11 w-10 items-center justify-center hover:text-brick"
                  >
                    <X className="h-[18px] w-[18px]" />
                  </button>
                )}
              </div>

              <div className="relative">
                <button onClick={() => setIsFilterOpen(!isFilterOpen)} aria-label="Filter logs" aria-expanded={isFilterOpen} className="btn-outline px-3">
                  <Filter className="h-[18px] w-[18px]" />
                  {selectedFilterTypes.length > 0 && <span className="font-semibold">{selectedFilterTypes.length}</span>}
                </button>
                {isFilterOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setIsFilterOpen(false)} />
                    <div className="absolute left-0 top-full z-50 mt-1.5 flex max-h-[min(28rem,52dvh)] w-[19rem] flex-col border border-ink bg-white sm:left-auto sm:right-0 sm:w-80">
                      <div className="flex items-center justify-between border-b border-ink py-1 pl-4 pr-1">
                        <h3 className="font-semibold">Filter by Activity Type</h3>
                        <button onClick={() => setIsFilterOpen(false)} aria-label="Close filter" className="icon-btn"><X className="h-5 w-5" /></button>
                      </div>
                      <div className="flex-1 overflow-y-auto px-4 py-1">
                        {selectedFilterTypes.length > 0 && <button onClick={clearFilters} className="text-link min-h-[44px]">Clear all filters</button>}
                        {getUniqueActivityTypes().length === 0 ? (
                          <p className="py-4 text-stone">No activity types available</p>
                        ) : (
                          getUniqueActivityTypes().map((type) => {
                            const count = activityLogs.filter(log => log.type === type).length;
                            return (
                              <label key={type} className="flex min-h-[44px] cursor-pointer items-center gap-3 border-t border-rule first:border-t-0 hover:text-brick">
                                <input type="checkbox" checked={selectedFilterTypes.includes(type)} onChange={() => toggleFilterType(type)} className="check" />
                                <span className="flex-1">{typeLabel(type)}</span>
                                <span className="text-stone">{count} log{count !== 1 ? 's' : ''}</span>
                              </label>
                            );
                          })
                        )}
                      </div>
                      <div className="border-t border-rule p-3">
                        <button onClick={() => setIsFilterOpen(false)} className="btn-primary w-full">Apply Filters</button>
                      </div>
                    </div>
                  </>
                )}
              </div>

              <button onClick={fetchActivityLogs} disabled={isLoadingLogs} title="Refresh logs" aria-label="Refresh logs" className="btn-outline px-3">
                <RefreshCw className={cn('h-[18px] w-[18px]', isLoadingLogs && 'animate-spin')} />
              </button>
              <button onClick={() => setIsReportExpanded(!isReportExpanded)} aria-expanded={isReportExpanded} className="btn-primary">Generate Report</button>
            </div>
          </div>

          {isReportExpanded && (
            <div className="mb-6 bg-brick-wash px-4 py-5 sm:px-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="section-title">Generate Compliance Report</h3>
                  <p>Select date range and download PDF report</p>
                </div>
                <button onClick={() => setIsReportExpanded(false)} aria-label="Close report options" className="icon-btn -mr-2 -mt-2"><X className="h-5 w-5" /></button>
              </div>
              <div className="mt-4 flex flex-wrap items-end gap-4">
                <label><span className="field-label">Start Date</span><input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="field w-auto" /></label>
                <label><span className="field-label">End Date</span><input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="field w-auto" /></label>
                <button onClick={handleGenerateReport} disabled={isDownloading} className="btn-primary">{isDownloading ? 'Generating...' : 'Download PDF'}</button>
              </div>
            </div>
          )}

          {isLoadingLogs ? (
            <Loading className="border-t border-rule py-8">Loading activity logs...</Loading>
          ) : filteredLogs.length === 0 ? (
            <div className="border-y border-rule py-8">
              <p className="text-lg font-semibold">{hasFilters ? 'No logs match your search or filters' : 'No activity logs found'}</p>
              <p className="text-stone">{hasFilters ? 'Try adjusting your search or filters' : 'Start creating logs to see them here'}</p>
              {hasFilters && (
                <button
                  onClick={() => {
                    clearFilters();
                    setSearchQuery('');
                  }}
                  className="btn-outline mt-4"
                >
                  Clear all filters
                </button>
              )}
            </div>
          ) : (
            <>
              <table className="w-full border-b border-t-[1.5px] border-b-rule border-t-ink text-left">
                <thead className="text-[15px] text-stone max-md:sr-only">
                  <tr>
                    <th className="w-44 py-2.5 font-medium">Date & Time</th>
                    <th className="w-52 py-2.5 font-medium">Type</th>
                    <th className="py-2.5 font-medium">Details</th>
                    <th className="w-48 py-2.5 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLogs.slice((currentPage - 1) * logsPerPage, currentPage * logsPerPage).map((log) => {
                    const date = new Date(log.timestamp);
                    const status = String(log.metadata?.status || '');
                    const isDone = ['completed', 'disinfected'].includes(status.toLowerCase());
                    return (
                      <tr key={log.id} className="border-t border-rule align-top leading-snug max-md:grid max-md:grid-cols-[5.5rem_minmax(0,1fr)] max-md:py-3 max-md:first:border-t-0">
                        <td className="max-md:row-span-3 md:py-2.5">
                          <span className="flex flex-wrap items-baseline gap-x-2">
                            <span className={cn('font-display text-[28px] leading-none', date.getDay() === 0 && 'text-brick')}>{date.getDate()}</span>
                            <span>{date.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}</span>
                          </span>
                          <span className="text-stone">{date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </td>
                        <td className="font-semibold md:py-3 md:pr-4">{typeLabel(log.type)}</td>
                        <td className="min-w-0 break-words md:py-3 md:pr-6">{log.description}</td>
                        <td className="md:py-3">
                          {status && (
                            <span className={cn('flex items-center gap-1.5 capitalize', isDone ? 'font-medium text-leaf' : 'text-stone')}>
                              {isDone && <CheckCircle2 className="h-[18px] w-[18px]" aria-hidden />}
                              {status}
                            </span>
                          )}
                          {log.isPendingVerification && log.type === 'inventory_log' && (
                            <span className="flex items-center gap-1.5 font-semibold text-ochre">
                              <AlertTriangle className="h-[18px] w-[18px] flex-none" aria-hidden />
                              Verification Pending
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-stone">
                  Showing <span className="font-semibold text-ink">{(currentPage - 1) * logsPerPage + 1}-{Math.min(currentPage * logsPerPage, filteredLogs.length)}</span> of <span className="font-semibold text-ink">{filteredLogs.length}</span>
                  {hasFilters && <span> ({activityLogs.length} total)</span>}
                </p>
                <div className="flex gap-2.5">
                  <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} className="btn-outline">Prev</button>
                  <button onClick={() => setCurrentPage(p => Math.min(pageCount, p + 1))} disabled={currentPage === pageCount} className="btn-outline">Next</button>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Compliance */}
      {activeTab === 'compliance' && (
        <div className="pt-6">
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3 pb-5">
            <div>
              <h2 className="font-display text-2xl font-medium leading-tight">Compliance Analysis</h2>
              <p className="text-stone">AI-powered biosecurity compliance insights</p>
            </div>
            {!analysisComplete && (
              <button onClick={handleAnalyzeLogs} disabled={isAnalyzing} className="btn-primary">
                {isAnalyzing ? <><Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Analyzing...</> : 'Run Analysis'}
              </button>
            )}
          </div>

          {analysisError && <Notice>{analysisError}</Notice>}

          {!analysisComplete ? (
            <div className="border-y border-rule py-8">
              <h3 className="font-display text-[26px] font-medium leading-tight">Ready to Analyze</h3>
              <p className="mt-1 max-w-[65ch] leading-relaxed">
                Click the button above to process recent logs and generate AI-powered insights about your farm's biosecurity compliance.
              </p>
            </div>
          ) : (
            <div>
              <div className="grid border-b border-t-[1.5px] border-b-rule border-t-ink md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
                <div className="py-6 md:pr-8">
                  <p className="font-semibold">Overall Compliance Score</p>
                  <p className="mt-1 flex flex-wrap items-baseline gap-x-4">
                    <span className="font-display text-[60px] font-medium leading-none">
                      {typeof complianceData?.overall_score === 'number' ? `${complianceData.overall_score}%` : '–'}
                    </span>
                    <span className="font-display text-2xl">{complianceData?.grade || 'Grade not available'}</span>
                  </p>
                  <div aria-hidden className="mt-4 h-1.5 bg-rule"><div className="h-full bg-ink" style={{ width: `${complianceData?.overall_score || 0}%` }} /></div>
                  <p className="mt-2 text-stone">
                    Updated {complianceData?.calculated_at ? new Date(complianceData.calculated_at).toLocaleString() : '–'}
                  </p>
                </div>
                <div className="border-rule py-6 max-md:border-t md:border-l md:pl-8">
                  <p className="font-semibold">{trendChange === null || trendChange >= 0 ? 'Positive Trend' : 'Negative Trend'}</p>
                  <p className="mt-1 leading-normal">
                    {trendChange === null
                      ? 'There is no earlier month to compare with yet.'
                      : `${trendChange >= 0 ? '+' : ''}${trendChange}% ${trendChange >= 0 ? 'improvement' : 'change'} from last month.`}
                  </p>
                </div>
              </div>
              <Figures
                items={[
                  { label: 'Compliance Rate', value: `${complianceData?.compliance_rate || 0}%`, note: 'Latest run' },
                  { label: 'Total Activities', value: complianceData?.total_activities || 0, note: 'logged events' },
                  { label: 'Feed Management Logs', value: complianceData?.achievements?.feed_management?.count || 0, note: 'recent activity' },
                ]}
              />

              <div className="grid gap-x-12 gap-y-10 pt-8 lg:grid-cols-2">
                <Block title="Areas Requiring Attention">
                  {complianceData?.areas_requiring_attention?.length ? (
                    <ul className="border-b border-rule">
                      {complianceData.areas_requiring_attention.map((item, i) => (
                        <li key={i} className="border-t border-rule py-3 leading-normal">
                          <p className="flex flex-wrap items-baseline gap-x-3">
                            <span className="font-semibold">{typeLabel(item.activity_type)}</span>
                            <span className={cn('font-semibold capitalize', /high|critical/i.test(item.severity) ? 'text-brick' : 'text-ochre')}>{item.severity.toLowerCase()}</span>
                            <span className="text-stone">{item.count} instances</span>
                          </p>
                          <p>{item.description}</p>
                          {item.examples?.length > 0 && (
                            <ul className="mt-1 list-disc space-y-0.5 pl-5 text-stone">
                              {item.examples.slice(0, 3).map((ex, idx) => <li key={idx}>{ex}</li>)}
                            </ul>
                          )}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-stone">No attention items reported.</p>
                  )}
                </Block>

                <Block title="Key Achievements">
                  {complianceData?.key_achievements?.length ? (
                    <ul className="border-b border-rule">
                      {complianceData.key_achievements.map((achievement, i) => (
                        <li key={i} className="flex gap-3 border-t border-rule py-3 leading-normal">
                          <CheckCircle2 className="mt-0.5 h-5 w-5 flex-none text-leaf" aria-hidden />
                          <div>
                            <p className="font-semibold">{typeLabel(achievement.activity_type)}</p>
                            <p>{achievement.description}</p>
                            <p className="text-stone">Streak: {achievement.streak_days} days, Consistency {achievement.consistency_percentage}%</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-stone">No achievements available.</p>
                  )}
                </Block>
              </div>

              <div className="pt-12">
                <Block title="Risk Alerts & Incidents" note="Recent incidents requiring immediate attention">
                  {complianceData?.risk_incidents?.length ? (
                    <ul className="border-b border-rule">
                      {complianceData.risk_incidents.map((alert, i) => (
                        <li key={i} className="grid gap-x-8 border-t border-rule py-3 leading-normal sm:grid-cols-[minmax(0,1fr)_auto]">
                          <div>
                            <h4 className="font-semibold capitalize text-brick">{alert.incident_type.replace(/_/g, ' ')}</h4>
                            <p>{alert.description}</p>
                          </div>
                          <p className="sm:text-right">
                            <span className="font-semibold">{alert.count} incidents</span>
                            {alert.last_incident && <span className="block text-stone">Last incident: {new Date(alert.last_incident).toLocaleString()}</span>}
                          </p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-stone">No incidents detected.</p>
                  )}
                </Block>
              </div>

              <div className="pt-12">
                <Block title="Actionable Improvement Recommendations" note="AI-generated suggestions to enhance biosecurity">
                  {complianceData?.recommendations_error && <div className="mb-4"><Notice>{complianceData.recommendations_error}</Notice></div>}
                  {complianceData?.demo_recommendations && (
                    <div className="mb-4"><DemoBadge>Demo: standard advice for the problems found. Add a Gemini key for written recommendations.</DemoBadge></div>
                  )}
                  {complianceData?.recommendations?.length ? (
                    <ul className="border-b border-rule">
                      {complianceData.recommendations.map((item, idx) => (
                        <li key={`${item.title}-${idx}`} className="grid gap-x-10 gap-y-2 border-t border-rule py-4 leading-normal lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
                          <div>
                            <h4 className="text-lg font-semibold">{item.title}</h4>
                            <p className="text-stone">Priority: <span className="capitalize">{String(item.priority).toLowerCase()}</span></p>
                            <p className="mt-1">{item.description}</p>
                          </div>
                          <div>
                            {item.action_items?.length > 0 && (
                              <ul className="list-disc space-y-1 pl-5 marker:text-stone">
                                {item.action_items.map((action, actionIdx) => <li key={actionIdx}>{action}</li>)}
                              </ul>
                            )}
                            {item.estimated_impact && <p className="mt-2 text-stone">Impact: {item.estimated_impact}</p>}
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-stone">No recommendations available.</p>
                  )}
                </Block>
              </div>

              <button onClick={() => setAnalysisComplete(false)} className="btn-outline mt-8">
                Run New Analysis <ArrowRight className="h-[18px] w-[18px]" aria-hidden />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Disposal steps */}
      {isDisposalModalOpen && disposalMethod && (
        <div className="dialog-backdrop" onClick={() => setIsDisposalModalOpen(false)}>
          <div role="dialog" aria-modal="true" aria-labelledby="disposal-title" className="dialog max-w-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="dialog-head">
              <div>
                <h3 id="disposal-title" className="font-display text-2xl font-medium leading-tight">{disposalMethod.label}</h3>
                <p className="mt-0.5 text-stone">Complete all steps in order before saving</p>
              </div>
              <button onClick={() => setIsDisposalModalOpen(false)} aria-label="Close steps" className="icon-btn -mr-3 -mt-1"><X className="h-5 w-5" /></button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              <div className="space-y-2.5">
                {disposalMethod.steps.map((step, index) => {
                  const isCompleted = mortalityForm.checklist[index] === true;
                  const isDisabled = !isCompleted && index > 0 && mortalityForm.checklist[index - 1] !== true;
                  return (
                    <label key={step} className={cn('flex min-h-[52px] items-start gap-3 border px-4 py-3 leading-snug', isDisabled ? 'cursor-not-allowed border-rule text-stone' : 'cursor-pointer border-stone hover:border-ink', isCompleted && 'border-ink bg-brick-wash')}>
                      <input
                        type="checkbox"
                        checked={isCompleted}
                        disabled={isDisabled}
                        onChange={(e) => {
                          const newChecklist = [...mortalityForm.checklist];
                          newChecklist[index] = e.target.checked;
                          setMortalityForm({ ...mortalityForm, checklist: newChecklist });
                        }}
                        className="check mt-0.5"
                      />
                      <span><span className="font-semibold">Step {index + 1}. </span>{step}</span>
                    </label>
                  );
                })}
              </div>
              {mortalityForm.checklist.length > 0 && (
                <div className="mt-5">
                  <p className="mb-2 flex justify-between gap-4"><span>Progress</span><span className="font-semibold">{doneSteps}/{mortalityForm.checklist.length} completed</span></p>
                  <div aria-hidden className="h-1.5 bg-rule"><div className="h-full bg-ink transition-[width] duration-200" style={{ width: `${(doneSteps / mortalityForm.checklist.length) * 100}%` }} /></div>
                </div>
              )}
            </div>

            <div className="flex flex-none justify-between gap-3 border-t border-rule px-5 py-4">
              <button onClick={() => setIsDisposalModalOpen(false)} className="btn-outline">Cancel</button>
              <button
                onClick={() => {
                  setIsDisposalModalOpen(false);
                  toast.success('All disposal steps completed!');
                }}
                disabled={doneSteps < mortalityForm.checklist.length}
                className="btn-primary"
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
