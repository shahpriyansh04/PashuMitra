import { ReactNode, useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { cn } from '../lib/utils';
import api, { aiApi, currentFarmerId, errorMessage } from '../services/api';
import { FarmAlert, getNearbyAlerts } from '../services/farmApi';
import { DemoBadge } from '../components/shared/DemoBadge';
import { Notice } from '../components/shared/Notice';
import { Figures } from '../components/shared/Figures';
import { Loading } from '../components/shared/Loading';
import { PageHead } from '../components/shared/PageHead';
import { SeverityLabel } from '../components/shared/SeverityLabel';
import { Tabs } from '../components/shared/Tabs';
import { Toasts } from '../components/shared/Toasts';
import { Tally } from '../components/calendar/Tally';
import toast from 'react-hot-toast';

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
  score: number;
  signs: string[];
}

interface DiseaseRiskAnalysis {
  diseases_at_risk?: DiseaseAtRisk[];
  detailed_reasons?: string[];
  implications_for_farmer?: string;
  immediate_action_plan?: string[];
  additional_measures?: string[];
  confirmed_diseases?: Array<{ name: string; date: string; location: string }> | null;
  warnings?: string[];
  standard_guidance?: boolean;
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
    districts_at_risk: string[];
    source: string;
    saved_copy: boolean;
    demo: boolean;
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

const SECTIONS = [
  { id: 'forecast', label: 'Forecasted Diseases' },
  { id: 'expert', label: 'Expert System' },
] as const;

const EXPERT_VIEWS = [
  { id: 'analysis', label: 'Analysis' },
  { id: 'data', label: 'Data Used' },
] as const;

const asSeverity = (value?: string) => {
  const text = (value || 'low').toLowerCase();
  return (text.charAt(0).toUpperCase() + text.slice(1)) as FarmAlert['severity'];
};

const RISK_COLOR: Record<string, string> = { high: 'text-brick', medium: 'text-ochre', low: 'text-stone' };

/** One kind of record that went into the analysis */
const DataTable = ({ title, note, columns, rows }: { title: string; note: string; columns: string[]; rows: ReactNode[][] }) => (
  <section className="min-w-0">
    <h3 className="section-title">{title}</h3>
    <p className="mb-3 text-stone">{note}</p>
    {rows.length === 0 ? (
      <p className="border-y border-rule py-3 text-stone">No records in this period</p>
    ) : (
      <div className="max-h-[340px] overflow-auto">
        <table className="table-ruled">
          <thead><tr>{columns.map((column) => <th key={column}>{column}</th>)}</tr></thead>
          <tbody>
            {rows.map((row, index) => <tr key={index}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}</tr>)}
          </tbody>
        </table>
      </div>
    )}
  </section>
);

const Good = ({ children }: { children: ReactNode }) => <span className="text-leaf">{children}</span>;
const Bad = ({ children }: { children: ReactNode }) => <span className="font-semibold text-brick">{children}</span>;

const ExpertSystem = () => {
  const [startDate, setStartDate] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() - 2); // the engine compares three days
    return date.toLocaleDateString('en-CA');
  });
  const [endDate, setEndDate] = useState(() => {
    return new Date().toLocaleDateString('en-CA');
  });
  const [isLoading, setIsLoading] = useState(false);
  const [data, setData] = useState<ExpertSystemResponse | null>(null);
  const [activeSection, setActiveSection] = useState<'forecast' | 'expert'>('forecast');
  const [expertSubTab, setExpertSubTab] = useState<'analysis' | 'data'>('analysis');
  const [vaccineRoadmap, setVaccineRoadmap] = useState<VaccineRoadmapResponse | null>(null);
  const [isLoadingForecast, setIsLoadingForecast] = useState(false);
  const [cacheInfo, setCacheInfo] = useState<{ cached: boolean; timestamp?: Date } | null>(null);
  const [forecastCacheInfo, setForecastCacheInfo] = useState<{ cached: boolean; timestamp?: Date } | null>(null);
  const [forecastError, setForecastError] = useState('');
  const [analysisError, setAnalysisError] = useState('');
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

  const fetchVaccineRoadmap = async (forceRefresh = false) => {
    // If not forcing refresh, check cache first
    if (!forceRefresh) {
      const cached = getCachedForecastData();
      if (cached) {
        setVaccineRoadmap(cached.data);
        setForecastCacheInfo({ cached: true, timestamp: new Date(cached.timestamp) });
        return;
      }
    }

    try {
      setIsLoadingForecast(true);
      setForecastError('');
      toast.loading('Fetching vaccine roadmap...', { id: 'vaccine-roadmap' });

      const response = await aiApi.post('/vaccine_roadmap_before_forecast', { farmer_id: currentFarmerId() });
      setVaccineRoadmap(response.data);

      // Save to cache
      saveForecastToCache(response.data);

      toast.success('Vaccine roadmap loaded!', { id: 'vaccine-roadmap' });
    } catch (error: any) {
      console.error('Error fetching vaccine roadmap:', error);
      setForecastError(errorMessage(error, 'The forecast could not be loaded.'));
      toast.error(errorMessage(error, 'The forecast could not be loaded.'), {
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
        return;
      }
    }

    try {
      setIsLoading(true);
      setAnalysisError('');
      toast.loading('Analyzing farm data...', { id: 'expert-analysis' });

      const response = await api.post('/activity/expert-system', {
        start_date: startDate,
        end_date: endDate,
      });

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

      setAnalysisError(errorMessage(error, 'The analysis failed.'));
      toast.error(errorMessage(error, 'The analysis failed.'), { id: 'expert-analysis', duration: 5000 });
      setData(null);
    } finally {
      setIsLoading(false);
    }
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
        return;
      }
    }

    try {
      setIsLoadingNearbyAlerts(true);
      toast.loading('Fetching nearby disease alerts...', { id: 'nearby-alerts' });

      const finalAlerts = await getNearbyAlerts();
      setNearbyAlerts(finalAlerts);

      // Save to cache
      saveNearbyAlertsToCache(finalAlerts);

      toast.success(`Found ${finalAlerts.length} nearby alerts`, { id: 'nearby-alerts' });
    } catch (error: any) {
      console.error('Error fetching nearby alerts:', error);
      toast.error(errorMessage(error, 'Nearby alerts could not be loaded.'), { id: 'nearby-alerts', duration: 5000 });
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

  const isForecast = activeSection === 'forecast';
  const shownCache = isForecast ? forecastCacheInfo : cacheInfo;
  const isRefreshing = isForecast ? isLoadingForecast : isLoading;
  const forecast = vaccineRoadmap?.data;

  return (
    <div>
      <Toasts />
      <PageHead title="Disease Analysis" note="AI-powered disease risk analysis, forecasting & vaccination roadmap">
        <p className="text-stone">Disease Prediction Engine</p>
      </PageHead>

      <div className="flex flex-wrap items-center justify-between gap-x-8 border-b border-rule">
        <Tabs tabs={SECTIONS} active={activeSection} onChange={setActiveSection} className="mb-[-1px] border-b-0" />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2">
          {shownCache && (
            <span className="text-stone">
              {shownCache.cached ? `Cached: ${shownCache.timestamp?.toLocaleString() || 'Recently'}` : 'Live data'}
            </span>
          )}
          <button
            onClick={() => (isForecast ? fetchVaccineRoadmap(true) : fetchExpertAnalysis(true))}
            disabled={isRefreshing}
            title={isForecast ? 'Refresh forecast' : 'Refresh analysis'}
            className="btn-outline"
          >
            {isRefreshing && <Loader2 className="h-[18px] w-[18px] animate-spin" aria-hidden />}
            {isForecast ? (isRefreshing ? 'Loading...' : 'Refresh Forecast') : isRefreshing ? 'Analyzing...' : 'Refresh Analysis'}
          </button>
        </div>
      </div>

      {/* Forecast */}
      {isForecast && isLoadingForecast && (
        <Loading className="py-10">Loading Vaccine Roadmap. Fetching forecasted diseases and vaccination schedule...</Loading>
      )}

      {isForecast && !isLoadingForecast && !forecast && (
        <div className="py-10">
          <h3 className="font-display text-2xl font-medium">No Forecast Data Available</h3>
          <p className="mb-5 mt-1 max-w-[65ch] leading-normal">
            {forecastError || 'Unable to load vaccine roadmap. Please ensure you are logged in and try refreshing the page.'}
          </p>
          <button onClick={() => fetchVaccineRoadmap(true)} className="btn-primary">Retry Loading</button>
        </div>
      )}

      {isForecast && !isLoadingForecast && forecast && (
        <>
          <section className="grid gap-x-10 gap-y-5 py-7 lg:grid-cols-[minmax(0,1fr)_auto]">
            <div>
              <h2 className="font-display text-[38px] font-medium leading-tight tracking-[-0.01em]">Forecast: {forecast.month.toUpperCase()}</h2>
              <p className="text-lg">{forecast.district}, {forecast.state}, <span className="capitalize">{forecast.farm_type}</span></p>
              <p className="mt-2 text-stone">
                Source: {forecast.source}. Districts at risk: {forecast.districts_at_risk.join(', ') || 'none'}.
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {forecast.saved_copy && <DemoBadge>Saved forecast: the live source could not be reached</DemoBadge>}
                {forecast.demo && <DemoBadge>Standard plan: add an OpenAI key for a tailored one</DemoBadge>}
              </div>
            </div>
            <div className="lg:text-right">
              <h3 className="font-semibold">Predicted Diseases</h3>
              <ul className="font-display text-[22px] font-medium leading-snug text-brick">
                {forecast.predicted_diseases.map((disease) => <li key={disease}>{disease}</li>)}
              </ul>
              <p className="mt-1 text-stone">{forecast.unique_diseases} Unique, {forecast.total_diseases_forecasted} Total</p>
            </div>
          </section>

          {forecast.vaccine_roadmap.length === 0 && (
            <p className="border-t border-rule py-5">No disease is forecast for your animals this month. Keep up the usual vaccinations.</p>
          )}

          {forecast.vaccine_roadmap.map((roadmap) => (
            <section key={roadmap.disease_name + roadmap.vaccine_name} className="mb-9">
              <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2 pb-3">
                <div>
                  <h3 className="font-display text-2xl font-medium leading-tight">{roadmap.disease_name}</h3>
                  <p className="max-w-[80ch] leading-normal">{roadmap.brief}</p>
                </div>
                <p><span className="text-stone">Vaccine </span><span className="font-semibold">{roadmap.vaccine_name}</span></p>
              </div>
              <div className="grid border-b border-t-[1.5px] border-b-rule border-t-ink sm:grid-cols-2 lg:grid-cols-4">
                {[roadmap.week1, roadmap.week2, roadmap.week3, roadmap.week4].map((weekTasks, index) => (
                  <div key={index} className="border-rule px-3 py-3.5 max-sm:border-t max-sm:first:border-t-0 sm:even:border-l sm:[&:nth-child(n+3)]:border-t lg:border-l lg:px-4 lg:first:border-l-0 lg:[&:nth-child(n+3)]:border-t-0">
                    <h4 className="flex items-baseline gap-2"><span className="text-stone">Week</span> <span className="font-display text-[28px] leading-tight">{index + 1}</span></h4>
                    <ul className="mt-1 space-y-2 leading-snug">
                      {weekTasks.map((task) => <li key={task}>{task}</li>)}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          ))}

          <section className="pt-4">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h3 className="font-display text-2xl font-medium leading-tight">Nearby Disease Alerts</h3>
                <p className="text-stone">Disease reports within your vicinity (last 30 days)</p>
              </div>
              <button onClick={() => fetchNearbyAlerts(true)} disabled={isLoadingNearbyAlerts} title="Refresh alerts" className="btn-outline">
                {isLoadingNearbyAlerts ? 'Loading...' : 'Refresh'}
              </button>
            </div>

            {isLoadingNearbyAlerts ? (
              <Loading className="border-t border-rule py-4">Loading nearby alerts...</Loading>
            ) : nearbyAlerts.length > 0 ? (
              <ul className="border-b border-rule">
                {nearbyAlerts.map((alert, idx) => {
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
                  const facts = [
                    alert.pincode && `Pincode: ${alert.pincode}`,
                    daysAgo !== null && (daysAgo === 0 ? 'Today' : `${daysAgo} day${daysAgo !== 1 ? 's' : ''} ago`),
                    alert.farm_type && `Farm Type: ${alert.farm_type}`,
                    alert.is_within_7km === 'yes' && 'Within 7km',
                    alert.is_same_farm_type === 'yes' && 'Same Farm Type',
                  ].filter(Boolean);
                  return (
                    <li key={`${alert.user_id}-${alert.reported_date}-${idx}`} className="grid gap-x-8 border-t border-rule py-3 leading-snug sm:grid-cols-[minmax(0,1fr)_8rem_7rem]">
                      <div>
                        <h4 className="text-lg font-semibold">{alert.problem_reported || 'Unknown Disease'}</h4>
                        <p className="text-stone">{facts.join(', ')}</p>
                      </div>
                      <p>{distance !== undefined && `${distance.toFixed(2)} km away`}</p>
                      <SeverityLabel severity={asSeverity(alert.severity)} />
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="border-y border-rule py-4">
                <p className="font-semibold">No Nearby Alerts</p>
                <p className="text-stone">No disease alerts found in your vicinity for the last 30 days.</p>
              </div>
            )}
          </section>

          <section className="pt-12">
            <h3 className="font-display text-2xl font-medium leading-tight">Disease Risk Maps</h3>
            <p className="mb-4 text-stone">Geographic risk visualization for forecasted diseases</p>
            <div className="border border-ink">
              <div className="flex flex-wrap items-center justify-between gap-x-6 border-b border-rule py-1.5 pl-4 pr-1">
                <h4 className="text-lg font-semibold">{getDiseaseName(diseaseRiskMaps[currentMapIndex])}</h4>
                <div className="flex items-center">
                  <button onClick={handlePreviousMap} disabled={currentMapIndex === 0} aria-label="Previous map" className="icon-btn disabled:opacity-40"><ChevronLeft className="h-5 w-5" /></button>
                  <span className="whitespace-nowrap text-stone">{currentMapIndex + 1} of {diseaseRiskMaps.length} maps</span>
                  <button onClick={handleNextMap} disabled={currentMapIndex === diseaseRiskMaps.length - 1} aria-label="Next map" className="icon-btn disabled:opacity-40"><ChevronRight className="h-5 w-5" /></button>
                </div>
              </div>
              <div className="aspect-[4/3] w-full bg-white sm:aspect-video">
                <img
                  key={diseaseRiskMaps[currentMapIndex]}
                  src={`/disease_risk_maps/${diseaseRiskMaps[currentMapIndex]}`}
                  alt={getDiseaseName(diseaseRiskMaps[currentMapIndex])}
                  className="h-full w-full object-contain"
                  onError={(e) => {
                    console.error('Failed to load image:', diseaseRiskMaps[currentMapIndex]);
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
              </div>
              <div className="flex flex-wrap justify-center border-t border-rule px-2">
                {diseaseRiskMaps.map((map, idx) => (
                  <button
                    key={map}
                    onClick={() => setCurrentMapIndex(idx)}
                    aria-label={`Go to map ${idx + 1}`}
                    aria-current={idx === currentMapIndex ? 'true' : undefined}
                    className={cn('min-h-[44px] min-w-[34px] font-display text-lg hover:text-brick', idx === currentMapIndex ? 'text-ink underline decoration-2 underline-offset-[6px]' : 'text-stone')}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>
            </div>
          </section>
        </>
      )}

      {/* Expert system */}
      {!isForecast && (
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 border-b border-rule py-5">
          <div>
            <h3 className="section-title">Analysis Period</h3>
            <p className="text-stone">Choose the date range for disease risk analysis</p>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <label><span className="field-label">From:</span><input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="field w-auto" /></label>
            <label><span className="field-label">To:</span><input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="field w-auto" /></label>
            <button onClick={() => fetchExpertAnalysis(true)} disabled={isLoading} className="btn-primary">
              {isLoading ? <><Loader2 className="h-[18px] w-[18px] animate-spin" aria-hidden /> Analyzing...</> : 'Analyze'}
            </button>
          </div>
        </div>
      )}

      {!isForecast && isLoading && (
        <div className="py-10">
          <h3 className="font-display text-2xl font-medium">Analyzing Farm Data</h3>
          <Loading className="mt-2 max-w-[70ch]">
            Our AI expert system is analyzing sensor data, mortality rates, morbidity observations,
            and audio patterns to identify potential disease risks...
          </Loading>
        </div>
      )}

      {!isForecast && !isLoading && analysisError && <div className="pt-5"><Notice>{analysisError}</Notice></div>}

      {!isForecast && !isLoading && !data && (
        <div className="py-10">
          <h3 className="font-display text-2xl font-medium">No Analysis Data</h3>
          <p className="mt-1 max-w-[65ch] leading-normal">
            Select a date range and click "Analyze" to get AI-powered disease risk predictions
            and compliance monitoring insights.
          </p>
          <p className="mt-3 text-stone">Powered by PashuMitra Expert System</p>
        </div>
      )}

      {!isForecast && !isLoading && data && (
        <>
          <Tabs tabs={EXPERT_VIEWS} active={expertSubTab} onChange={setExpertSubTab} />

          {expertSubTab === 'analysis' && (
            <div>
              <div className="space-y-3 pt-5 empty:hidden">
                {riskAnalysis?.warnings?.map((warning) => <Notice key={warning}>{warning}</Notice>)}
                {riskAnalysis?.confirmed_diseases?.map((disease) => (
                  <Notice key={`${disease.name}-${disease.date}`}>
                    Reported in your logs on {disease.date}: {disease.name}. Follow your vet's instructions for this disease first.
                  </Notice>
                ))}
                {riskAnalysis?.standard_guidance && (
                  <DemoBadge>Scores are calculated from your logs. The advice text is standard guidance: add a Gemini key in Settings for a written explanation.</DemoBadge>
                )}
              </div>

              {riskAnalysis?.diseases_at_risk?.length ? (
                <section className="pt-7">
                  <h3 className="font-display text-2xl font-medium leading-tight">Diseases Identified</h3>
                  <p className="mb-4 text-stone">{riskAnalysis.diseases_at_risk.length} potential disease(s) detected</p>
                  <ol className="border-b border-t-[1.5px] border-b-rule border-t-ink">
                    {riskAnalysis.diseases_at_risk.map((disease, idx) => (
                      <li key={disease.disease_name} className={cn('grid gap-x-10 gap-y-3 border-t border-rule px-4 py-5 first:border-t-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]', idx === 0 && 'bg-brick-wash')}>
                        <div>
                          <h4 className={cn('font-display font-medium leading-tight', idx === 0 ? 'text-[31px] text-brick' : 'text-2xl')}>{disease.disease_name}</h4>
                          <p className={cn('mt-1 font-semibold capitalize', RISK_COLOR[disease.confidence_level.toLowerCase()])}>{disease.confidence_level} Risk</p>
                          <p className="mt-2 leading-normal">{disease.disease_details}</p>
                        </div>
                        <div>
                          <div className="flex items-center justify-between gap-4 pb-1.5">
                            <p><strong className="font-semibold">Rule score: {Math.round(disease.score)}%.</strong> Signs found in your logs:</p>
                            <Tally count={disease.signs.length} className="flex-none" />
                          </div>
                          <ul>
                            {disease.signs.map((sign) => <li key={sign} className="border-t border-rule py-1.5 leading-snug">{sign}</li>)}
                          </ul>
                        </div>
                      </li>
                    ))}
                  </ol>
                </section>
              ) : (
                <p className="border-b border-rule py-6 text-lg">No disease risk detected for this period or analysis not available.</p>
              )}

              <div className="grid gap-x-12 gap-y-9 pt-10 lg:grid-cols-2">
                <section>
                  <h3 className="section-title">Analysis Findings</h3>
                  <p className="mb-2 text-stone">{riskAnalysis?.detailed_reasons?.length || 0} key indicators</p>
                  <ul className="border-b border-rule">
                    {riskAnalysis?.detailed_reasons?.map((reason) => <li key={reason} className="border-t border-rule py-2 leading-snug">{reason}</li>)}
                  </ul>
                </section>
                <section>
                  <h3 className="section-title">Critical Implications</h3>
                  <p className="mb-2 text-stone">Economic & operational impact</p>
                  <p className="max-w-[65ch] border-t border-rule pt-3 leading-relaxed">
                    {riskAnalysis?.implications_for_farmer || 'No implications provided.'}
                  </p>
                </section>
              </div>

              <section className="pt-12">
                <h3 className="font-display text-2xl font-medium leading-tight">Immediate Action Roadmap</h3>
                <p className="mb-3 text-stone">Critical steps to execute now</p>
                <ol className="grid gap-x-12 border-b border-rule lg:grid-cols-2">
                  {riskAnalysis?.immediate_action_plan?.map((action, idx) => (
                    <li key={action} className="grid grid-cols-[2.25rem_minmax(0,1fr)] items-baseline border-t border-rule py-2.5">
                      <span className="font-display text-[22px]"><span className="sr-only">Step </span>{idx + 1}</span>
                      <span className="leading-normal">{action}</span>
                    </li>
                  ))}
                </ol>
              </section>

              {riskAnalysis?.additional_measures && riskAnalysis.additional_measures.length > 0 && (
                <section className="pt-12">
                  <h3 className="font-display text-2xl font-medium leading-tight">Preventive Measures</h3>
                  <p className="mb-3 text-stone">Long-term biosecurity protocols</p>
                  <ul className="grid gap-x-12 border-b border-rule lg:grid-cols-2">
                    {riskAnalysis.additional_measures.map((measure) => <li key={measure} className="border-t border-rule py-2.5 leading-normal">{measure}</li>)}
                  </ul>
                </section>
              )}
            </div>
          )}

          {expertSubTab === 'data' && compliance && (
            <div>
              <h2 className="pt-7 font-display text-2xl font-medium leading-tight">Data Analysis Overview</h2>
              <p className="mb-2 text-stone">Comprehensive farm data used for risk assessment</p>
              <Figures
                items={[
                  { label: 'Animal Type', value: <span className="capitalize">{compliance.animal_type || 'N/A'}</span> },
                  { label: 'Analysis Period', value: `${compliance.data_period?.days || 0} Days` },
                  { label: 'Sensor Readings', value: sensorData.length },
                  { label: 'Observations', value: morbidityData.reduce((acc, m) => acc + (m?.observations?.length || 0), 0) },
                ]}
              />
              <div className="grid gap-x-12 gap-y-10 pt-8 lg:grid-cols-2">
                <DataTable
                  title="Environmental Sensors"
                  note={`${sensorData.length} readings collected`}
                  columns={['Time', 'Temperature', 'Humidity', 'Water Level']}
                  rows={sensorData.map((sensor) => [
                    `${sensor?.date || 'N/A'}, ${sensor?.time || 'N/A'}`,
                    `${sensor?.temperature?.toFixed(1) || '0.0'}°C`,
                    `${sensor?.humidity?.toFixed(1) || '0.0'}%`,
                    `${sensor?.water_level?.toFixed(1) || '0.0'}%`,
                  ])}
                />
                <DataTable
                  title="Mortality Records"
                  note="Death count and disposal"
                  columns={['Date', 'Deaths', 'Share', 'Disposal']}
                  rows={mortalityData.map((mortality) => [
                    mortality.date,
                    mortality.count === 0 ? <Good>0 deaths</Good> : <Bad>{mortality.count} deaths</Bad>,
                    `${mortality.mortality_percent}%`,
                    <span className="capitalize">{mortality.disposal_method?.replace(/_/g, ' ') || 'N/A'}</span>,
                  ])}
                />
                <DataTable
                  title="Morbidity Observations"
                  note="Illness symptoms detected"
                  columns={['Date', 'Observations']}
                  rows={morbidityData.map((morbidity) => [
                    <span className="whitespace-nowrap">{morbidity.date}</span>,
                    morbidity.observations.length > 0
                      ? <><Bad>{morbidity.observations.length} observation{morbidity.observations.length !== 1 ? 's' : ''}: </Bad>{morbidity.observations.map((obs) => obs.replace(/_/g, ' ')).join(', ')}</>
                      : <Good>No symptoms observed</Good>,
                  ])}
                />
                <DataTable
                  title="Egg Production"
                  note="Daily production status"
                  columns={['Date', 'Production', 'Defects']}
                  rows={eggData.map((egg) => [
                    egg.date,
                    <span className={cn('font-semibold capitalize', { high: 'text-leaf', medium: 'text-ochre', low: 'text-brick' }[egg.count_status.toLowerCase()])}>{egg.count_status}</span>,
                    egg.defect_noticed ? <Bad>Defects</Bad> : <Good>No Defects</Good>,
                  ])}
                />
                <DataTable
                  title="CCTV Activity"
                  note="Visual behavior monitoring"
                  columns={['Time', 'Activity']}
                  rows={cctvData.map((cctv) => [
                    `${cctv.date}, ${cctv.time}`,
                    <span className="capitalize">{cctv.activity_detected === 'normal' ? <Good>{cctv.activity_detected}</Good> : <Bad>{cctv.activity_detected}</Bad>}</span>,
                  ])}
                />
                <DataTable
                  title="Audio Patterns"
                  note="Sound analysis from microphones"
                  columns={['Time', 'Pattern', 'Status']}
                  rows={audioData.map((audio) => [
                    `${audio.date}, ${audio.time}`,
                    <span className="capitalize">{audio.audio_pattern.replace(/_/g, ' ')}</span>,
                    audio.audio_pattern === 'normal' ? <Good>Normal</Good> : <Bad>Alert</Bad>,
                  ])}
                />
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default ExpertSystem;
