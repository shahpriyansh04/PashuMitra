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
  next_steps_1_to_7_days?: string[];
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
          "Rapidly escalating mortality rates: From 0% on Dec 8, to 2% on Dec 9, and a sharp increase to 15% on Dec 10, indicating an acute and highly pathogenic disease outbreak. Such a rapid and high mortality pattern is characteristic of Avian Influenza and Newcastle Disease.",
          "Severe and progressive respiratory distress: Initial 'mild coughing' on Dec 9 escalated to 'severe coughing', 'rattling', and 'nasal discharge' on Dec 10. Microphone audio detected 'distress_call' on Dec 8 and 'wheezing' on Dec 9. These pronounced respiratory signs are common to Avian Influenza, Newcastle Disease, and Chronic Respiratory Disease.",
          "Significant drop in egg production and quality: Egg count status declined from 'high' to 'medium' to 'low' over the three days, with 'defect_noticed' on Dec 10. This sudden and marked reduction in egg output and quality is a frequent sign of acute viral diseases like Avian Influenza and Newcastle Disease, and can also occur with Chronic Respiratory Disease.",
          "General systemic signs of severe illness: Observations include 'lethargy' progressing to 'severe lethargy', 'reduced feed intake', and 'ruffled feathers'. These non-specific but critical signs indicate a widespread systemic infection consistent with highly pathogenic viral diseases and severe bacterial respiratory conditions.",
          "Digestive system involvement: The presence of 'greenish diarrhea' on Dec 10 is a common finding in highly pathogenic forms of Avian Influenza and Newcastle Disease, indicating systemic impact beyond the respiratory tract.",
          "Environmental conditions potentially exacerbating respiratory issues: Consistently high humidity (70-81%) recorded in the sensor data can predispose birds to, or worsen the severity of, respiratory diseases like Chronic Respiratory Disease."
        ],
        "implications_for_farmer": "The observed rapid increase in mortality, severe respiratory signs, and sharp decline in egg production are alarming indicators of a potentially devastating outbreak. The diseases identified at high risk, Avian Influenza and Newcastle Disease, are highly contagious, can spread extremely rapidly through flocks, and are capable of causing near 100% mortality in susceptible birds within a short period. Even Chronic Respiratory Disease, while typically chronic, can lead to significant economic losses through morbidity, reduced weight gain, and poor feed conversion, and can exacerbate mortality when complicated by other infections. The economic implications include immediate severe losses due to mortality, loss of current and future egg production, culling of affected or exposed flocks, and potential trade restrictions. There is an urgent need for immediate action to control spread, protect remaining birds, and prevent further financial losses, as well as to comply with potential regulatory requirements for reportable diseases.",
        "immediate_action_plan": [
          "Immediately isolate affected birds: Separate sick birds from healthy ones to minimize further spread.",
          "Restrict access to the farm: Implement strict biosecurity protocols for all personnel and vehicles entering and exiting the premises. No unauthorized visitors.",
          "Do NOT move any birds or bird products: Halt all movement of poultry, eggs, and poultry products from the farm to prevent disease dissemination.",
          "Contact your local veterinary authority/poultry health specialist WITHOUT DELAY: Report the sudden increase in mortality and severe clinical signs for urgent professional assessment and sampling. Mention suspected highly pathogenic diseases.",
          "Collect and safely store deceased birds: Place carcasses in sealed bags and store in a cool, secure location away from other birds and animals, awaiting veterinary instructions for disposal.",
          "Disinfect equipment: Thoroughly clean and disinfect all equipment and tools that have come into contact with affected birds or areas."
        ],
        "next_steps_1_to_7_days": [
          "Day 1–2: Await veterinary visit for initial assessment and sampling. Provide all farm logs and observations. Continue strict biosecurity measures. Monitor remaining birds very closely for new symptoms or deaths.",
          "Day 3–4: Follow all instructions from the veterinary authority. If highly pathogenic diseases are suspected/confirmed, prepare for potential depopulation protocols. Begin deep cleaning and disinfection of affected areas according to veterinary guidance.",
          "Day 5–7: Continue with cleaning, disinfection, and environmental management based on diagnostic results. Implement downtime if recommended. Review current feed and water systems for potential contamination points.",
          "Diagnostic plan: The veterinary authority will collect samples (e.g., tracheal/cloacal swabs, organ tissues from fresh carcasses) for laboratory testing, including PCR for Avian Influenza and Newcastle Disease, and culture/PCR for Mycoplasma gallisepticum. Serology may also be considered.",
          "Biosecurity upgrades: Review and enhance perimeter biosecurity (fencing, signage), visitor entry procedures (logbooks, footbaths, protective clothing), and pest control measures (rodents, wild birds). Implement separate footwear and clothing for different areas of the farm.",
          "Monitoring plan: Establish a daily detailed monitoring log for all remaining flocks, noting feed and water consumption, daily mortality, morbidity observations, and egg production. Use CCTV and microphone audio logs to identify early signs in other barns/sections.",
          "Record-keeping: Maintain meticulous records of all mortalities, treatments, diagnostic samples taken, veterinary visits, and biosecurity measures implemented. This is crucial for disease control and future prevention.",
          "Prevention recommendations: Depending on the confirmed diagnosis, implement vaccination programs if applicable and permitted. Ensure optimal environmental conditions (temperature, humidity, ventilation) to reduce stress. Review sourcing of new birds and ensure they come from certified disease-free flocks."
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

  const fetchVaccineRoadmap = async () => {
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

  const fetchExpertAnalysis = async () => {
    try {
      setIsLoading(true);
      toast.loading('Analyzing farm data...', { id: 'expert-analysis' });

      // Use custom timeout of 30 seconds for expert-system endpoint
      const response = await api.post('/activity/expert-system', {
        start_date: startDate,
        end_date: endDate,
      }, {
        timeout: 45000, // 30 seconds timeout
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

      setData({
        success: payload?.success,
        message: payload?.message,
        data: {
          compliance_data: compliance,
          disease_risk_analysis: riskAnalysis,
        },
      });
      toast.success('Analysis complete!', { id: 'expert-analysis' });
    } catch (error: any) {
      console.error('Error fetching expert analysis:', error);

      // Check if it's a timeout error
      if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
        toast.error('Request timed out after 30 seconds. Please try again.', { id: 'expert-analysis', duration: 5000 });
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

  // Fetch vaccine roadmap on component mount
  useEffect(() => {
    fetchVaccineRoadmap();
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

        {/* Date Range Selector */}
        <GlowCard glowColor="purple">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-violet-500 flex items-center justify-center shadow-lg shadow-purple-500/20">
                <Calendar className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="font-bold text-slate-800">Select Analysis Period</h3>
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
                  className="px-3 py-2 border border-slate-200 rounded-xl text-sm focus:border-purple-400 focus:ring-2 focus:ring-purple-500/20 outline-none"
                />
              </div>
              <div className="flex items-center gap-2">
                <label className="text-sm text-slate-600 font-medium">To:</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="px-3 py-2 border border-slate-200 rounded-xl text-sm focus:border-purple-400 focus:ring-2 focus:ring-purple-500/20 outline-none"
                />
              </div>
              
              {/* Main Analyze Button */}
              <button
                onClick={loadDemoData}
                disabled={isLoading}
                className={cn(
                  'flex items-center gap-2 px-6 py-2.5 rounded-xl font-semibold text-white transition-all',
                  isLoading
                    ? 'bg-slate-400 cursor-not-allowed'
                    : 'bg-gradient-to-r from-purple-500 to-violet-600 hover:shadow-lg hover:shadow-purple-500/30'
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

              {/* Small API Call Button */}
              <button
                onClick={fetchExpertAnalysis}
                disabled={isLoading}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-2 rounded-lg font-medium text-xs border-2 transition-all',
                  isLoading
                    ? 'bg-slate-100 border-slate-300 text-slate-400 cursor-not-allowed'
                    : 'bg-white border-purple-300 text-purple-700 hover:bg-purple-50 hover:border-purple-400'
                )}
                title="Live API analysis"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-3 h-3 animate-spin" />
                    Wait...
                  </>
                ) : (
                  <>
                    <Zap className="w-3 h-3" />
                    Analysis 2
                  </>
                )}
              </button>
            </div>
          </div>
        </GlowCard>

        {/* Loading State */}
        {isLoading && (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-purple-500 to-violet-600 flex items-center justify-center shadow-xl shadow-purple-500/30 mb-6">
              <Brain className="w-10 h-10 text-white animate-pulse" />
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">Analyzing Farm Data</h3>
            <p className="text-slate-500 text-center max-w-md">
              Our AI expert system is analyzing sensor data, mortality rates, morbidity observations,
              and audio patterns to identify potential disease risks...
            </p>
          </div>
        )}

        {/* Results */}
        {data && !isLoading && (
          <>
            {/* Main Tab Switcher - Forecasted Disease first, then Expert System */}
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

            {/* Sub-tabs for Expert System */}
            {activeSection === 'expert' && (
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
            {activeSection === 'expert' && (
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
                    {/* Header Summary */}
                    <GlowCard glowColor="purple">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-4">
                          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-500 to-violet-600 flex items-center justify-center shadow-lg shadow-purple-500/30">
                            <Syringe className="w-7 h-7 text-white" />
                          </div>
                          <div>
                            <h2 className="text-2xl font-bold text-slate-800">Vaccine Roadmap for {vaccineRoadmap.data.month.toUpperCase()}</h2>
                            <div className="flex items-center gap-4 mt-2 text-sm text-slate-600">
                              <div className="flex items-center gap-1.5">
                                <MapPin className="w-4 h-4" />
                                <span>{vaccineRoadmap.data.district}, {vaccineRoadmap.data.state}</span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <Shield className="w-4 h-4" />
                                <span className="capitalize">{vaccineRoadmap.data.farm_type}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="px-4 py-2 rounded-xl bg-purple-50 border border-purple-200 mb-2">
                            <div className="text-2xl font-bold text-purple-700">{vaccineRoadmap.data.unique_diseases}</div>
                            <div className="text-xs text-purple-600">Unique Diseases</div>
                          </div>
                          <div className="px-4 py-2 rounded-xl bg-violet-50 border border-violet-200">
                            <div className="text-2xl font-bold text-violet-700">{vaccineRoadmap.data.total_diseases_forecasted}</div>
                            <div className="text-xs text-violet-600">Total Forecasted</div>
                          </div>
                        </div>
                      </div>
                    </GlowCard>

                    {/* Predicted Diseases */}
                    <GlowCard glowColor="orange">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center shadow-lg">
                          <AlertTriangle className="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <h3 className="font-bold text-slate-800">Predicted Diseases</h3>
                          <p className="text-xs text-slate-500">Forecasted for this period</p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-3">
                        {vaccineRoadmap.data.predicted_diseases.map((disease, idx) => (
                          <div key={idx} className="px-4 py-2.5 rounded-xl bg-gradient-to-br from-orange-50 to-amber-50 border-2 border-orange-200 shadow-sm">
                            <span className="font-bold text-orange-700">{disease}</span>
                          </div>
                        ))}
                      </div>
                    </GlowCard>

                    {/* Vaccine Roadmap Timeline */}
                    <div className="space-y-8">
                      {vaccineRoadmap.data.vaccine_roadmap.map((roadmap, idx) => (
                        <GlowCard key={idx} glowColor="blue">
                          <div className="space-y-6">
                            {/* Disease & Vaccine Header */}
                            <div className="flex items-start justify-between pb-6 border-b-2 border-slate-200">
                              <div>
                                <div className="flex items-center gap-3 mb-3">
                                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg">
                                    <AlertTriangle className="w-6 h-6 text-white" />
                                  </div>
                                  <div>
                                    <h3 className="text-2xl font-bold text-slate-800">{roadmap.disease_name}</h3>
                                    <p className="text-sm text-slate-600 mt-1">{roadmap.brief}</p>
                                  </div>
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="px-4 py-2 rounded-xl bg-gradient-to-br from-emerald-50 to-teal-50 border-2 border-emerald-200">
                                  <div className="flex items-center gap-2 text-emerald-700">
                                    <Syringe className="w-4 h-4" />
                                    <span className="font-bold text-sm">{roadmap.vaccine_name}</span>
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* 4-Week Timeline */}
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                              {/* Week 1 */}
                              <div className="relative">
                                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-400 to-blue-500 rounded-full"></div>
                                <div className="pt-6">
                                  <div className="flex items-center gap-2 mb-4">
                                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-md">
                                      <span className="text-white text-xs font-bold">1</span>
                                    </div>
                                    <h4 className="font-bold text-slate-800">Week 1</h4>
                                  </div>
                                  <div className="space-y-2">
                                    {roadmap.week1.map((task, tidx) => (
                                      <div key={tidx} className="flex items-start gap-2 p-3 rounded-lg bg-blue-50 border border-blue-200">
                                        <CheckCircle2 className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
                                        <p className="text-xs text-slate-700 leading-relaxed">{task}</p>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </div>

                              {/* Week 2 */}
                              <div className="relative">
                                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-400 to-emerald-500 rounded-full"></div>
                                <div className="pt-6">
                                  <div className="flex items-center gap-2 mb-4">
                                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center shadow-md">
                                      <span className="text-white text-xs font-bold">2</span>
                                    </div>
                                    <h4 className="font-bold text-slate-800">Week 2</h4>
                                  </div>
                                  <div className="space-y-2">
                                    {roadmap.week2.map((task, tidx) => (
                                      <div key={tidx} className="flex items-start gap-2 p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                                        <Syringe className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                                        <p className="text-xs text-slate-700 leading-relaxed">{task}</p>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </div>

                              {/* Week 3 */}
                              <div className="relative">
                                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-amber-400 to-amber-500 rounded-full"></div>
                                <div className="pt-6">
                                  <div className="flex items-center gap-2 mb-4">
                                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center shadow-md">
                                      <span className="text-white text-xs font-bold">3</span>
                                    </div>
                                    <h4 className="font-bold text-slate-800">Week 3</h4>
                                  </div>
                                  <div className="space-y-2">
                                    {roadmap.week3.map((task, tidx) => (
                                      <div key={tidx} className="flex items-start gap-2 p-3 rounded-lg bg-amber-50 border border-amber-200">
                                        <Activity className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                                        <p className="text-xs text-slate-700 leading-relaxed">{task}</p>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </div>

                              {/* Week 4 */}
                              <div className="relative">
                                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-purple-400 to-purple-500 rounded-full"></div>
                                <div className="pt-6">
                                  <div className="flex items-center gap-2 mb-4">
                                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center shadow-md">
                                      <span className="text-white text-xs font-bold">4</span>
                                    </div>
                                    <h4 className="font-bold text-slate-800">Week 4</h4>
                                  </div>
                                  <div className="space-y-2">
                                    {roadmap.week4.map((task, tidx) => (
                                      <div key={tidx} className="flex items-start gap-2 p-3 rounded-lg bg-purple-50 border border-purple-200">
                                        <CalendarCheck className="w-4 h-4 text-purple-600 flex-shrink-0 mt-0.5" />
                                        <p className="text-xs text-slate-700 leading-relaxed">{task}</p>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </GlowCard>
                      ))}
                    </div>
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
                      onClick={fetchVaccineRoadmap}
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

                {/* 7-Day Action Plan - Only first 3 items */}
                <GlowCard glowColor="blue">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/20">
                      <Clock className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h3 className="font-bold text-xl text-slate-800">7-Day Action Plan</h3>
                      <p className="text-sm text-slate-500">Immediate 7-day timeline</p>
                    </div>
                  </div>
                  <div className="space-y-4">
                    {riskAnalysis?.next_steps_1_to_7_days?.slice(0, 3).map((step, idx) => {
                      const dayLabels = ['Day 1-2', 'Day 3-4', 'Day 5-7'];
                      
                      return (
                        <div key={idx} className="relative pl-8">
                          {/* Timeline connector */}
                          {idx !== 2 && (
                            <div className="absolute left-[11px] top-8 bottom-0 w-0.5 bg-gradient-to-b from-blue-300 to-transparent"></div>
                          )}
                          
                          {/* Day marker */}
                          <div className="absolute left-0 top-1">
                            <div className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-500 to-indigo-500 border-2 border-white shadow-md flex items-center justify-center">
                              <span className="text-white text-xs font-bold">{idx + 1}</span>
                            </div>
                          </div>

                          {/* Content */}
                          <div className="bg-white border-2 border-slate-200 rounded-xl p-5 hover:border-blue-300 transition-all shadow-sm hover:shadow-md">
                            <div className="flex items-center gap-2 mb-3">
                              <span className="px-3 py-1 rounded-lg bg-gradient-to-r from-blue-100 to-indigo-100 text-blue-700 text-xs font-bold uppercase tracking-wide">
                                {dayLabels[idx]}
                              </span>
                            </div>
                            <p className="text-sm text-slate-700 leading-relaxed">
                              {step}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </GlowCard>

                {/* Additional Measures - Remaining items */}
                {riskAnalysis?.next_steps_1_to_7_days && riskAnalysis.next_steps_1_to_7_days.length > 3 && (
                  <GlowCard glowColor="purple">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-violet-500 flex items-center justify-center shadow-lg shadow-purple-500/20">
                        <FileText className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <h3 className="font-bold text-xl text-slate-800">Additional Measures</h3>
                        <p className="text-sm text-slate-500">Extended protocols and preventive strategies</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {riskAnalysis.next_steps_1_to_7_days.slice(3).map((step, idx) => {
                        // Extract heading and content
                        const hasHeading = step.includes(':');
                        const heading = hasHeading ? step.split(':')[0].trim() : `Measure ${idx + 1}`;
                        const content = hasHeading ? step.split(':').slice(1).join(':').trim() : step;
                        
                        return (
                          <div key={idx} className="bg-white border-2 border-slate-200 rounded-xl p-5 hover:border-purple-300 transition-all shadow-sm hover:shadow-md">
                            <div className="flex items-center gap-2 mb-3">
                              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-violet-500 flex items-center justify-center shadow-md">
                                <span className="text-white text-xs font-bold">{idx + 1}</span>
                              </div>
                              <h4 className="font-bold text-slate-800 capitalize">{heading}</h4>
                            </div>
                            <p className="text-sm text-slate-600 leading-relaxed">
                              {content}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </GlowCard>
                )}
              </div>
            )}
          </>
        )}

        {/* Empty State */}
        {!data && !isLoading && (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center mb-6">
              <Brain className="w-12 h-12 text-slate-400" />
            </div>
            <h3 className="text-xl font-bold text-slate-600 mb-2">No Analysis Data</h3>
            <p className="text-slate-500 text-center max-w-md mb-6">
              Select a date range and click "Run Analysis" to get AI-powered disease risk predictions
              and compliance monitoring insights.
            </p>
            <div className="flex items-center gap-2 text-sm text-slate-400">
              <Shield className="w-4 h-4" />
              <span>Powered by PashuMitra Expert System</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ExpertSystem;
