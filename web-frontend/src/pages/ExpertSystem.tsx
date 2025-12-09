import { useState, useEffect } from 'react';
import {
  Brain,
  Calendar,
  AlertTriangle,
  Shield,
  Activity,
  Thermometer,
  Droplets,
  Loader2,
  CheckCircle2,
  XCircle,
  TrendingUp,
  TrendingDown,
  Skull,
  Eye,
  Mic,
  Egg,
  Video,
  FileText,
  Clock,
  Zap,
  AlertCircle,
  Syringe,
  CalendarCheck,
  MapPin,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { GlowCard } from '../components/ui/glow-card';
import { GradientText } from '../components/ui/sparkles-text';
import { cn } from '../lib/utils';
import api from '../services/api';
import axios from 'axios';
import toast, { Toaster } from 'react-hot-toast';

// Types based on API response
interface SensorData {
  date: string;
  time: string;
  temperature: number;
  humidity: number;
  water_level: number;
}

interface MortalityData {
  date: string;
  count: number;
  disposal_method: string;
  mortality_percent: number;
}

interface MorbidityData {
  date: string;
  observations: string[];
}

interface EggProductionData {
  date: string;
  count_status: string;
  defect_noticed: boolean;
}

interface CCTVActivityData {
  date: string;
  time: string;
  activity_detected: string;
}

interface AudioPatternData {
  date: string;
  time: string;
  audio_pattern: string;
}

interface DiseaseAtRisk {
  disease_name: string;
  confidence_level: string;
  disease_details: string;
}

interface DiseaseRiskAnalysis {
  diseases_at_risk?: DiseaseAtRisk[];
  detailed_reasons?: string[];
  implications_for_farmer?: string;
  immediate_action_plan?: string[];
  additional_measures?: string[];
}

interface ComplianceData {
  animal_type?: string;
  data_period?: {
    start_date?: string;
    end_date?: string;
    days?: number;
  };
  sensor_data?: SensorData[];
  mortality?: MortalityData[];
  disease_report?: any[];
  morbidity?: MorbidityData[];
  egg_production?: EggProductionData[];
  cctv_activity?: CCTVActivityData[];
  microphone_audio?: AudioPatternData[];
}

interface ExpertSystemResponse {
  success?: boolean;
  data?: {
    compliance_data?: ComplianceData;
    disease_risk_analysis?: DiseaseRiskAnalysis | null;
  };
  message?: string;
}

interface VaccineRoadmapItem {
  disease_name: string;
  vaccine_name: string;
  brief: string;
  week1: string[];
  week2: string[];
  week3: string[];
  week4: string[];
}

interface VaccineRoadmapResponse {
  success?: boolean;
  message?: string;
  data?: {
    farmer_id: string;
    state: string;
    district: string;
    farm_type: string;
    month: string;
    total_diseases_forecasted: number;
    unique_diseases: number;
    predicted_diseases: string[];
    vaccine_roadmap: VaccineRoadmapItem[];
  };
}

// Cache key and expiry duration (1 day in milliseconds)
const EXPERT_SYSTEM_CACHE_KEY = 'expertSystemData';
const FORECAST_CACHE_KEY = 'forecastData';
const NEARBY_ALERTS_CACHE_KEY = 'nearbyAlertsData';
const CACHE_EXPIRY_MS = 24 * 60 * 60 * 1000; // 1 day

interface CachedExpertData {
  data: ExpertSystemResponse;
  timestamp: number;
  startDate: string;
  endDate: string;
}

interface CachedForecastData {
  data: VaccineRoadmapResponse;
  timestamp: number;
}

interface CachedNearbyAlertsData {
  data: any[];
  timestamp: number;
}

const ExpertSystem = () => {
  const [startDate, setStartDate] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() - 3);
    return date.toISOString().slice(0, 10);
  });
  const [endDate, setEndDate] = useState(() => {
    return new Date().toISOString().slice(0, 10);
  });
  const [isLoading, setIsLoading] = useState(false);
  const [data, setData] = useState<ExpertSystemResponse | null>(null);
  const [activeSection, setActiveSection] = useState<'forecast' | 'expert'>('forecast');
  const [expertSubTab, setExpertSubTab] = useState<'analysis' | 'data'>('analysis');
  const [vaccineRoadmap, setVaccineRoadmap] = useState<VaccineRoadmapResponse | null>(null);
  const [isLoadingForecast, setIsLoadingForecast] = useState(false);
  const [cacheInfo, setCacheInfo] = useState<{ cached: boolean; timestamp?: Date } | null>(null);
  const [forecastCacheInfo, setForecastCacheInfo] = useState<{ cached: boolean; timestamp?: Date } | null>(null);
  const [currentMapIndex, setCurrentMapIndex] = useState(0);
  const [nearbyAlerts, setNearbyAlerts] = useState<any[]>([]);
  const [isLoadingNearbyAlerts, setIsLoadingNearbyAlerts] = useState(false);

  // Disease risk map images - extracted from public/disease_risk_maps folder
  const diseaseRiskMaps = [
    'african_swine_fever_January_2026.png',
    'anthrax_January_2026.png',
    'babesiosis_January_2026.png',
    'black_quarter_January_2026.png',
    'bluetongue_January_2026.png',
    'classical_swine_fever_January_2026.png',
    'enterotoxemia_January_2026.png',
    'fascioliasis_January_2026.png',
    'foot_and_mouth_disease_January_2026.png',
    'haemorrhagic_septicaemia_January_2026.png',
    'lumpy_skin_diseases_January_2026.png',
    'peste_des_petits_ruminants_January_2026.png',
    'sheep_and_goat_pox_January_2026.png',
    'theileriosis_January_2026.png',
    'trypanosomiasis_January_2026.png',
  ].filter(filename => !filename.startsWith('temp_')); // Filter out temp files

  // Extract disease name from filename
  const getDiseaseName = (filename: string): string => {
    // Remove .png extension and date suffix (e.g., _January_2026)
    const withoutExt = filename.replace(/\.png$/, '');
    const parts = withoutExt.split('_');

    // Remove the last two parts (month and year)
    const diseaseParts = parts.slice(0, -2);

    // Join and convert to title case
    return diseaseParts
      .map(part => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
      .join(' ');
  };

  const handleNextMap = () => {
    setCurrentMapIndex((prev) => (prev + 1) % diseaseRiskMaps.length);
  };

  const handlePreviousMap = () => {
    setCurrentMapIndex((prev) => (prev - 1 + diseaseRiskMaps.length) % diseaseRiskMaps.length);
  };

  // Check if cached data is valid (less than 1 day old)
  const getCachedData = (): CachedExpertData | null => {
    try {
      const cached = localStorage.getItem(EXPERT_SYSTEM_CACHE_KEY);
      if (!cached) return null;

      const parsed: CachedExpertData = JSON.parse(cached);
      const now = Date.now();
      const age = now - parsed.timestamp;

      if (age < CACHE_EXPIRY_MS) {
        return parsed;
      } else {
        // Cache expired, remove it
        localStorage.removeItem(EXPERT_SYSTEM_CACHE_KEY);
        return null;
      }
    } catch (error) {
      console.error('Error reading cache:', error);
      return null;
    }
  };

  // Save data to cache
  const saveToCache = (responseData: ExpertSystemResponse) => {
    try {
      const cacheData: CachedExpertData = {
        data: responseData,
        timestamp: Date.now(),
        startDate,
        endDate,
      };
      localStorage.setItem(EXPERT_SYSTEM_CACHE_KEY, JSON.stringify(cacheData));
      setCacheInfo({ cached: true, timestamp: new Date() });
    } catch (error) {
      console.error('Error saving to cache:', error);
    }
  };

  // Check if cached forecast data is valid (less than 1 day old)
  const getCachedForecastData = (): CachedForecastData | null => {
    try {
      const cached = localStorage.getItem(FORECAST_CACHE_KEY);
      if (!cached) return null;

      const parsed: CachedForecastData = JSON.parse(cached);
      const now = Date.now();
      const age = now - parsed.timestamp;

      if (age < CACHE_EXPIRY_MS) {
        return parsed;
      } else {
        // Cache expired, remove it
        localStorage.removeItem(FORECAST_CACHE_KEY);
        return null;
      }
    } catch (error) {
      console.error('Error reading forecast cache:', error);
      return null;
    }
  };

  // Save forecast data to cache
  const saveForecastToCache = (responseData: VaccineRoadmapResponse) => {
    try {
      const cacheData: CachedForecastData = {
        data: responseData,
        timestamp: Date.now(),
      };
      localStorage.setItem(FORECAST_CACHE_KEY, JSON.stringify(cacheData));
      setForecastCacheInfo({ cached: true, timestamp: new Date() });
    } catch (error) {
      console.error('Error saving forecast to cache:', error);
    }
  };

  // Hardcoded demo data
  const DEMO_DATA: ExpertSystemResponse = {
    "success": true,
    "data": {
      "compliance_data": {
        "animal_type": "poultry",
        "data_period": {
          "start_date": "2025-12-08",
          "end_date": "2025-12-10",
          "days": 3
        },
        "sensor_data": [
          {
            "date": "2025-12-08",
            "time": "08:00",
            "temperature": 39.27190771874064,
            "humidity": 70.48337837359723,
            "water_level": 79.05367983229803
          },
          {
            "date": "2025-12-08",
            "time": "18:00",
            "temperature": 40.55012584727679,
            "humidity": 79.22345690767649,
            "water_level": 73.61554015605729
          },
          {
            "date": "2025-12-09",
            "time": "08:00",
            "temperature": 39.170851048599694,
            "humidity": 74.70234103600933,
            "water_level": 82.66866282815253
          },
          {
            "date": "2025-12-09",
            "time": "18:00",
            "temperature": 40.73691467118352,
            "humidity": 81.60709658294356,
            "water_level": 78.19668786561098
          },
          {
            "date": "2025-12-10",
            "time": "08:00",
            "temperature": 40.393790021107534,
            "humidity": 73.72251282379176,
            "water_level": 79.83713253446497
          },
          {
            "date": "2025-12-10",
            "time": "18:00",
            "temperature": 40.29309453222903,
            "humidity": 72.99513449573622,
            "water_level": 87.678883063484
          }
        ],
        "mortality": [
          {
            "date": "2025-12-08",
            "count": 0,
            "disposal_method": "none",
            "mortality_percent": 0
          },
          {
            "date": "2025-12-08",
            "count": 0,
            "disposal_method": "none",
            "mortality_percent": 0
          },
          {
            "date": "2025-12-09",
            "count": 2,
            "disposal_method": "deep burial",
            "mortality_percent": 2
          },
          {
            "date": "2025-12-10",
            "count": 15,
            "disposal_method": "deep burial",
            "mortality_percent": 15
          }
        ],
        "disease_report": [],
        "morbidity": [
          {
            "date": "2025-12-08",
            "observations": []
          },
          {
            "date": "2025-12-09",
            "observations": [
              "lethargy",
              "mild coughing",
              "reduced feed intake"
            ]
          },
          {
            "date": "2025-12-10",
            "observations": [
              "severe coughing",
              "rattling",
              "nasal discharge",
              "greenish diarrhea",
              "ruffled feathers",
              "severe lethargy"
            ]
          }
        ],
        "egg_production": [
          {
            "date": "2025-12-08",
            "count_status": "high",
            "defect_noticed": false
          },
          {
            "date": "2025-12-09",
            "count_status": "medium",
            "defect_noticed": false
          },
          {
            "date": "2025-12-10",
            "count_status": "low",
            "defect_noticed": true
          }
        ],
        "cctv_activity": [
          {
            "date": "2025-12-08",
            "time": "14:00",
            "activity_detected": "normal"
          },
          {
            "date": "2025-12-09",
            "time": "14:00",
            "activity_detected": "normal"
          },
          {
            "date": "2025-12-10",
            "time": "14:00",
            "activity_detected": "normal"
          }
        ],
        "microphone_audio": [
          {
            "date": "2025-12-08",
            "time": "14:00",
            "audio_pattern": "distress_call"
          },
          {
            "date": "2025-12-09",
            "time": "14:00",
            "audio_pattern": "wheezing"
          },
          {
            "date": "2025-12-10",
            "time": "14:00",
            "audio_pattern": "normal"
          }
        ]
      },
      "disease_risk_analysis": {
        "diseases_at_risk": [
          {
            "disease_name": "Avian Influenza",
            "confidence_level": "high",
            "disease_details": "Highly contagious viral disease causing severe respiratory, digestive, and sometimes nervous signs, leading to rapid, high mortality, and significant production losses in poultry."
          },
          {
            "disease_name": "Newcastle Disease",
            "confidence_level": "high",
            "disease_details": "A highly contagious viral disease affecting the respiratory, nervous, and digestive systems of poultry, characterized by high mortality, severe clinical signs, and substantial production losses."
          },
          {
            "disease_name": "Chronic Respiratory Disease",
            "confidence_level": "medium",
            "disease_details": "A bacterial disease caused by Mycoplasma gallisepticum, leading to chronic respiratory signs such as coughing and rales, reduced feed intake, decreased egg production, and potentially increased mortality, often exacerbated by environmental stressors or co-infections."
          }
        ],
        "detailed_reasons": [
          "Mortality spiked 0% → 15% in 3 days",
          "Severe coughing, rattling, nasal discharge detected",
          "Egg production dropped from high to low",
          "Systemic signs: lethargy, ruffled feathers, reduced feed",
          "Greenish diarrhea indicates digestive involvement"
        ],
        "implications_for_farmer": "This outbreak presents critical risk with 15% mortality and rapid spread potential. Avian Influenza and Newcastle Disease can cause near 100% flock mortality within days if uncontrolled. Immediate isolation and veterinary contact are essential to prevent total loss and comply with reportable disease regulations.",
        "immediate_action_plan": [
          "Step 1: Immediately isolate all affected birds from healthy stock",
          "Step 2: Enforce strict farm access control - no unauthorized entry",
          "Step 3: Halt all movement of birds, eggs, and products off-farm",
          "Step 4: Contact veterinary authority urgently for assessment",
          "Step 5: Store deceased birds in sealed bags for proper disposal",
          "Step 6: Disinfect all equipment and contaminated areas",
          "Step 7: Monitor remaining birds hourly for new symptoms"
        ],
        "additional_measures": [
          "Enhance perimeter biosecurity with footbaths, PPE protocols, and visitor logs to prevent future outbreaks",
          "Implement vaccination program post-diagnosis and source birds only from certified disease-free flocks"
        ]
      }
    },
    "message": "Compliance report generated with disease risk analysis"
  };

  const loadDemoData = () => {
    setIsLoading(true);
    toast.loading('Processing your farm logs...', { id: 'demo-data' });

    setTimeout(() => {
      toast.loading('Analyzing sensor data and patterns...', { id: 'demo-data' });
    }, 1500);

    setTimeout(() => {
      toast.loading('Identifying disease risks...', { id: 'demo-data' });
    }, 3000);

    setTimeout(() => {
      toast.success('Analysis complete!', { id: 'demo-data' });
      setData(DEMO_DATA);
      setActiveSection('expert');
      setExpertSubTab('analysis');
      setIsLoading(false);
    }, 5000);
  };

  const fetchVaccineRoadmap = async (forceRefresh = false) => {
    // If not forcing refresh, check cache first
    if (!forceRefresh) {
      const cached = getCachedForecastData();
      if (cached) {
        setVaccineRoadmap(cached.data);
        setForecastCacheInfo({ cached: true, timestamp: new Date(cached.timestamp) });
        toast.success('Loaded from cache', { id: 'vaccine-roadmap', duration: 2000 });
        return;
      }
    }

    try {
      setIsLoadingForecast(true);
      toast.loading('Fetching vaccine roadmap...', { id: 'vaccine-roadmap' });

      // Get farmer ID from localStorage
      let farmerId = null;

      // Try 'farmer' key (this is what AuthContext uses)
      const farmerStr = localStorage.getItem('farmer');
      if (farmerStr) {
        try {
          const farmer = JSON.parse(farmerStr);
          farmerId = farmer.id || farmer._id || farmer.farmer_id || farmer.farmerId;
        } catch (e) {
          console.error('Error parsing farmer from localStorage:', e);
        }
      }

      // Fallback: Try 'user' key
      if (!farmerId) {
        const userStr = localStorage.getItem('user');
        if (userStr) {
          try {
            const user = JSON.parse(userStr);
            farmerId = user._id || user.id || user.farmer_id || user.farmerId;
          } catch (e) {
            console.error('Error parsing user from localStorage:', e);
          }
        }
      }

      // Try direct keys
      if (!farmerId) {
        farmerId = localStorage.getItem('farmerId') || localStorage.getItem('farmer_id') ||
          localStorage.getItem('userId') || localStorage.getItem('user_id');
      }

      console.log('Farmer ID found:', farmerId);
      console.log('All localStorage keys:', Object.keys(localStorage));

      if (!farmerId) {
        throw new Error('Farmer ID not found in localStorage. Please ensure you are logged in.');
      }

      // Use Python backend URL for vaccine roadmap endpoint
      const pythonBackendUrl = 'http://localhost:8000';
      const response = await axios.post(`${pythonBackendUrl}/vaccine_roadmap_before_forecast`, {
        id: farmerId,
        farmer_id: farmerId,
      });

      console.log('Vaccine Roadmap Response:', response.data);

      setVaccineRoadmap(response.data);

      // Save to cache
      saveForecastToCache(response.data);

      toast.success('Vaccine roadmap loaded!', { id: 'vaccine-roadmap' });
    } catch (error: any) {
      console.error('Error fetching vaccine roadmap:', error);
      toast.error(error.response?.data?.message || error.message || 'Failed to fetch vaccine roadmap', {
        id: 'vaccine-roadmap',
        duration: 5000
      });
      setVaccineRoadmap(null);
    } finally {
      setIsLoadingForecast(false);
    }
  };

  const fetchExpertAnalysis = async (forceRefresh = false) => {
    // If not forcing refresh, check cache first
    if (!forceRefresh) {
      const cached = getCachedData();
      if (cached) {
        setData(cached.data);
        setCacheInfo({ cached: true, timestamp: new Date(cached.timestamp) });
        toast.success('Loaded from cache', { id: 'expert-analysis', duration: 2000 });
        return;
      }
    }

    try {
      setIsLoading(true);
      toast.loading('Analyzing farm data...', { id: 'expert-analysis' });

      // Use custom timeout of 45 seconds for expert-system endpoint
      const response = await api.post('/activity/expert-system', {
        start_date: startDate,
        end_date: endDate,
      }, {
        timeout: 45000, // 45 seconds timeout
      });

      console.log('Expert System Response:', response.data);

      // Normalize response shape (API sometimes returns data directly, sometimes nested)
      const payload = response.data || {};
      const compliance =
        payload?.data?.compliance_data ||
        payload?.data ||
        null;
      const riskAnalysis = payload?.data?.disease_risk_analysis || null;

      if (!compliance) {
        throw new Error('Invalid response structure');
      }

      const responseData: ExpertSystemResponse = {
        success: payload?.success,
        message: payload?.message,
        data: {
          compliance_data: compliance,
          disease_risk_analysis: riskAnalysis,
        },
      };

      setData(responseData);

      // Save to localStorage cache
      saveToCache(responseData);

      toast.success('Analysis complete!', { id: 'expert-analysis' });
    } catch (error: any) {
      console.error('Error fetching expert analysis:', error);

      // Check if it's a timeout error
      if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
        toast.error('Request timed out after 45 seconds. Please try again.', { id: 'expert-analysis', duration: 5000 });
      } else {
        toast.error(error.response?.data?.message || 'Failed to fetch analysis', { id: 'expert-analysis' });
      }
      setData(null);
    } finally {
      setIsLoading(false);
    }
  };

  const getConfidenceColor = (level: string) => {
    switch (level.toLowerCase()) {
      case 'high':
        return 'bg-red-100 text-red-700 border-red-200';
      case 'medium':
        return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'low':
        return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const getCountStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'high':
        return 'text-emerald-600';
      case 'medium':
        return 'text-amber-600';
      case 'low':
        return 'text-red-600';
      default:
        return 'text-slate-600';
    }
  };

  const getMortalityColor = (percent: number) => {
    if (percent === 0) return 'text-emerald-600';
    if (percent <= 2) return 'text-amber-600';
    return 'text-red-600';
  };

  // Check if cached nearby alerts data is valid (less than 1 day old)
  const getCachedNearbyAlerts = (): CachedNearbyAlertsData | null => {
    try {
      const cached = localStorage.getItem(NEARBY_ALERTS_CACHE_KEY);
      if (!cached) return null;

      const parsed: CachedNearbyAlertsData = JSON.parse(cached);
      const now = Date.now();
      const age = now - parsed.timestamp;

      if (age < CACHE_EXPIRY_MS) {
        return parsed;
      } else {
        // Cache expired, remove it
        localStorage.removeItem(NEARBY_ALERTS_CACHE_KEY);
        return null;
      }
    } catch (error) {
      console.error('Error reading nearby alerts cache:', error);
      return null;
    }
  };

  // Save nearby alerts data to cache
  const saveNearbyAlertsToCache = (alertsData: any[]) => {
    try {
      const cacheData: CachedNearbyAlertsData = {
        data: alertsData,
        timestamp: Date.now(),
      };
      localStorage.setItem(NEARBY_ALERTS_CACHE_KEY, JSON.stringify(cacheData));
    } catch (error) {
      console.error('Error saving nearby alerts to cache:', error);
    }
  };

  // Fetch nearby disease alerts
  const fetchNearbyAlerts = async (forceRefresh = false) => {
    // If not forcing refresh, check cache first
    if (!forceRefresh) {
      const cached = getCachedNearbyAlerts();
      if (cached) {
        setNearbyAlerts(cached.data);
        toast.success('Loaded from cache', { id: 'nearby-alerts', duration: 2000 });
        return;
      }
    }

    try {
      setIsLoadingNearbyAlerts(true);
      toast.loading('Fetching nearby disease alerts...', { id: 'nearby-alerts' });

      // Step 1: Get farmer info from localStorage
      let farmerId = null;
      let farmType = 'poultry'; // default
      let pincode = '';

      const farmerStr = localStorage.getItem('farmer');
      if (farmerStr) {
        try {
          const farmer = JSON.parse(farmerStr);
          farmerId = farmer.id || farmer._id || farmer.farmer_id || farmer.farmerId;
          farmType = farmer.species || farmer.species_type || farmer.farm_type || 'poultry';
          pincode = farmer.pincode || '';
        } catch (e) {
          console.error('Error parsing farmer from localStorage:', e);
        }
      }

      // Fallback: Try 'user' key
      if (!farmerId) {
        const userStr = localStorage.getItem('user');
        if (userStr) {
          try {
            const user = JSON.parse(userStr);
            farmerId = user._id || user.id || user.farmer_id || user.farmerId;
            farmType = user.species || user.species_type || user.farm_type || 'poultry';
            pincode = user.pincode || '';
          } catch (e) {
            console.error('Error parsing user from localStorage:', e);
          }
        }
      }

      if (!farmerId) {
        throw new Error('Farmer ID not found. Please ensure you are logged in.');
      }

      // Step 2: Fetch alerts from node backend using farmer ID
      const nodeBackendUrl = 'http://localhost:3000';
      const token = localStorage.getItem('token');
      const alertsResponse = await api.get(`${nodeBackendUrl}/sosdiseasealerts/get-all`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const dbRecords = alertsResponse.data?.data || alertsResponse.data || [];
      console.log(dbRecords);
      if (!Array.isArray(dbRecords)) {
        throw new Error('Invalid response format from alerts API');
      }
      console.log({
        user_id: farmerId,
        farm_type: farmType,
        pincode: pincode,
      });

      // Step 3: Call Python backend with formatted data
      const pythonBackendUrl = 'http://localhost:8000';
      const nearbyAlertsResponse = await axios.post(`${pythonBackendUrl}/nearby_alerts`, {
        current_farmer: {
          user_id: farmerId,
          farm_type: farmType,
          pincode: pincode,
        },
        db_records: dbRecords,
      });

      // Extract alerts from the response structure: response.data.data.alerts
      const responseData = nearbyAlertsResponse.data?.data || {};
      const alertsData = responseData.alerts || [];
      const totalAlerts = responseData.total_alerts || alertsData.length;

      console.log('Nearby alerts response:', nearbyAlertsResponse.data);
      console.log('Alerts data:', alertsData);
      const finalAlerts = Array.isArray(alertsData) ? alertsData : [];
      setNearbyAlerts(finalAlerts);

      // Save to cache
      saveNearbyAlertsToCache(finalAlerts);

      toast.success(`Found ${totalAlerts} nearby alerts`, { id: 'nearby-alerts' });
    } catch (error: any) {
      console.error('Error fetching nearby alerts:', error);
      toast.error(
        error.response?.data?.message || error.message || 'Failed to fetch nearby alerts',
        { id: 'nearby-alerts', duration: 5000 }
      );
      setNearbyAlerts([]);
    } finally {
      setIsLoadingNearbyAlerts(false);
    }
  };

  // Fetch vaccine roadmap and expert system data on component mount
  useEffect(() => {
    // Load forecasted diseases
    fetchVaccineRoadmap();

    // Load expert system data (will use cache if valid)
    fetchExpertAnalysis(false);

    // Load nearby alerts from cache (will use cache if valid)
    fetchNearbyAlerts(false);
  }, []);

  // Derived, safe-access helpers
  const compliance = data?.data?.compliance_data;
  const riskAnalysis = data?.data?.disease_risk_analysis;
  const sensorData = compliance?.sensor_data || [];
  const mortalityData = compliance?.mortality || [];
  const morbidityData = compliance?.morbidity || [];
  const eggData = compliance?.egg_production || [];
  const cctvData = compliance?.cctv_activity || [];
  const audioData = compliance?.microphone_audio || [];

  return (
    <div className="min-h-screen pt-5">
      <Toaster position="top-right" />

      <div className="space-y-8 pb-8">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-500 to-violet-600 flex items-center justify-center shadow-lg shadow-purple-500/30">
              <Brain className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-slate-800 tracking-tight">
                <GradientText>Disease Analysis</GradientText>
              </h1>
              <p className="text-slate-500 mt-1">
                AI-powered disease risk analysis, forecasting & vaccination roadmap
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-50 border border-purple-200">
            <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse" />
            <span className="text-sm font-medium text-purple-700">Disease Prediction Engine</span>
          </div>
        </div>

        {/* Main Tab Switcher - Forecasted Disease first, then Expert System */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 p-1 bg-slate-100 rounded-xl w-fit">
            <button
              onClick={() => setActiveSection('forecast')}
              className={cn(
                'px-6 py-2.5 rounded-lg font-medium text-sm transition-all',
                activeSection === 'forecast'
                  ? 'bg-white text-purple-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-800'
              )}
            >
              <div className="flex items-center gap-2">
                <Syringe className="w-4 h-4" />
                Forecasted Diseases
              </div>
            </button>
            <button
              onClick={() => setActiveSection('expert')}
              className={cn(
                'px-6 py-2.5 rounded-lg font-medium text-sm transition-all',
                activeSection === 'expert'
                  ? 'bg-white text-red-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-800'
              )}
            >
              <div className="flex items-center gap-2">
                <Brain className="w-4 h-4" />
                Expert System
              </div>
            </button>
          </div>

          {/* Cache Info & Refresh for Expert System */}
          {activeSection === 'expert' && (
            <div className="flex items-center gap-3">
              {cacheInfo && (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-200">
                  <Clock className="w-3.5 h-3.5 text-slate-500" />
                  <span className="text-xs text-slate-600">
                    {cacheInfo.cached
                      ? `Cached: ${cacheInfo.timestamp?.toLocaleString() || 'Recently'}`
                      : 'Live data'}
                  </span>
                </div>
              )}
              <button
                onClick={() => fetchExpertAnalysis(true)}
                disabled={isLoading}
                className={cn(
                  'flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm border-2 transition-all',
                  isLoading
                    ? 'bg-slate-100 border-slate-300 text-slate-400 cursor-not-allowed'
                    : 'bg-white border-red-300 text-red-700 hover:bg-red-50 hover:border-red-400'
                )}
                title="Refresh analysis"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4" />
                    Refresh Analysis
                  </>
                )}
              </button>
            </div>
          )}

          {/* Refresh for Forecast */}
          {activeSection === 'forecast' && (
            <div className="flex items-center gap-3">
              {forecastCacheInfo && (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-200">
                  <Clock className="w-3.5 h-3.5 text-slate-500" />
                  <span className="text-xs text-slate-600">
                    {forecastCacheInfo.cached
                      ? `Cached: ${forecastCacheInfo.timestamp?.toLocaleString() || 'Recently'}`
                      : 'Live data'}
                  </span>
                </div>
              )}
              <button
                onClick={() => fetchVaccineRoadmap(true)}
                disabled={isLoadingForecast}
                className={cn(
                  'flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm border-2 transition-all',
                  isLoadingForecast
                    ? 'bg-slate-100 border-slate-300 text-slate-400 cursor-not-allowed'
                    : 'bg-white border-purple-300 text-purple-700 hover:bg-purple-50 hover:border-purple-400'
                )}
                title="Refresh forecast"
              >
                {isLoadingForecast ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Loading...
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4" />
                    Refresh Forecast
                  </>
                )}
              </button>
            </div>
          )}
        </div>

        {/* Expert System - Date Range Selector (only show when on expert tab) */}
        {activeSection === 'expert' && (
          <GlowCard glowColor="red">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-500 to-rose-500 flex items-center justify-center shadow-lg shadow-red-500/20">
                  <Calendar className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800">Analysis Period</h3>
                  <p className="text-xs text-slate-500">Choose the date range for disease risk analysis</p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <label className="text-sm text-slate-600 font-medium">From:</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="px-3 py-2 border border-slate-200 rounded-xl text-sm focus:border-red-400 focus:ring-2 focus:ring-red-500/20 outline-none"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-sm text-slate-600 font-medium">To:</label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="px-3 py-2 border border-slate-200 rounded-xl text-sm focus:border-red-400 focus:ring-2 focus:ring-red-500/20 outline-none"
                  />
                </div>

                {/* Main Analyze Button */}
                <button
                  onClick={() => fetchExpertAnalysis(true)}
                  disabled={isLoading}
                  className={cn(
                    'flex items-center gap-2 px-6 py-2.5 rounded-xl font-semibold text-white transition-all',
                    isLoading
                      ? 'bg-slate-400 cursor-not-allowed'
                      : 'bg-gradient-to-r from-red-500 to-rose-600 hover:shadow-lg hover:shadow-red-500/30'
                  )}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <Brain className="w-4 h-4" />
                      Analyze
                    </>
                  )}
                </button>
              </div>
            </div>
          </GlowCard>
        )}

        {/* Loading State for Expert System */}
        {isLoading && activeSection === 'expert' && (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-red-500 to-rose-600 flex items-center justify-center shadow-xl shadow-red-500/30 mb-6">
              <Brain className="w-10 h-10 text-white animate-pulse" />
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">Analyzing Farm Data</h3>
            <p className="text-slate-500 text-center max-w-md">
              Our AI expert system is analyzing sensor data, mortality rates, morbidity observations,
              and audio patterns to identify potential disease risks...
            </p>
          </div>
        )}

        {/* Sub-tabs for Expert System */}
        {activeSection === 'expert' && !isLoading && data && (
          <div className="flex items-center gap-2 p-1 bg-slate-50 rounded-xl w-fit border border-slate-200">
            <button
              onClick={() => setExpertSubTab('analysis')}
              className={cn(
                'px-5 py-2 rounded-lg font-medium text-sm transition-all',
                expertSubTab === 'analysis'
                  ? 'bg-white text-red-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-800'
              )}
            >
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                Analysis
              </div>
            </button>
            <button
              onClick={() => setExpertSubTab('data')}
              className={cn(
                'px-5 py-2 rounded-lg font-medium text-sm transition-all',
                expertSubTab === 'data'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-800'
              )}
            >
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4" />
                Data Used
              </div>
            </button>
          </div>
        )}

        {/* Expert System Section */}
        {activeSection === 'expert' && !isLoading && data && (
          <>
            {/* Data Used Sub-tab */}
            {expertSubTab === 'data' && compliance && (
              <div className="space-y-6">
                {/* Section Header */}
                <div className="bg-gradient-to-r from-slate-50 to-slate-100 border border-slate-200 rounded-2xl p-6 shadow-sm">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-slate-700 to-slate-900 flex items-center justify-center shadow-lg">
                      <Activity className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold text-slate-800">Data Analysis Overview</h2>
                      <p className="text-sm text-slate-600">Comprehensive farm data used for risk assessment</p>
                    </div>
                  </div>
                </div>

                {/* Data Period Summary */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center">
                        <Shield className="w-4 h-4 text-indigo-600" />
                      </div>
                      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Animal Type</span>
                    </div>
                    <p className="text-2xl font-bold text-slate-800 capitalize">
                      {compliance?.animal_type || 'N/A'}
                    </p>
                  </div>
                  <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-8 h-8 rounded-lg bg-sky-100 flex items-center justify-center">
                        <Calendar className="w-4 h-4 text-sky-600" />
                      </div>
                      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Analysis Period</span>
                    </div>
                    <p className="text-2xl font-bold text-slate-800">
                      {compliance?.data_period?.days || 0} Days
                    </p>
                  </div>
                  <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-8 h-8 rounded-lg bg-teal-100 flex items-center justify-center">
                        <Thermometer className="w-4 h-4 text-teal-600" />
                      </div>
                      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Sensor Readings</span>
                    </div>
                    <p className="text-2xl font-bold text-slate-800">
                      {sensorData.length}
                    </p>
                  </div>
                  <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-8 h-8 rounded-lg bg-violet-100 flex items-center justify-center">
                        <Eye className="w-4 h-4 text-violet-600" />
                      </div>
                      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Observations</span>
                    </div>
                    <p className="text-2xl font-bold text-slate-800">
                      {morbidityData.reduce((acc, m) => acc + (m?.observations?.length || 0), 0)}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Sensor Data */}
                  <GlowCard glowColor="blue">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-cyan-600 flex items-center justify-center shadow-lg">
                        <Thermometer className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-800">Environmental Sensors</h3>
                        <p className="text-xs text-slate-500">{sensorData.length} readings collected</p>
                      </div>
                    </div>
                    <div className="space-y-3 max-h-[300px] overflow-y-auto custom-scrollbar">
                      {sensorData.map((sensor, idx) => (
                        <div key={idx} className="p-4 rounded-xl bg-white border border-slate-200 hover:border-teal-300 transition-all shadow-sm">
                          <div className="flex items-center justify-between mb-3">
                            <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg">
                              {sensor?.date || 'N/A'} • {sensor?.time || 'N/A'}
                            </span>
                          </div>
                          <div className="grid grid-cols-3 gap-3">
                            <div className="text-center p-2 rounded-lg bg-gradient-to-br from-orange-50 to-red-50">
                              <div className="flex items-center justify-center gap-1.5 text-orange-600 mb-1">
                                <Thermometer className="w-4 h-4" />
                                <span className="font-bold text-sm">{sensor?.temperature?.toFixed(1) || '0.0'}°C</span>
                              </div>
                              <p className="text-[10px] text-slate-500 font-medium">Temperature</p>
                            </div>
                            <div className="text-center p-2 rounded-lg bg-gradient-to-br from-sky-50 to-blue-50">
                              <div className="flex items-center justify-center gap-1.5 text-sky-600 mb-1">
                                <Droplets className="w-4 h-4" />
                                <span className="font-bold text-sm">{sensor?.humidity?.toFixed(1) || '0.0'}%</span>
                              </div>
                              <p className="text-[10px] text-slate-500 font-medium">Humidity</p>
                            </div>
                            <div className="text-center p-2 rounded-lg bg-gradient-to-br from-cyan-50 to-teal-50">
                              <div className="flex items-center justify-center gap-1.5 text-cyan-600 mb-1">
                                <Droplets className="w-4 h-4" />
                                <span className="font-bold text-sm">{sensor?.water_level?.toFixed(1) || '0.0'}%</span>
                              </div>
                              <p className="text-[10px] text-slate-500 font-medium">Water Level</p>
                            </div>
                          </div>
                        </div>
                      )) || <p className="text-sm text-slate-500 text-center py-4">No sensor data available</p>}
                    </div>
                  </GlowCard>

                  {/* Mortality Data */}
                  <GlowCard glowColor="red">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-500 to-rose-500 flex items-center justify-center shadow-lg shadow-red-500/20">
                        <Skull className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-800">Mortality Records</h3>
                        <p className="text-xs text-slate-500">Death count and disposal</p>
                      </div>
                    </div>
                    <div className="space-y-3 max-h-[300px] overflow-y-auto">
                      {mortalityData.map((mortality, idx) => (
                        <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-medium text-slate-500">{mortality.date}</span>
                            <span className={cn(
                              'px-2 py-1 rounded-full text-xs font-medium',
                              mortality.count === 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                            )}>
                              {mortality.count} deaths
                            </span>
                          </div>
                          <div className="flex items-center justify-between mt-2">
                            <span className="text-sm text-slate-600 capitalize">{mortality.disposal_method || 'N/A'}</span>
                            <span className={cn('text-lg font-bold', getMortalityColor(mortality.mortality_percent))}>
                              {mortality.mortality_percent}%
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </GlowCard>

                  {/* Morbidity Observations */}
                  <GlowCard glowColor="orange">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center shadow-lg shadow-amber-500/20">
                        <AlertTriangle className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-800">Morbidity Observations</h3>
                        <p className="text-xs text-slate-500">Illness symptoms detected</p>
                      </div>
                    </div>
                    <div className="space-y-3 max-h-[300px] overflow-y-auto">
                      {morbidityData.map((morbidity, idx) => (
                        <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-medium text-slate-500">{morbidity.date}</span>
                            <span className={cn(
                              'px-2 py-1 rounded-full text-xs font-medium',
                              morbidity.observations.length === 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                            )}>
                              {morbidity.observations.length} observation{morbidity.observations.length !== 1 ? 's' : ''}
                            </span>
                          </div>
                          {morbidity.observations.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                              {morbidity.observations.map((obs, oidx) => (
                                <span key={oidx} className="px-2.5 py-1 rounded-lg bg-white text-amber-700 text-xs border border-amber-200 font-medium capitalize">
                                  {obs.replace(/_/g, ' ')}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <p className="text-sm text-emerald-600 font-medium">No symptoms observed</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </GlowCard>

                  {/* Egg Production */}
                  <GlowCard glowColor="green">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                        <Egg className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-800">Egg Production</h3>
                        <p className="text-xs text-slate-500">Daily production status</p>
                      </div>
                    </div>
                    <div className="space-y-3 max-h-[300px] overflow-y-auto">
                      {eggData.map((egg, idx) => (
                        <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-medium text-slate-500">{egg.date}</span>
                            <div className="flex items-center gap-2">
                              {egg.defect_noticed ? (
                                <span className="flex items-center gap-1 px-2 py-1 rounded-full bg-red-100 text-red-700 text-xs">
                                  <XCircle className="w-3 h-3" />
                                  Defects
                                </span>
                              ) : (
                                <span className="flex items-center gap-1 px-2 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs">
                                  <CheckCircle2 className="w-3 h-3" />
                                  No Defects
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 mt-2">
                            <span className="text-sm text-slate-600">Production:</span>
                            <span className={cn('font-bold capitalize', getCountStatusColor(egg.count_status))}>
                              {egg.count_status === 'high' && <TrendingUp className="w-4 h-4 inline mr-1" />}
                              {egg.count_status === 'low' && <TrendingDown className="w-4 h-4 inline mr-1" />}
                              {egg.count_status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </GlowCard>

                  {/* CCTV Activity */}
                  <GlowCard glowColor="blue">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/20">
                        <Video className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-800">CCTV Activity</h3>
                        <p className="text-xs text-slate-500">Visual behavior monitoring</p>
                      </div>
                    </div>
                    <div className="space-y-3 max-h-[300px] overflow-y-auto">
                      {cctvData.map((cctv, idx) => (
                        <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                          <div>
                            <span className="text-xs font-medium text-slate-500">{cctv.date} • {cctv.time}</span>
                          </div>
                          <span className={cn(
                            'px-3 py-1 rounded-full text-xs font-medium capitalize',
                            cctv.activity_detected === 'normal' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                          )}>
                            {cctv.activity_detected}
                          </span>
                        </div>
                      ))}
                    </div>
                  </GlowCard>

                  {/* Audio Patterns */}
                  <GlowCard glowColor="purple">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-purple-500/20">
                        <Mic className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-800">Audio Patterns</h3>
                        <p className="text-xs text-slate-500">Sound analysis from microphones</p>
                      </div>
                    </div>
                    <div className="space-y-3 max-h-[300px] overflow-y-auto">
                      {audioData.map((audio, idx) => (
                        <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div>
                              <span className="text-xs font-medium text-slate-500">{audio.date} • {audio.time}</span>
                              <p className="text-sm font-medium text-slate-700 capitalize">
                                {audio.audio_pattern.replace(/_/g, ' ')}
                              </p>
                            </div>
                          </div>
                          <span className={cn(
                            'px-3 py-1 rounded-full text-xs font-medium',
                            audio.audio_pattern === 'normal' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                          )}>
                            {audio.audio_pattern === 'normal' ? 'Normal' : 'Alert'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </GlowCard>
                </div>
              </div>
            )}
          </>
        )}

        {/* Forecast Section - Vaccine Roadmap */}
        {activeSection === 'forecast' && (
          <div className="space-y-6">
            {isLoadingForecast ? (
              <div className="flex flex-col items-center justify-center py-20">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-purple-500 to-violet-600 flex items-center justify-center shadow-xl shadow-purple-500/30 mb-6">
                  <Syringe className="w-10 h-10 text-white animate-pulse" />
                </div>
                <h3 className="text-xl font-bold text-slate-800 mb-2">Loading Vaccine Roadmap</h3>
                <p className="text-slate-500 text-center max-w-md">
                  Fetching forecasted diseases and vaccination schedule...
                </p>
              </div>
            ) : vaccineRoadmap?.data ? (
              <>
                {/* Compact Summary Header with Stats and Predicted Diseases */}
                <div className="bg-gradient-to-br from-purple-50 via-violet-50 to-indigo-50 rounded-2xl border border-purple-200 p-6 shadow-sm">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    {/* Left: Title & Location */}
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-500 to-violet-600 flex items-center justify-center shadow-lg shadow-purple-500/30">
                        <Syringe className="w-7 h-7 text-white" />
                      </div>
                      <div>
                        <h2 className="text-2xl font-bold text-slate-800">
                          Forecast: {vaccineRoadmap.data.month.toUpperCase()}
                        </h2>
                        <div className="flex items-center gap-4 mt-1 text-sm text-slate-600">
                          <div className="flex items-center gap-1.5">
                            <MapPin className="w-4 h-4 text-purple-500" />
                            <span>{vaccineRoadmap.data.district}, {vaccineRoadmap.data.state}</span>
                          </div>
                          <span className="text-slate-300">•</span>
                          <div className="flex items-center gap-1.5">
                            <Shield className="w-4 h-4 text-purple-500" />
                            <span className="capitalize">{vaccineRoadmap.data.farm_type}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Right: Stats */}
                    <div className="flex items-center gap-3">
                      <div className="px-5 py-3 rounded-xl bg-white border border-purple-200 shadow-sm text-center min-w-[100px]">
                        <div className="text-3xl font-black text-purple-600">{vaccineRoadmap.data.unique_diseases}</div>
                        <div className="text-xs text-slate-500 font-medium">Unique</div>
                      </div>
                      <div className="px-5 py-3 rounded-xl bg-white border border-violet-200 shadow-sm text-center min-w-[100px]">
                        <div className="text-3xl font-black text-violet-600">{vaccineRoadmap.data.total_diseases_forecasted}</div>
                        <div className="text-xs text-slate-500 font-medium">Total</div>
                      </div>
                    </div>
                  </div>

                  {/* Predicted Diseases Tags */}
                  <div className="mt-5 pt-5 border-t border-purple-200">
                    <div className="flex items-center gap-2 mb-3">
                      <AlertTriangle className="w-4 h-4 text-orange-500" />
                      <span className="text-sm font-semibold text-slate-700">Predicted Diseases</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {vaccineRoadmap.data.predicted_diseases.map((disease, idx) => (
                        <span
                          key={idx}
                          className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-orange-100 to-amber-100 border border-orange-300 text-orange-700 font-semibold text-sm shadow-sm"
                        >
                          {disease}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Vaccine Roadmap Cards */}
                <div className="space-y-6">
                  {vaccineRoadmap.data.vaccine_roadmap.map((roadmap, idx) => (
                    <div key={idx} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                      {/* Disease Header - Compact */}
                      <div className="bg-gradient-to-r from-slate-50 to-slate-100 px-6 py-4 border-b border-slate-200">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-md">
                              <AlertTriangle className="w-5 h-5 text-white" />
                            </div>
                            <div>
                              <h3 className="text-xl font-bold text-slate-800">{roadmap.disease_name}</h3>
                              <p className="text-sm text-slate-500 mt-0.5">{roadmap.brief}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200">
                            <Syringe className="w-4 h-4 text-emerald-600" />
                            <span className="font-bold text-emerald-700 text-sm">{roadmap.vaccine_name}</span>
                          </div>
                        </div>
                      </div>

                      {/* 4-Week Timeline - More Compact */}
                      <div className="p-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                          {/* Week 1 */}
                          <div className="bg-blue-50 rounded-xl p-4 border border-blue-100">
                            <div className="flex items-center gap-2 mb-3">
                              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-sm">
                                <span className="text-white text-xs font-bold">1</span>
                              </div>
                              <h4 className="font-bold text-slate-800 text-sm">Week 1</h4>
                            </div>
                            <div className="space-y-2">
                              {roadmap.week1.map((task, tidx) => (
                                <div key={tidx} className="flex items-start gap-2">
                                  <CheckCircle2 className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
                                  <p className="text-xs text-slate-700 leading-relaxed">{task}</p>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Week 2 */}
                          <div className="bg-emerald-50 rounded-xl p-4 border border-emerald-100">
                            <div className="flex items-center gap-2 mb-3">
                              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center shadow-sm">
                                <span className="text-white text-xs font-bold">2</span>
                              </div>
                              <h4 className="font-bold text-slate-800 text-sm">Week 2</h4>
                            </div>
                            <div className="space-y-2">
                              {roadmap.week2.map((task, tidx) => (
                                <div key={tidx} className="flex items-start gap-2">
                                  <Syringe className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                                  <p className="text-xs text-slate-700 leading-relaxed">{task}</p>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Week 3 */}
                          <div className="bg-amber-50 rounded-xl p-4 border border-amber-100">
                            <div className="flex items-center gap-2 mb-3">
                              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center shadow-sm">
                                <span className="text-white text-xs font-bold">3</span>
                              </div>
                              <h4 className="font-bold text-slate-800 text-sm">Week 3</h4>
                            </div>
                            <div className="space-y-2">
                              {roadmap.week3.map((task, tidx) => (
                                <div key={tidx} className="flex items-start gap-2">
                                  <Activity className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                                  <p className="text-xs text-slate-700 leading-relaxed">{task}</p>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Week 4 */}
                          <div className="bg-purple-50 rounded-xl p-4 border border-purple-100">
                            <div className="flex items-center gap-2 mb-3">
                              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center shadow-sm">
                                <span className="text-white text-xs font-bold">4</span>
                              </div>
                              <h4 className="font-bold text-slate-800 text-sm">Week 4</h4>
                            </div>
                            <div className="space-y-2">
                              {roadmap.week4.map((task, tidx) => (
                                <div key={tidx} className="flex items-start gap-2">
                                  <CalendarCheck className="w-4 h-4 text-purple-600 flex-shrink-0 mt-0.5" />
                                  <p className="text-xs text-slate-700 leading-relaxed">{task}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Nearby Disease Alerts */}
                <GlowCard glowColor="red">
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-red-500 to-rose-600 flex items-center justify-center shadow-lg shadow-red-500/20">
                        <AlertTriangle className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <h3 className="font-bold text-xl text-slate-800">Nearby Disease Alerts</h3>
                        <p className="text-sm text-slate-500">Disease reports within your vicinity (last 30 days)</p>
                      </div>
                    </div>
                    <button
                      onClick={() => fetchNearbyAlerts(true)}
                      disabled={isLoadingNearbyAlerts}
                      className={cn(
                        'flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm border-2 transition-all',
                        isLoadingNearbyAlerts
                          ? 'bg-slate-100 border-slate-300 text-slate-400 cursor-not-allowed'
                          : 'bg-white border-red-300 text-red-700 hover:bg-red-50 hover:border-red-400'
                      )}
                      title="Refresh alerts"
                    >
                      {isLoadingNearbyAlerts ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Loading...
                        </>
                      ) : (
                        <>
                          <Zap className="w-4 h-4" />
                          Refresh
                        </>
                      )}
                    </button>
                  </div>

                  {isLoadingNearbyAlerts ? (
                    <div className="flex flex-col items-center justify-center py-12">
                      <Loader2 className="w-8 h-8 text-red-500 animate-spin mb-3" />
                      <p className="text-sm text-slate-500">Loading nearby alerts...</p>
                    </div>
                  ) : nearbyAlerts.length > 0 ? (
                    <div className="space-y-4">
                      {nearbyAlerts.map((alert, idx) => {
                        const severityColor = (severity: string) => {
                          switch (severity?.toLowerCase()) {
                            case 'critical':
                              return 'bg-red-100 text-red-700 border-red-200';
                            case 'high':
                              return 'bg-orange-100 text-orange-700 border-orange-200';
                            case 'medium':
                              return 'bg-amber-100 text-amber-700 border-amber-200';
                            case 'low':
                              return 'bg-emerald-100 text-emerald-700 border-emerald-200';
                            default:
                              return 'bg-slate-100 text-slate-700 border-slate-200';
                          }
                        };

                        // Use days_back_from_current if available, otherwise calculate
                        const daysAgo = alert.days_back_from_current !== undefined
                          ? alert.days_back_from_current
                          : (alert.reported_date
                            ? Math.floor((Date.now() - new Date(alert.reported_date).getTime()) / (1000 * 60 * 60 * 24))
                            : null);

                        // Use distance_calculated_haversine if available
                        const distance = alert.distance_calculated_haversine !== undefined
                          ? alert.distance_calculated_haversine
                          : alert.distance_km;

                        return (
                          <div
                            key={alert.user_id + '-' + alert.reported_date + '-' + idx}
                            className="bg-white rounded-xl border-2 border-slate-200 hover:border-red-300 transition-all shadow-sm hover:shadow-md p-5"
                          >
                            <div className="flex items-start justify-between mb-3">
                              <div className="flex-1">
                                <div className="flex items-center gap-3 mb-2">
                                  <h4 className="text-lg font-bold text-slate-800">
                                    {alert.problem_reported || 'Unknown Disease'}
                                  </h4>
                                  <span
                                    className={cn(
                                      'px-3 py-1 rounded-lg text-xs font-bold border-2 uppercase tracking-wide',
                                      severityColor(alert.severity || 'low')
                                    )}
                                  >
                                    {alert.severity || 'Low'}
                                  </span>
                                </div>
                                <div className="flex items-center gap-4 text-sm text-slate-600">
                                  {alert.pincode && (
                                    <div className="flex items-center gap-1.5">
                                      <MapPin className="w-4 h-4" />
                                      <span>Pincode: {alert.pincode}</span>
                                    </div>
                                  )}
                                  {distance !== undefined && (
                                    <>
                                      <span className="text-slate-300">•</span>
                                      <span>{distance.toFixed(2)} km away</span>
                                    </>
                                  )}
                                  {daysAgo !== null && (
                                    <>
                                      <span className="text-slate-300">•</span>
                                      <span>{daysAgo === 0 ? 'Today' : `${daysAgo} day${daysAgo !== 1 ? 's' : ''} ago`}</span>
                                    </>
                                  )}
                                </div>
                                <div className="flex items-center gap-3 mt-2">
                                  {alert.farm_type && (
                                    <span className="text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded">
                                      Farm Type: {alert.farm_type}
                                    </span>
                                  )}
                                  {alert.is_within_7km === 'yes' && (
                                    <span className="text-xs text-emerald-600 bg-emerald-50 px-2 py-1 rounded border border-emerald-200">
                                      Within 7km
                                    </span>
                                  )}
                                  {alert.is_same_farm_type === 'yes' && (
                                    <span className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded border border-blue-200">
                                      Same Farm Type
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-12 bg-slate-50 rounded-xl border-2 border-dashed border-slate-200">
                      <AlertCircle className="w-12 h-12 text-slate-400 mb-3" />
                      <p className="text-sm font-medium text-slate-600 mb-1">No Nearby Alerts</p>
                      <p className="text-xs text-slate-500 text-center max-w-md">
                        No disease alerts found in your vicinity for the last 30 days.
                      </p>
                    </div>
                  )}
                </GlowCard>

                {/* Disease Risk Maps Carousel */}
                <GlowCard glowColor="purple">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-violet-600 flex items-center justify-center shadow-lg shadow-purple-500/20">
                      <MapPin className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h3 className="font-bold text-xl text-slate-800">Disease Risk Maps</h3>
                      <p className="text-sm text-slate-500">Geographic risk visualization for forecasted diseases</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    {/* Disease Name Header - Separate from image */}
                    <div className="bg-white rounded-lg px-4 py-3 border border-slate-200 shadow-sm">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="text-lg font-bold text-slate-800">
                            {getDiseaseName(diseaseRiskMaps[currentMapIndex])}
                          </h4>
                          <p className="text-xs text-slate-500 mt-1">
                            {currentMapIndex + 1} of {diseaseRiskMaps.length} maps
                          </p>
                        </div>
                        {diseaseRiskMaps.length > 1 && (
                          <div className="flex items-center gap-2">
                            <button
                              onClick={handlePreviousMap}
                              disabled={currentMapIndex === 0}
                              className={cn(
                                "w-10 h-10 rounded-lg flex items-center justify-center transition-all",
                                currentMapIndex === 0
                                  ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                              )}
                              aria-label="Previous map"
                            >
                              <ChevronLeft className="w-5 h-5" />
                            </button>
                            <span className="text-xs text-slate-500 px-2">
                              {currentMapIndex + 1} / {diseaseRiskMaps.length}
                            </span>
                            <button
                              onClick={handleNextMap}
                              disabled={currentMapIndex === diseaseRiskMaps.length - 1}
                              className={cn(
                                "w-10 h-10 rounded-lg flex items-center justify-center transition-all",
                                currentMapIndex === diseaseRiskMaps.length - 1
                                  ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                              )}
                              aria-label="Next map"
                            >
                              <ChevronRight className="w-5 h-5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Carousel Container */}
                    <div className="relative bg-white rounded-xl border-2 border-slate-200 overflow-hidden shadow-lg">
                      {/* Image */}
                      <div className="relative w-full aspect-video bg-slate-100 flex items-center justify-center">
                        <img
                          src={`/disease_risk_maps/${diseaseRiskMaps[currentMapIndex]}`}
                          alt={getDiseaseName(diseaseRiskMaps[currentMapIndex])}
                          className="w-full h-full object-contain"
                          onError={(e) => {
                            console.error('Failed to load image:', diseaseRiskMaps[currentMapIndex]);
                            (e.target as HTMLImageElement).style.display = 'none';
                          }}
                        />
                      </div>

                      {/* Dots Indicator */}
                      {diseaseRiskMaps.length > 1 && (
                        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-white/90 backdrop-blur-sm px-3 py-2 rounded-full border border-slate-200 shadow-lg">
                          {diseaseRiskMaps.map((_, idx) => (
                            <button
                              key={idx}
                              onClick={() => setCurrentMapIndex(idx)}
                              className={cn(
                                'w-2 h-2 rounded-full transition-all',
                                idx === currentMapIndex
                                  ? 'bg-purple-600 w-8'
                                  : 'bg-slate-300 hover:bg-slate-400'
                              )}
                              aria-label={`Go to map ${idx + 1}`}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </GlowCard>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center py-20">
                <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center mb-6">
                  <Syringe className="w-12 h-12 text-slate-400" />
                </div>
                <h3 className="text-xl font-bold text-slate-600 mb-2">No Forecast Data Available</h3>
                <p className="text-slate-500 text-center max-w-md mb-6">
                  Unable to load vaccine roadmap. Please ensure you are logged in and try refreshing the page.
                </p>
                <button
                  onClick={() => fetchVaccineRoadmap(true)}
                  className="flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-white bg-gradient-to-r from-purple-500 to-violet-600 hover:shadow-lg hover:shadow-purple-500/30 transition-all"
                >
                  <Syringe className="w-4 h-4" />
                  Retry Loading
                </button>
              </div>
            )}
          </div>
        )}

        {/* Expert System - Analysis Sub-tab */}
        {activeSection === 'expert' && expertSubTab === 'analysis' && (
          <div className="space-y-6">
            {/* Disease Risk Cards - Professional Grid */}
            {riskAnalysis?.diseases_at_risk?.length ? (
              <GlowCard glowColor="red">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-red-500 to-rose-600 flex items-center justify-center shadow-lg shadow-red-500/20">
                    <AlertTriangle className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-xl text-slate-800">Diseases Identified</h3>
                    <p className="text-sm text-slate-500">{riskAnalysis.diseases_at_risk.length} potential disease(s) detected</p>
                  </div>
                </div>
                <div className="space-y-4">
                  {riskAnalysis.diseases_at_risk.map((disease, idx) => (
                    <div key={idx} className="relative p-5 rounded-xl bg-gradient-to-br from-white to-slate-50 border-2 border-slate-200 hover:border-red-300 transition-all shadow-sm hover:shadow-md">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <span className="text-2xl font-black text-slate-300">#{idx + 1}</span>
                            <h4 className="font-bold text-lg text-slate-800">{disease.disease_name}</h4>
                          </div>
                          <p className="text-sm text-slate-600 leading-relaxed pl-11">
                            {disease.disease_details}
                          </p>
                        </div>
                        <span className={cn(
                          'px-4 py-2 rounded-lg text-xs font-bold border-2 uppercase tracking-wide ml-4 whitespace-nowrap',
                          getConfidenceColor(disease.confidence_level)
                        )}>
                          {disease.confidence_level} Risk
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </GlowCard>
            ) : (
              <GlowCard glowColor="orange">
                <div className="flex items-center gap-3 p-2">
                  <AlertTriangle className="w-5 h-5 text-amber-600" />
                  <p className="text-sm text-slate-700">No disease risk detected for this period or analysis not available.</p>
                </div>
              </GlowCard>
            )}

            {/* Compact Two-Column Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Analysis Findings - Compact */}
              <GlowCard glowColor="orange">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center shadow-lg shadow-amber-500/20">
                    <FileText className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800">Analysis Findings</h3>
                    <p className="text-xs text-slate-500">{riskAnalysis?.detailed_reasons?.length || 0} key indicators</p>
                  </div>
                </div>
                <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                  {riskAnalysis?.detailed_reasons?.map((reason, idx) => (
                    <div key={idx} className="flex items-start gap-2 p-3 rounded-lg bg-amber-50/80 border border-amber-200 hover:bg-amber-100 transition-colors">
                      <div className="w-5 h-5 rounded-full bg-amber-500 text-white flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                        {idx + 1}
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">{reason}</p>
                    </div>
                  ))}
                </div>
              </GlowCard>

              {/* Critical Implications - Compact */}
              <GlowCard glowColor="red">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-500 to-rose-500 flex items-center justify-center shadow-lg shadow-red-500/20">
                    <AlertCircle className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800">Critical Implications</h3>
                    <p className="text-xs text-slate-500">Economic & operational impact</p>
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-gradient-to-br from-red-50 to-rose-50 border-2 border-red-200 max-h-[400px] overflow-y-auto custom-scrollbar">
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {riskAnalysis?.implications_for_farmer || 'No implications provided.'}
                  </p>
                </div>
              </GlowCard>
            </div>

            {/* Immediate Action Plan - Vertical Timeline */}
            <GlowCard glowColor="green">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                  <Zap className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-xl text-slate-800">Immediate Action Roadmap</h3>
                  <p className="text-sm text-slate-500">Critical steps to execute now</p>
                </div>
              </div>
              <div className="space-y-4 max-h-[600px] overflow-y-auto custom-scrollbar pr-2">
                {riskAnalysis?.immediate_action_plan?.map((action, idx) => (
                  <div key={idx} className="relative pl-8">
                    {/* Timeline connector */}
                    {idx !== riskAnalysis.immediate_action_plan!.length - 1 && (
                      <div className="absolute left-[11px] top-8 bottom-0 w-0.5 bg-gradient-to-b from-emerald-300 to-transparent"></div>
                    )}

                    {/* Step marker */}
                    <div className="absolute left-0 top-1">
                      <div className="w-6 h-6 rounded-full bg-gradient-to-br from-emerald-500 to-teal-500 border-2 border-white shadow-md flex items-center justify-center">
                        <span className="text-white text-xs font-bold">{idx + 1}</span>
                      </div>
                    </div>

                    {/* Content */}
                    <div className="bg-white border-2 border-slate-200 rounded-xl p-5 hover:border-emerald-300 transition-all shadow-sm hover:shadow-md">
                      <div className="flex items-center gap-2 mb-3">
                        <span className="px-3 py-1 rounded-lg bg-gradient-to-r from-emerald-100 to-teal-100 text-emerald-700 text-xs font-bold uppercase tracking-wide">
                          Step {idx + 1}
                        </span>
                      </div>
                      <p className="text-sm text-slate-700 leading-relaxed">
                        {action}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </GlowCard>

            {/* Additional Preventive Measures */}
            {riskAnalysis?.additional_measures && riskAnalysis.additional_measures.length > 0 && (
              <GlowCard glowColor="purple">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-violet-500 flex items-center justify-center shadow-lg shadow-purple-500/20">
                    <Shield className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-xl text-slate-800">Preventive Measures</h3>
                    <p className="text-sm text-slate-500">Long-term biosecurity protocols</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {riskAnalysis.additional_measures.map((measure, idx) => (
                    <div key={idx} className="bg-white border-2 border-slate-200 rounded-xl p-5 hover:border-purple-300 transition-all shadow-sm hover:shadow-md">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-500 to-violet-500 flex items-center justify-center shadow-md flex-shrink-0">
                          <span className="text-white text-sm font-bold">{idx + 1}</span>
                        </div>
                        <p className="text-sm text-slate-700 leading-relaxed pt-2">
                          {measure}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </GlowCard>
            )}
          </div>
        )}

        {/* Empty State - Only for Expert System tab when no data */}
        {activeSection === 'expert' && !data && !isLoading && (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center mb-6">
              <Brain className="w-12 h-12 text-slate-400" />
            </div>
            <h3 className="text-xl font-bold text-slate-600 mb-2">No Analysis Data</h3>
            <p className="text-slate-500 text-center max-w-md mb-6">
              Select a date range and click "Analyze" to get AI-powered disease risk predictions
              and compliance monitoring insights.
            </p>
            <div className="flex items-center gap-2 text-sm text-slate-400">
              <Shield className="w-4 h-4" />
              <span>Powered by PashuMitra Expert System</span>
            </div>
          </div>
        )}

        {/* Empty State - Only for Forecast tab when no data */}
        {activeSection === 'forecast' && !vaccineRoadmap?.data && !isLoadingForecast && (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center mb-6">
              <Syringe className="w-12 h-12 text-slate-400" />
            </div>
            <h3 className="text-xl font-bold text-slate-600 mb-2">No Forecast Data</h3>
            <p className="text-slate-500 text-center max-w-md mb-6">
              Click "Refresh Forecast" to load predicted diseases and vaccination schedule for your region.
            </p>
            <div className="flex items-center gap-2 text-sm text-slate-400">
              <Shield className="w-4 h-4" />
              <span>Powered by PashuMitra Prediction Engine</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ExpertSystem;
