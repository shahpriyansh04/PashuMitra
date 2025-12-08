import { useState } from 'react';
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
  Clipboard,
  Zap,
  AlertCircle,
} from 'lucide-react';
import { GlowCard } from '../components/ui/glow-card';
import { GradientText } from '../components/ui/sparkles-text';
import { cn } from '../lib/utils';
import api from '../services/api';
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
  const [activeSection, setActiveSection] = useState<'overview' | 'analysis'>('overview');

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

  const getAudioPatternIcon = (pattern: string) => {
    switch (pattern.toLowerCase()) {
      case 'wheezing':
        return '🫁';
      case 'noisy_coughing':
      case 'coughing':
        return '😷';
      case 'normal':
        return '✅';
      default:
        return '🔊';
    }
  };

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
                <GradientText>Expert System Analysis</GradientText>
              </h1>
              <p className="text-slate-500 mt-1">
                AI-powered disease risk analysis and compliance monitoring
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
              <button
                onClick={fetchExpertAnalysis}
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
                    Run Analysis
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
            {/* Tab Switcher */}
            <div className="flex items-center gap-2 p-1 bg-slate-100 rounded-xl w-fit">
              <button
                onClick={() => setActiveSection('overview')}
                className={cn(
                  'px-6 py-2.5 rounded-lg font-medium text-sm transition-all',
                  activeSection === 'overview'
                    ? 'bg-white text-purple-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-800'
                )}
              >
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4" />
                  Compliance Data
                </div>
              </button>
              <button
                onClick={() => setActiveSection('analysis')}
                className={cn(
                  'px-6 py-2.5 rounded-lg font-medium text-sm transition-all',
                  activeSection === 'analysis'
                    ? 'bg-white text-red-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-800'
                )}
              >
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" />
                  Disease Risk Analysis
                </div>
              </button>
            </div>

            {/* Overview Section */}
            {activeSection === 'overview' && compliance && (
              <div className="space-y-6">
                {/* Data Period Summary */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="p-4 rounded-xl bg-gradient-to-br from-purple-50 to-violet-50 border border-purple-100">
                    <div className="flex items-center gap-2 mb-2">
                      <Shield className="w-4 h-4 text-purple-600" />
                      <span className="text-sm text-slate-600">Animal Type</span>
                    </div>
                    <p className="text-xl font-bold text-slate-800 capitalize">
                      {compliance?.animal_type || 'N/A'}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-gradient-to-br from-blue-50 to-cyan-50 border border-blue-100">
                    <div className="flex items-center gap-2 mb-2">
                      <Calendar className="w-4 h-4 text-blue-600" />
                      <span className="text-sm text-slate-600">Analysis Period</span>
                    </div>
                    <p className="text-xl font-bold text-slate-800">
                      {compliance?.data_period?.days || 0} Days
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-100">
                    <div className="flex items-center gap-2 mb-2">
                      <Thermometer className="w-4 h-4 text-emerald-600" />
                      <span className="text-sm text-slate-600">Sensor Readings</span>
                    </div>
                    <p className="text-xl font-bold text-slate-800">
                      {sensorData.length}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-100">
                    <div className="flex items-center gap-2 mb-2">
                      <Eye className="w-4 h-4 text-amber-600" />
                      <span className="text-sm text-slate-600">Observations</span>
                    </div>
                    <p className="text-xl font-bold text-slate-800">
                      {morbidityData.reduce((acc, m) => acc + (m?.observations?.length || 0), 0)}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Sensor Data */}
                  <GlowCard glowColor="blue">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-blue-500/20">
                        <Thermometer className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-800">Sensor Data</h3>
                        <p className="text-xs text-slate-500">Environmental readings</p>
                      </div>
                    </div>
                    <div className="space-y-3 max-h-[300px] overflow-y-auto">
                      {sensorData.map((sensor, idx) => (
                        <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-medium text-slate-500">
                              {sensor?.date || 'N/A'} • {sensor?.time || 'N/A'}
                            </span>
                          </div>
                          <div className="grid grid-cols-3 gap-2">
                            <div className="text-center">
                              <div className="flex items-center justify-center gap-1 text-orange-600">
                                <Thermometer className="w-3 h-3" />
                                <span className="font-bold">{sensor?.temperature?.toFixed(1) || '0.0'}°C</span>
                              </div>
                              <p className="text-[10px] text-slate-500">Temperature</p>
                            </div>
                            <div className="text-center">
                              <div className="flex items-center justify-center gap-1 text-blue-600">
                                <Droplets className="w-3 h-3" />
                                <span className="font-bold">{sensor?.humidity?.toFixed(1) || '0.0'}%</span>
                              </div>
                              <p className="text-[10px] text-slate-500">Humidity</p>
                            </div>
                            <div className="text-center">
                              <div className="flex items-center justify-center gap-1 text-cyan-600">
                                <Droplets className="w-3 h-3" />
                                <span className="font-bold">{sensor?.water_level?.toFixed(1) || '0.0'}%</span>
                              </div>
                              <p className="text-[10px] text-slate-500">Water Level</p>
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
                              {morbidity.observations.length} observations
                            </span>
                          </div>
                          {morbidity.observations.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {morbidity.observations.map((obs, oidx) => (
                                <span key={oidx} className="px-2 py-1 rounded-lg bg-amber-50 text-amber-700 text-xs border border-amber-200">
                                  {obs}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <p className="text-sm text-emerald-600">No symptoms observed</p>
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
                            <span className="text-2xl">{getAudioPatternIcon(audio.audio_pattern)}</span>
                            <div>
                              <span className="text-xs font-medium text-slate-500">{audio.date} • {audio.time}</span>
                              <p className="text-sm font-medium text-slate-700 capitalize">
                                {audio.audio_pattern.replace('_', ' ')}
                              </p>
                            </div>
                          </div>
                          <span className={cn(
                            'px-3 py-1 rounded-full text-xs font-medium',
                            audio.audio_pattern === 'normal' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                          )}>
                            {audio.audio_pattern === 'normal' ? 'Normal' : 'Abnormal'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </GlowCard>
                </div>
              </div>
            )}

            {/* Analysis Section */}
            {activeSection === 'analysis' && (
              <div className="space-y-6">
                {/* Disease Risk Cards */}
                {riskAnalysis?.diseases_at_risk?.length ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {riskAnalysis.diseases_at_risk.map((disease, idx) => (
                      <GlowCard key={idx} glowColor="red">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-red-500 to-rose-600 flex items-center justify-center shadow-lg shadow-red-500/20">
                              <AlertTriangle className="w-6 h-6 text-white" />
                            </div>
                            <div>
                              <h3 className="font-bold text-xl text-slate-800">{disease.disease_name}</h3>
                              <span className={cn(
                                'inline-block px-3 py-1 rounded-full text-xs font-semibold border mt-1',
                                getConfidenceColor(disease.confidence_level)
                              )}>
                                {disease.confidence_level.toUpperCase()} RISK
                              </span>
                            </div>
                          </div>
                        </div>
                        <p className="text-sm text-slate-600 leading-relaxed">
                          {disease.disease_details}
                        </p>
                      </GlowCard>
                    ))}
                  </div>
                ) : (
                  <GlowCard glowColor="orange">
                    <div className="flex items-center gap-3">
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                      <p className="text-sm text-slate-700">No disease risk detected for this period or analysis not available.</p>
                    </div>
                  </GlowCard>
                )}

                {/* Detailed Reasons */}
                <GlowCard glowColor="orange">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center shadow-lg shadow-amber-500/20">
                      <FileText className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800">Analysis Findings</h3>
                      <p className="text-xs text-slate-500">Key indicators identified</p>
                    </div>
                  </div>
                  <div className="space-y-3">
                    {riskAnalysis?.detailed_reasons?.map((reason, idx) => (
                      <div key={idx} className="flex items-start gap-3 p-3 rounded-xl bg-amber-50 border border-amber-100">
                        <div className="w-6 h-6 rounded-full bg-amber-500 text-white flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                          {idx + 1}
                        </div>
                        <p className="text-sm text-slate-700 leading-relaxed">{reason}</p>
                      </div>
                    ))}
                  </div>
                </GlowCard>

                {/* Implications for Farmer */}
                <GlowCard glowColor="red">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-500 to-rose-500 flex items-center justify-center shadow-lg shadow-red-500/20">
                      <AlertCircle className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800">Critical Implications</h3>
                      <p className="text-xs text-slate-500">What this means for your farm</p>
                    </div>
                  </div>
                  <div className="p-4 rounded-xl bg-gradient-to-br from-red-50 to-rose-50 border border-red-200">
                    <p className="text-sm text-slate-700 leading-relaxed">
                      {riskAnalysis?.implications_for_farmer || 'No implications provided.'}
                    </p>
                  </div>
                </GlowCard>

                {/* Immediate Action Plan */}
                <GlowCard glowColor="green">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                      <Zap className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800">Immediate Action Plan</h3>
                      <p className="text-xs text-slate-500">Steps to take right now</p>
                    </div>
                  </div>
                  <div className="space-y-3">
                    {riskAnalysis?.immediate_action_plan?.map((action, idx) => (
                      <div key={idx} className="flex items-start gap-3 p-3 rounded-xl bg-emerald-50 border border-emerald-100 group hover:bg-emerald-100 transition-colors">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-500 text-white flex items-center justify-center text-sm font-bold flex-shrink-0">
                          {idx + 1}
                        </div>
                        <p className="text-sm text-slate-700 leading-relaxed pt-1">{action}</p>
                      </div>
                    ))}
                  </div>
                </GlowCard>

                {/* Next Steps 1-7 Days */}
                <GlowCard glowColor="blue">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/20">
                      <Clock className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800">7-Day Action Plan</h3>
                      <p className="text-xs text-slate-500">Follow-up steps for the next week</p>
                    </div>
                  </div>
                  <div className="space-y-3">
                    {riskAnalysis?.next_steps_1_to_7_days?.map((step, idx) => (
                      <div key={idx} className="flex items-start gap-3 p-3 rounded-xl bg-blue-50 border border-blue-100 group hover:bg-blue-100 transition-colors">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-500 text-white flex items-center justify-center flex-shrink-0">
                          <Clipboard className="w-4 h-4" />
                        </div>
                        <p className="text-sm text-slate-700 leading-relaxed pt-1">{step}</p>
                      </div>
                    ))}
                  </div>
                </GlowCard>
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
