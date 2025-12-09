import {
  AlertTriangle,
  Bell,
  Building2,
  Car,
  CheckCircle2,
  ChevronRight,
  Circle,
  Clock,
  CloudRain,
  Cpu,
  Droplets,
  Gauge,
  Loader2,
  MapPin,
  Sparkles,
  Thermometer,
  Users,
  Video,
  X,
  Zap,
  Smartphone,
  Activity
} from 'lucide-react';
import { useState, useEffect, useRef, useMemo } from 'react';
import toast, { Toaster } from 'react-hot-toast';
import analysisResults from '../../analysis_results.json';
import analysisResults2 from '../../analysis_results_2.json';
import { useAuth } from '../context/AuthContext';
import {
  mockAlerts,
  mockDiseaseRisk,
  mockSheds,
  mockTasks,
  mockVisitors,
  mockWeatherData,
} from '../data/mockData';
import api from '../services/api';
import { Task } from '../types';

// UI Components
import { DiseaseRiskCard } from '../components/ui/disease-risk-card';
import { GlowCard } from '../components/ui/glow-card';
import { GradientText } from '../components/ui/sparkles-text';
import { StatCard } from '../components/ui/stat-card';
import { TaskModal } from '../components/ui/task-modal';
import { cn } from '../lib/utils';
import { MobileStreamViewer } from '../components/MobileStreamViewer';

const Dashboard = () => {
  const { farmer } = useAuth();
  const [selectedShed, setSelectedShed] = useState(mockSheds[0]);
  const [showVisitorForm, setShowVisitorForm] = useState(false);
  const [tasks, setTasks] = useState(mockTasks);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoadingChecklist, setIsLoadingChecklist] = useState(false);
  const [movementData, setMovementData] = useState<any>(null);
  const [currentVideoTime, setCurrentVideoTime] = useState(0);
  const [cctvVideoRef] = useState(useRef<HTMLVideoElement>(null));
  const [selectedCamera, setSelectedCamera] = useState<string | null>(null);
  const [showCameraModal, setShowCameraModal] = useState(false);
  const [movementSummary, setMovementSummary] = useState<any>(null);
  const [apiWeatherData, setApiWeatherData] = useState<{
    farmer_profile?: {
      pincode?: string;
      district?: string;
      state?: string;
      village?: string;
    };
    weather?: {
      location: string;
      region: string;
      country: string;
      temperature_c: number;
      temperature_f: number;
      condition: string;
      humidity: number;
      wind_kph: number;
      wind_mph: number;
      pressure_mb: number;
      precip_mm: number;
      uv_index: number;
      visibility_km: number;
      icon: string;
      is_day: number;
    };
    last_updated?: string;
  } | null>(null);
  // Fetch daily checklist from API
  const fetchDailyChecklist = async () => {
    try {
      setIsLoadingChecklist(true);
      const response = await api.get('/activity/daily-checklist/today');
      const checklistData = response.data?.data;

      if (checklistData) {
        const completedActivities = checklistData.completed_activities || [];

        // Update tasks based on completed activities
        setTasks(prevTasks =>
          prevTasks.map(task => ({
            ...task,
            completed: task.taskType ? completedActivities.includes(task.taskType) : false
          }))
        );
      }
    } catch (error: any) {
      console.error('Error fetching daily checklist:', error);
      // Don't show error toast for initial load - just use default state
    } finally {
      setIsLoadingChecklist(false);
    }
  };

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch daily checklist on mount
  useEffect(() => {
    fetchDailyChecklist();
  }, []);

  // Use API weather data if available, otherwise fallback to mock data
  const currentWeather = apiWeatherData?.weather
    ? {
      temperature: apiWeatherData.weather.temperature_c,
      humidity: apiWeatherData.weather.humidity,
      rainfall: apiWeatherData.weather.precip_mm || 0,
      condition: apiWeatherData.weather.condition,
      wind_kph: apiWeatherData.weather.wind_kph,
      pressure_mb: apiWeatherData.weather.pressure_mb,
      uv_index: apiWeatherData.weather.uv_index,
      visibility_km: apiWeatherData.weather.visibility_km,
      icon: apiWeatherData.weather.icon,
      location: apiWeatherData.weather.location,
    }
    : mockWeatherData[mockWeatherData.length - 1];
  const healthySheds = mockSheds.filter((s) => s.status === 'healthy').length;
  const totalSheds = mockSheds.length;

  const handleTaskClick = (task: Task) => {
    // Only allow clicking on incomplete tasks
    if (task.completed) {
      toast.success('This task has already been completed today!');
      return;
    }
    setSelectedTask(task);
    setIsModalOpen(true);
  };

  // Map taskType to activity_type for API
  const getActivityType = (taskType: string): string => {
    const mapping: Record<string, string> = {
      'mortality': 'mortality',
      'morbidity': 'morbidity',
      'footbath_disinfection': 'footbath_disinfection',
      'feed_intake': 'feed_check',
      'egg_production': 'egg_production',
    };
    return mapping[taskType] || taskType;
  };

  // Build activity_json from form data
  const buildActivityJson = (taskType: string, formData: any): any => {
    switch (taskType) {
      case 'mortality':
        return {
          date: formData.date,
          count: formData.count,
          disposal_method: formData.disposal_method,
          mortality_percent: formData.mortality_rate || 0,
        };
      case 'morbidity':
        return {
          morbidity_reported: formData.morbidity_reported || [],
        };
      case 'footbath_disinfection':
        return {
          location: formData.location,
          status: formData.status,
          date: formData.date,
          time: formData.time,
        };
      case 'feed_intake':
        return {
          date: formData.date,
          time: formData.time,
          feed_given_percent: formData.percentage,
          feed_consumed_percent: formData.percentage,
        };
      case 'egg_production':
        return {
          count_status: formData.count_status,
          defect_noticed: formData.defect_noticed,
        };
      default:
        return formData;
    }
  };

  const handleTaskSubmit = async (formData: any) => {
    if (!selectedTask || !selectedTask.taskType) return;

    try {
      toast.loading('Submitting task...', { id: 'task-submit' });

      const activityType = getActivityType(selectedTask.taskType);
      const activityJson = buildActivityJson(selectedTask.taskType, formData);

      await api.post('/activity/create', {
        activity_type: activityType,
        activity_json: activityJson,
        entryDate: formData.date || new Date().toISOString().split('T')[0],
        entryTime: formData.time || new Date().toTimeString().slice(0, 5),
      });

      toast.success('Task completed successfully!', { id: 'task-submit' });

      // Refresh checklist to update UI
      await fetchDailyChecklist();

      // Close modal
      setIsModalOpen(false);
      setSelectedTask(null);
    } catch (error: any) {
      console.error('Error submitting task:', error);
      const errorMessage = error.response?.data?.message || 'Failed to submit task';
      toast.error(errorMessage, { id: 'task-submit' });
    }
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedTask(null);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy':
        return 'bg-emerald-500';
      case 'warning':
        return 'bg-amber-500';
      case 'critical':
        return 'bg-red-500';
      default:
        return 'bg-slate-500';
    }
  };

  // Helper functions for sensor data validation
  const getTemperatureStatus = (temp: number) => {
    if (temp < 20 || temp > 35) return 'critical';
    if (temp < 22 || temp > 32) return 'warning';
    return 'healthy';
  };

  const getHumidityStatus = (humidity: number) => {
    if (humidity < 40 || humidity > 80) return 'critical';
    if (humidity < 45 || humidity > 75) return 'warning';
    return 'healthy';
  };

  const getWaterIntakeStatus = (waterIntake: number) => {
    // Assuming normal water intake is 80-150L per day
    if (waterIntake < 50) return 'critical';
    if (waterIntake < 70 || waterIntake > 160) return 'warning';
    return 'healthy';
  };

  // Load movement tracking data based on selected camera
  useEffect(() => {
    try {
      let data = null;
      if (selectedCamera === 'main') {
        data = { status: 'success', ...analysisResults };
      } else if (selectedCamera === 'main_2') {
        data = { status: 'success', ...analysisResults2 };
      }

      if (data) {
        setMovementData(data);
      }
    } catch (error: any) {
      console.error('Error loading movement data:', error);
      toast.error('Failed to load movement tracking data');
    }
  }, [selectedCamera]);

  useEffect(() => {
    const video = cctvVideoRef.current;
    if (!video) return;

    const handleTimeUpdate = () => {
      setCurrentVideoTime(video.currentTime);
    };

    video.addEventListener('timeupdate', handleTimeUpdate);
    return () => video.removeEventListener('timeupdate', handleTimeUpdate);
  }, []);


  // Fetch weather data from API
  const fetchWeatherData = async () => {
    try {
      const response = await api.get('/activity/weather/');
      if (response.data?.success && response.data?.data?.weather) {
        setApiWeatherData(response.data.data);
      }
    } catch (error: any) {
      console.error('Error fetching weather data:', error);
      // Don't show error toast - fallback to mock data
    }
  };

  useEffect(() => {
    // Initial load for main camera (default) if needed, or just wait for selection
    // fetchMovementData(); // Removed, handled by selectedCamera effect
    fetchWeatherData();
  }, []);

  // Calculate movement summary when data is loaded
  useEffect(() => {
    if (movementData?.movement_tracking) {
      const summary: any = {};
      Object.entries(movementData.movement_tracking).forEach(([id, movements]: [string, any]) => {
        const total = movements.length;
        const moving = movements.filter((m: any) => m.is_moving).length;
        summary[id] = {
          percent_moving: Math.round((moving / total) * 100),
          frames_moving: moving,
          total_frames_tracked: total
        };
      });
      setMovementSummary(summary);
    }
  }, [movementData]);

  // Get stationary animals statistics - memoized for performance
  const stationaryStats = useMemo(() => {
    if (!movementData || !movementData.movement_tracking) {
      return {
        total: 0,
        totalAnimals: 0,
        percentage: 0,
        idRanges: [] as Array<{ range: string; count: number }>,
        sampleIds: [] as string[],
      };
    }

    const stationaryAnimals: Array<{ id: string; numericId: number }> = [];
    const allTrackIds = Object.keys(movementData.movement_tracking);
    const totalAnimals = allTrackIds.length;

    Object.entries(movementData.movement_tracking).forEach(([trackId, movements]: [string, any]) => {
      // Find the closest frame to current video time (assuming 8 FPS)
      const currentFrame = Math.floor(currentVideoTime * 8);

      // Find movement data for current frame or closest frame
      if (movements && movements.length > 0) {
        const closestMovement = movements.reduce((prev: any, curr: any) => {
          return Math.abs(curr.frame - currentFrame) < Math.abs(prev.frame - currentFrame) ? curr : prev;
        });

        if (closestMovement && !closestMovement.is_moving) {
          const numericId = parseInt(trackId) || 0;
          stationaryAnimals.push({
            id: trackId,
            numericId,
          });
        }
      }
    });

    // Sort by ID for range calculation
    stationaryAnimals.sort((a, b) => a.numericId - b.numericId);

    // Calculate ID ranges (group by 50s)
    const idRanges: Array<{ range: string; count: number }> = [];
    const rangeMap = new Map<string, number>();

    stationaryAnimals.forEach((animal) => {
      const rangeStart = Math.floor(animal.numericId / 50) * 50;
      const rangeEnd = rangeStart + 49;
      const rangeKey = `${rangeStart}-${rangeEnd}`;
      rangeMap.set(rangeKey, (rangeMap.get(rangeKey) || 0) + 1);
    });

    rangeMap.forEach((count, range) => {
      idRanges.push({ range: `#${range}`, count });
    });

    idRanges.sort((a, b) => {
      const aStart = parseInt(a.range.split('-')[0].replace('#', ''));
      const bStart = parseInt(b.range.split('-')[0].replace('#', ''));
      return aStart - bStart;
    });

    // Get sample IDs (first 5, middle 2, last 5)
    const sampleIds: string[] = [];
    if (stationaryAnimals.length > 0) {
      const first = stationaryAnimals.slice(0, 5).map(a => a.id);
      const middle = stationaryAnimals.length > 10
        ? stationaryAnimals.slice(Math.floor(stationaryAnimals.length / 2), Math.floor(stationaryAnimals.length / 2) + 2).map(a => a.id)
        : [];
      const last = stationaryAnimals.length > 5
        ? stationaryAnimals.slice(-5).map(a => a.id)
        : [];
      sampleIds.push(...first, ...middle, ...last);
    }

    const total = stationaryAnimals.length;
    const percentage = totalAnimals > 0 ? (total / totalAnimals) * 100 : 0;

    return {
      total,
      totalAnimals,
      percentage,
      idRanges,
      sampleIds: [...new Set(sampleIds)], // Remove duplicates
    };
  }, [movementData, currentVideoTime]);

  // Trigger activity logs for specific video feeds
  useEffect(() => {
    let timeoutId: NodeJS.Timeout;

    if (showCameraModal && selectedCamera) {
      if (selectedCamera === 'vehicle') {
        // Trigger after 6 seconds for vehicle
        console.log('Starting timer for vehicle alert...');
        timeoutId = setTimeout(async () => {
          console.log('Timer fired for vehicle alert');
          try {
            console.log('Sending activity log...');
            await api.post('/activity/create', {
              activity_type: 'vehicle_entry',
              value: 'Vehicle not disinfected properly at entry/exit. Vehicle Number: MH12AB1234'
            });
            console.log('Activity log sent');
          } catch (error) {
            console.error('Error logging vehicle entry:', error);
          }

          try {
            console.log('Sending CCTV alert...');
            await api.post('/cctvalert/create', {
              alertType: 'Vehicle Entry',
              alertDesc: 'Vehicle not disinfected properly at entry/exit. Vehicle Number: MH12AB1234',
              riskImpactScore: 8
            });
            console.log('CCTV alert sent');
            toast.success('Vehicle intrusion logged', { id: 'vehicle-log' });
          } catch (error) {
            console.error('Error creating vehicle alert:', error);
          }
        }, 6000);
      } else if (selectedCamera === 'entry') {
        // Trigger after 8 seconds for PPE (entry)
        timeoutId = setTimeout(async () => {
          try {
            await api.post('/activity/create', {
              activity_type: 'visitor_entry',
              value: 'PPE kit not worn during exit.'
            });
          } catch (error) {
            console.error('Error logging visitor entry:', error);
          }

          try {
            await api.post('/cctvalert/create', {
              alertType: 'Visitor Entry',
              alertDesc: 'PPE kit not worn during exit.',
              riskImpactScore: 8
            });
            toast.success('PPE violation logged', { id: 'ppe-log' });
          } catch (error) {
            console.error('Error creating visitor alert:', error);
          }
        }, 8000);
      }
    }

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [showCameraModal, selectedCamera]);


  return (
    <div className="min-h-screen pt-5">
      <Toaster position="top-right" />
      {/* Subtle background pattern */}
      <div className="fixed inset-0 bg-dot-pattern pointer-events-none opacity-50" />

      <div className="relative z-10 space-y-8 pb-8">
        {/* Header Section */}
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/30">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-slate-800 tracking-tight">
                  Welcome back, <GradientText>{farmer?.name || 'Farmer'}</GradientText>
                </h1>
                <p className="text-slate-500 mt-1">
                  Here's what's happening with your farm today
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 shadow-sm">
              <MapPin className="w-4 h-4 text-emerald-500" />
              <span className="text-sm font-medium text-slate-600">
                {apiWeatherData?.farmer_profile?.pincode || farmer?.pincode || '682001'}
              </span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 shadow-sm">
              <Clock className="w-4 h-4 text-blue-500" />
              <span className="text-sm font-medium text-slate-600">
                {currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            title="Total Sheds"
            value={totalSheds}
            icon={Building2}
            color="green"
            trend={{ value: healthySheds, label: `${healthySheds} healthy`, positive: true }}
          />
          <StatCard
            title="Temperature"
            value={currentWeather.temperature}
            suffix="°C"
            icon={Thermometer}
            color="orange"
          />
          <StatCard
            title="Humidity"
            value={currentWeather.humidity}
            suffix="%"
            icon={Droplets}
            color="blue"
          />
          <StatCard
            title="Rainfall"
            value={currentWeather.rainfall}
            suffix="mm"
            icon={CloudRain}
            color="purple"
          />
        </div>

        {/* Weather Details Card */}
        {apiWeatherData?.weather && (
          <GlowCard glowColor="blue">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-blue-500/20">
                  <CloudRain className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-800">Current Weather</h3>
                  <p className="text-sm text-slate-500">
                    {apiWeatherData.weather.location}, {apiWeatherData.weather.region}, {apiWeatherData.weather.country}
                  </p>
                </div>
              </div>
              {apiWeatherData.weather.icon && (
                <img
                  src={`https:${apiWeatherData.weather.icon}`}
                  alt={apiWeatherData.weather.condition}
                  className="w-16 h-16"
                />
              )}
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-xs text-slate-500 mb-1">Condition</p>
                <p className="text-sm font-semibold text-slate-800">{apiWeatherData.weather.condition}</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-xs text-slate-500 mb-1">Wind Speed</p>
                <p className="text-sm font-semibold text-slate-800">{apiWeatherData.weather.wind_kph} km/h</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-xs text-slate-500 mb-1">Pressure</p>
                <p className="text-sm font-semibold text-slate-800">{apiWeatherData.weather.pressure_mb} mb</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-xs text-slate-500 mb-1">UV Index</p>
                <p className="text-sm font-semibold text-slate-800">{apiWeatherData.weather.uv_index}</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-xs text-slate-500 mb-1">Visibility</p>
                <p className="text-sm font-semibold text-slate-800">{apiWeatherData.weather.visibility_km} km</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-xs text-slate-500 mb-1">Precipitation</p>
                <p className="text-sm font-semibold text-slate-800">{apiWeatherData.weather.precip_mm || 0} mm</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-xs text-slate-500 mb-1">Temperature</p>
                <p className="text-sm font-semibold text-slate-800">
                  {apiWeatherData.weather.temperature_c}°C / {apiWeatherData.weather.temperature_f}°F
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-xs text-slate-500 mb-1">Last Updated</p>
                <p className="text-sm font-semibold text-slate-800">
                  {apiWeatherData.last_updated ? new Date(apiWeatherData.last_updated).toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit'
                  }) : 'N/A'}
                </p>
              </div>
            </div>
          </GlowCard>
        )}

        {/* Disease Risk Section */}
        <DiseaseRiskCard diseaseRisk={mockDiseaseRisk} />

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - 2/3 width */}
          <div className="lg:col-span-2 space-y-6">
            {/* IoT Sensor Analytics */}
            <GlowCard glowColor="green">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                    <Cpu className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-slate-800">IoT Sensor Analytics</h2>
                    <p className="text-sm text-slate-500">Real-time shed environment monitoring</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                  <span className="text-xs font-medium text-emerald-600">Live</span>
                </div>
              </div>

              {/* Shed Selection */}
              <div className="grid grid-cols-3 gap-3 mb-6">
                {mockSheds.map((shed) => (
                  <button
                    key={shed.id}
                    onClick={() => setSelectedShed(shed)}
                    className={cn(
                      'relative p-4 rounded-xl text-left transition-all duration-200',
                      'border-2 overflow-hidden group',
                      selectedShed.id === shed.id
                        ? 'border-emerald-500 bg-emerald-50/50 shadow-lg shadow-emerald-500/10'
                        : 'border-slate-200 hover:border-emerald-300 hover:bg-slate-50'
                    )}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-semibold text-slate-800">{shed.shedCode}</p>
                        <p className="text-xs text-slate-500 mt-1">{shed.location}</p>
                      </div>
                      <div className={cn('w-3 h-3 rounded-full', getStatusColor(shed.status))} />
                    </div>
                  </button>
                ))}
              </div>

              {/* Sensor Data Display */}
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 rounded-xl bg-gradient-to-r from-slate-50 to-slate-100/50">
                  <div className="flex items-center gap-3">
                    <Building2 className="w-5 h-5 text-slate-600" />
                    <span className="text-lg font-semibold text-slate-800">{selectedShed.shedCode}</span>
                    <span className="text-sm text-slate-500">• {selectedShed.location}</span>
                    <span className={cn(
                      'px-3 py-1 rounded-full text-xs font-medium capitalize',
                      selectedShed.status === 'healthy' && 'bg-emerald-100 text-emerald-700',
                      selectedShed.status === 'warning' && 'bg-amber-100 text-amber-700',
                      selectedShed.status === 'critical' && 'bg-red-100 text-red-700'
                    )}>
                      {selectedShed.status}
                    </span>
                  </div>
                  <Zap className="w-5 h-5 text-amber-500" />
                </div>

                <div className="grid grid-cols-3 gap-4">
                  {/* Temperature */}
                  <div className="p-4 rounded-xl bg-gradient-to-br from-orange-50 to-amber-50/50 border border-orange-100">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-slate-600">Temperature</span>
                      <Thermometer className="w-4 h-4 text-orange-500" />
                    </div>
                    <p className={cn(
                      'text-2xl font-bold',
                      getTemperatureStatus(selectedShed.sensorData.temperature) === 'critical' && 'text-red-500',
                      getTemperatureStatus(selectedShed.sensorData.temperature) === 'warning' && 'text-amber-500',
                      getTemperatureStatus(selectedShed.sensorData.temperature) === 'healthy' && 'text-emerald-500'
                    )}>
                      {selectedShed.sensorData.temperature}°C
                    </p>
                    <p className="text-xs text-slate-500 mt-1">Optimal: 20-32°C</p>
                  </div>

                  {/* Humidity */}
                  <div className="p-4 rounded-xl bg-gradient-to-br from-blue-50 to-cyan-50/50 border border-blue-100">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-slate-600">Humidity</span>
                      <Droplets className="w-4 h-4 text-blue-500" />
                    </div>
                    <p className={cn(
                      'text-2xl font-bold',
                      getHumidityStatus(selectedShed.sensorData.humidity) === 'critical' && 'text-red-500',
                      getHumidityStatus(selectedShed.sensorData.humidity) === 'warning' && 'text-amber-500',
                      getHumidityStatus(selectedShed.sensorData.humidity) === 'healthy' && 'text-emerald-500'
                    )}>
                      {selectedShed.sensorData.humidity}%
                    </p>
                    <p className="text-xs text-slate-500 mt-1">Optimal: 45-75%</p>
                  </div>

                  {/* Water Intake */}
                  <div className="p-4 rounded-xl bg-gradient-to-br from-cyan-50 to-teal-50/50 border border-cyan-100">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-slate-600">Water Intake</span>
                      <Gauge className="w-4 h-4 text-cyan-500" />
                    </div>
                    <p className={cn(
                      'text-2xl font-bold',
                      getWaterIntakeStatus(selectedShed.sensorData.waterIntake) === 'critical' && 'text-red-500',
                      getWaterIntakeStatus(selectedShed.sensorData.waterIntake) === 'warning' && 'text-amber-500',
                      getWaterIntakeStatus(selectedShed.sensorData.waterIntake) === 'healthy' && 'text-emerald-500'
                    )}>
                      {selectedShed.sensorData.waterIntake} <span className="text-sm font-normal">L</span>
                    </p>
                    <p className="text-xs text-slate-500 mt-1">Daily: 80-150L normal</p>
                  </div>
                </div>

                {/* Status Alert */}
                {selectedShed.status !== 'healthy' && (
                  <div className="p-4 rounded-xl bg-gradient-to-r from-red-50 to-rose-50 border border-red-200">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-lg bg-red-100 flex items-center justify-center flex-shrink-0">
                        <AlertTriangle className="w-5 h-5 text-red-600" />
                      </div>
                      <div>
                        <p className="font-semibold text-red-800">Sensor Alert</p>
                        <p className="text-sm text-red-700 mt-1">
                          {selectedShed.status === 'critical'
                            ? `Critical conditions detected in ${selectedShed.shedCode}. Temperature: ${selectedShed.sensorData.temperature}°C, Humidity: ${selectedShed.sensorData.humidity}%, Water Intake: ${selectedShed.sensorData.waterIntake}L. Immediate attention required.`
                            : `Warning: ${selectedShed.shedCode} shows abnormal sensor readings. Please check environmental conditions and water supply.`}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </GlowCard>

            {/* CCTV Monitoring */}
            <GlowCard glowColor="blue">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-blue-500/20">
                    <Video className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-slate-800">CCTV Monitoring</h2>
                    <p className="text-sm text-slate-500">Click a feed for details</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-red-500 text-white">
                  <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                  <span className="text-xs font-semibold">LIVE</span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-2">
                {[
                  {
                    id: 'main',
                    title: 'Main Feeding Area',
                    subtitle: currentTime.toLocaleTimeString(),
                    badge: 'HD 1080p',
                    src: '/output_simple.webm',
                    ref: cctvVideoRef,
                  },
                  {
                    id: 'vehicle',
                    title: 'Vehicle Intrusion',
                    subtitle: 'Gate & perimeter watch',
                    badge: 'Motion Alert',
                    badgeColor: 'bg-red-500',
                    src: '/vehicle.mp4',
                  },
                  {
                    id: 'entry',
                    title: 'Individual Entry',
                    subtitle: 'Staff & visitor tracking',
                    badge: 'Access Control',
                    badgeColor: 'bg-emerald-500',
                    src: '/ppe.mp4',
                  },
                  {
                    id: 'mobile',
                    title: 'Mobile Camera',
                    subtitle: 'Connect device',
                    badge: 'Remote Stream',
                    badgeColor: 'bg-purple-500',
                    isMobile: true,
                  },
                  {
                    id: 'main_2',
                    title: 'Main Feeding Area 2',
                    subtitle: currentTime.toLocaleTimeString(),
                    badge: 'HD 1080p',
                    src: '/output_simple_2.mp4',
                    className: 'md:col-span-2',
                  },
                ].map((feed) => (
                  <button
                    key={feed.id}
                    onClick={() => {
                      setSelectedCamera(feed.id);
                      setShowCameraModal(true);
                    }}
                    className={cn(
                      "relative rounded-xl overflow-hidden group border border-slate-200 text-left h-48 bg-slate-100",
                      (feed as any).className
                    )}
                  >
                    {feed.isMobile ? (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-slate-50">
                        <div className="w-12 h-12 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center mb-2">
                          <Smartphone className="w-6 h-6" />
                        </div>
                        <p className="text-slate-500 font-medium">Connect Mobile Camera</p>
                      </div>
                    ) : (
                      <video
                        ref={feed.ref as any}
                        className="w-full h-full object-cover"
                        autoPlay
                        muted
                        loop
                        src={feed.src}
                      />
                    )}

                    <div className={cn("absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent", feed.isMobile && "from-black/40")} />
                    <div className={cn("absolute bottom-3 left-3 text-white", feed.isMobile && "text-slate-800")}>
                      <p className={cn("text-sm font-semibold", feed.isMobile && "text-white")}>{feed.title}</p>
                      <p className={cn("text-xs text-white/80", feed.isMobile && "text-white/80")}>{feed.subtitle}</p>
                    </div>
                    <div className="absolute top-3 right-3 px-2 py-1 rounded-lg bg-black/50 backdrop-blur-sm text-white text-xs">
                      {feed.badge}
                    </div>
                  </button>
                ))}
              </div>

              {/* Analysis Results */}
              {/* <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-100">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center flex-shrink-0">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    </div>
                    <div>
                      <p className="font-medium text-emerald-800 text-sm">Live Analysis</p>
                      <p className="text-xs text-emerald-700 mt-1">8 animals detected • Feed adequate</p>
                    </div>
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-gradient-to-br from-blue-50 to-cyan-50 border border-blue-100">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
                      <Users className="w-4 h-4 text-blue-600" />
                    </div>
                    <div>
                      <p className="font-medium text-blue-800 text-sm">Visitor Alert</p>
                      <p className="text-xs text-blue-700 mt-1">1 authorized person detected</p>
                    </div>
                  </div>
                </div>
              </div> */}
            </GlowCard>

            {/* Activity Logs */}
            <GlowCard glowColor="purple">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-violet-500 flex items-center justify-center shadow-lg shadow-purple-500/20">
                    <Users className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-slate-800">Activity Logs</h2>
                    <p className="text-sm text-slate-500">Movement and visitor tracking</p>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                {mockVisitors.slice(0, 3).map((visitor) => (
                  <div
                    key={visitor.id}
                    className="flex items-center gap-4 p-4 rounded-xl bg-slate-50/50 hover:bg-slate-100/50 transition-colors group"
                  >
                    <div className={cn(
                      'w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0',
                      visitor.vehicleNumber
                        ? 'bg-gradient-to-br from-blue-100 to-cyan-100'
                        : 'bg-gradient-to-br from-purple-100 to-violet-100'
                    )}>
                      {visitor.vehicleNumber ? (
                        <Car className="w-5 h-5 text-blue-600" />
                      ) : (
                        <Users className="w-5 h-5 text-purple-600" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className="font-medium text-slate-800 truncate">{visitor.name}</p>
                        <span className="text-xs text-slate-500">
                          {new Date(visitor.entryTime).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-sm text-slate-500 truncate">{visitor.purpose}</p>
                      <div className="flex items-center gap-2 mt-1">
                        {visitor.vehicleNumber && (
                          <span className="text-xs px-2 py-0.5 rounded-full bg-slate-200 text-slate-600">
                            {visitor.vehicleNumber}
                          </span>
                        )}
                        {visitor.qrScanned && (
                          <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                            ✓ QR Verified
                          </span>
                        )}
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                ))}
              </div>

              {showVisitorForm && (
                <div className="mt-4 p-4 rounded-xl bg-gradient-to-br from-blue-50 to-cyan-50 border border-blue-200"
                >
                  <h3 className="font-semibold text-blue-800 mb-3">Log New Visitor</h3>
                  <div className="space-y-3">
                    <input
                      type="text"
                      placeholder="Visitor Name"
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <input
                      type="text"
                      placeholder="Purpose of Visit"
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <input
                      type="text"
                      placeholder="Vehicle Number (Optional)"
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <div className="flex gap-2">
                      <button className="flex-1 px-4 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl font-medium hover:shadow-lg hover:shadow-emerald-500/30 transition-all">
                        Save Entry
                      </button>
                      <button
                        onClick={() => setShowVisitorForm(false)}
                        className="px-4 py-2.5 bg-slate-200 text-slate-700 rounded-xl font-medium hover:bg-slate-300 transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {!showVisitorForm && (
                <button
                  onClick={() => setShowVisitorForm(true)}
                  className="w-full mt-4 px-4 py-3 border-2 border-dashed border-slate-300 rounded-xl text-slate-500 hover:border-emerald-400 hover:text-emerald-600 hover:bg-emerald-50/50 transition-all"
                >
                  + Add Visitor Entry
                </button>
              )}
            </GlowCard>
          </div>

          {/* Right Column - 1/3 width */}
          <div className="space-y-6">
            {/* Critical Alerts */}
            <GlowCard glowColor="red">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-500 to-rose-500 flex items-center justify-center shadow-lg shadow-red-500/20">
                    <Bell className="w-5 h-5 text-white" />
                  </div>
                  <h2 className="text-lg font-semibold text-slate-800">Critical Alerts</h2>
                </div>
                <span className="px-2 py-1 rounded-full bg-red-100 text-red-600 text-xs font-medium">
                  {mockAlerts.filter(a => a.severity === 'critical').length} critical
                </span>
              </div>

              <div className="space-y-3 max-h-[300px] overflow-y-auto">
                {mockAlerts.slice(0, 4).map((alert) => (
                  <div
                    key={alert.id}
                    className={cn(
                      'p-3 rounded-xl border transition-colors cursor-pointer hover:shadow-md',
                      alert.severity === 'critical' && 'bg-red-50/50 border-red-200 hover:bg-red-50',
                      alert.severity === 'warning' && 'bg-amber-50/50 border-amber-200 hover:bg-amber-50',
                      alert.severity === 'info' && 'bg-blue-50/50 border-blue-200 hover:bg-blue-50'
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <div className={cn(
                        'w-2 h-2 rounded-full mt-2 flex-shrink-0',
                        alert.severity === 'critical' && 'bg-red-500',
                        alert.severity === 'warning' && 'bg-amber-500',
                        alert.severity === 'info' && 'bg-blue-500'
                      )} />
                      <div>
                        <p className="text-sm text-slate-700">{alert.message}</p>
                        <p className="text-xs text-slate-500 mt-1">
                          {new Date(alert.timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </GlowCard>

            {/* Today's Tasks */}
            <GlowCard glowColor="green">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                    {isLoadingChecklist ? (
                      <Loader2 className="w-5 h-5 text-white animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-5 h-5 text-white" />
                    )}
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-slate-800">Today's Tasks</h2>
                    <p className="text-xs text-slate-500">
                      {tasks.filter(t => t.completed).length}/{tasks.length} completed
                    </p>
                  </div>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="mb-4">
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    style={{ width: `${(tasks.filter(t => t.completed).length / tasks.length) * 100}%` }}
                    className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all duration-500"
                  />
                </div>
              </div>

              {isLoadingChecklist ? (
                <div className="flex flex-col items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 text-emerald-500 animate-spin mb-2" />
                  <p className="text-sm text-slate-500">Loading checklist...</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {tasks.map((task) => (
                    <div
                      key={task.id}
                      onClick={() => handleTaskClick(task)}
                      className={cn(
                        'flex items-start gap-3 p-3 rounded-xl transition-all',
                        'border',
                        task.completed
                          ? 'bg-emerald-50/50 border-emerald-200 cursor-default'
                          : 'bg-white border-slate-200 hover:border-emerald-300 hover:shadow-md cursor-pointer'
                      )}
                    >
                      <div className="flex-shrink-0 mt-0.5">
                        {task.completed ? (
                          <div className="w-5 h-5 rounded-full bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center">
                            <CheckCircle2 className="w-3 h-3 text-white" />
                          </div>
                        ) : (
                          <Circle className="w-5 h-5 text-slate-300 group-hover:text-emerald-400 transition-colors" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={cn(
                          'text-sm font-medium truncate',
                          task.completed ? 'text-emerald-700 line-through' : 'text-slate-700'
                        )}>
                          {task.title}
                        </p>
                        <p className={cn(
                          'text-xs truncate',
                          task.completed ? 'text-emerald-600' : 'text-slate-500'
                        )}>
                          {task.description}
                        </p>
                      </div>
                      {!task.completed && (
                        <ChevronRight className="w-4 h-4 text-slate-400 flex-shrink-0 mt-1" />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </GlowCard>

            {/* Smart Suggestion */}
            <div className="relative overflow-hidden rounded-2xl p-6 bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-500 text-white shadow-xl shadow-emerald-500/30">
              {/* Background */}
              <div className="absolute inset-0 bg-grid-pattern opacity-10" />

              <div className="relative z-10">
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles className="w-5 h-5" />
                  <span className="font-semibold">Smart Suggestion</span>
                </div>
                <p className="text-sm text-white/90 leading-relaxed">
                  Two birds show reduced motion. Recommend checking feed area for crowding and ensuring adequate water supply.
                </p>
                <button className="mt-4 px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg text-sm font-medium transition-colors backdrop-blur-sm">
                  View Details →
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* CCTV Modal */}
      {showCameraModal && selectedCamera && (
        <div className="fixed inset-0 z-[7000] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-blue-500/20">
                  <Video className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-800">
                    {selectedCamera === 'main' && 'Main Feeding Area'}
                    {selectedCamera === 'vehicle' && 'Vehicle Intrusion'}
                    {selectedCamera === 'entry' && 'Individual Entry'}
                    {selectedCamera === 'mobile' && 'Mobile Camera Stream'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {selectedCamera === 'main' && 'Livestock activity & feed area'}
                    {selectedCamera === 'vehicle' && 'Gate and perimeter monitoring'}
                    {selectedCamera === 'entry' && 'Staff/visitor access control'}
                    {selectedCamera === 'mobile' && 'Real-time feed from mobile device'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowCameraModal(false);
                  setSelectedCamera(null);
                }}
                className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <div className="flex-1 overflow-auto p-5">
              {/* If main camera is selected, show split view */}
              {(selectedCamera === 'main' || selectedCamera === 'main_2') ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-full">
                  {/* Left Column: Video Feed */}
                  <div className="space-y-4">
                    <div className="relative rounded-xl overflow-hidden border border-slate-200">
                      <video
                        ref={cctvVideoRef}
                        className="w-full max-h-[60vh] object-cover bg-slate-900"
                        autoPlay
                        muted
                        loop
                        src={selectedCamera === 'main_2' ? '/output_simple_2.mp4' : '/output_simple.webm'}
                      />
                      <div className="absolute bottom-4 left-4 text-white">
                        <p className="text-sm font-semibold">{selectedCamera === 'main_2' ? 'Main Feeding Area 2' : 'Main Feeding Area'}</p>
                        <p className="text-xs text-white/80">{currentTime.toLocaleTimeString()}</p>
                      </div>
                      <div className="absolute top-4 right-4">
                        <div className="px-2 py-1 rounded-lg bg-black/50 backdrop-blur-sm text-white text-xs">
                          HD 1080p
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {movementData?.huddle_events && movementData.huddle_events.length > 0 && (
                        <div className="p-4 rounded-xl bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-100">
                          <div className="flex items-start gap-3">
                            <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center flex-shrink-0">
                              <AlertTriangle className="w-4 h-4 text-amber-600" />
                            </div>
                            <div>
                              <p className="font-medium text-amber-800 text-sm">Huddle Alert</p>
                              <p className="text-xs text-amber-700 mt-1">
                                {movementData.huddle_events.length} huddle events detected
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                      <div className="p-4 rounded-xl bg-gradient-to-br from-blue-50 to-cyan-50 border border-blue-100">
                        <div className="flex items-start gap-3">
                          <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
                            <Clock className="w-4 h-4 text-blue-600" />
                          </div>
                          <div>
                            <p className="font-medium text-blue-800 text-sm">Video Time</p>
                            <p className="text-xs text-blue-700 mt-1">{currentVideoTime.toFixed(2)}s</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Analysis Results (Stats Visualization) */}
                  <div className="h-full max-h-[70vh] overflow-y-auto custom-scrollbar bg-slate-50 rounded-xl border border-slate-200 p-4">
                    <h4 className="font-bold text-slate-800 mb-3 flex items-center gap-2">
                      <Cpu className="w-4 h-4 text-purple-600" />
                      Movement Status
                    </h4>
                    {movementData ? (
                      <div className="space-y-4">
                        {/* Stationary Animals Section */}
                        {stationaryStats.total > 0 ? (
                          <div className="p-5 rounded-xl bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200">
                            {/* Header */}
                            <div className="flex items-start gap-3 mb-4">
                              <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center flex-shrink-0">
                                <AlertTriangle className="w-5 h-5 text-amber-600" />
                              </div>
                              <div className="flex-1">
                                <p className="font-semibold text-amber-900 text-base">Stationary Animals Detected</p>
                                <p className="text-xs text-amber-700 mt-1">
                                  {stationaryStats.total} of {stationaryStats.totalAnimals} animals not moving at current timestamp
                                </p>
                              </div>
                            </div>

                            {/* Key Statistics */}
                            <div className="grid grid-cols-2 gap-4 mb-4">
                              <div className="p-3 rounded-lg bg-white/60 border border-amber-200">
                                <p className="text-xs text-amber-600 mb-1">Stationary Rate</p>
                                <p className="text-2xl font-bold text-amber-800">{stationaryStats.percentage.toFixed(1)}%</p>
                              </div>
                              <div className="p-3 rounded-lg bg-white/60 border border-amber-200">
                                <p className="text-xs text-amber-600 mb-1">Total Stationary</p>
                                <p className="text-2xl font-bold text-amber-800">{stationaryStats.total}</p>
                              </div>
                            </div>

                            {/* Progress Bar */}
                            <div className="mb-4">
                              <div className="flex items-center justify-between text-xs text-amber-700 mb-2">
                                <span>Activity Status</span>
                                <span>{stationaryStats.totalAnimals - stationaryStats.total} active</span>
                              </div>
                              <div className="w-full h-3 bg-white/60 rounded-full overflow-hidden border border-amber-200">
                                <div
                                  className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-500"
                                  style={{ width: `${100 - stationaryStats.percentage}%` }}
                                />
                              </div>
                              <div className="flex items-center justify-between text-xs text-amber-600 mt-1">
                                <span>Active: {stationaryStats.totalAnimals - stationaryStats.total}</span>
                                <span>Stationary: {stationaryStats.total}</span>
                              </div>
                            </div>

                            {/* ID Range Distribution */}
                            {stationaryStats.idRanges.length > 0 && (
                              <div className="mb-4">
                                <p className="text-xs font-semibold text-amber-800 mb-2">Distribution by ID Range</p>
                                <div className="space-y-2">
                                  {stationaryStats.idRanges.slice(0, 5).map((range, idx) => (
                                    <div key={idx} className="flex items-center gap-2">
                                      <div className="flex-1">
                                        <div className="flex items-center justify-between text-xs mb-1">
                                          <span className="text-amber-700 font-medium">{range.range}</span>
                                          <span className="text-amber-600">{range.count} animals</span>
                                        </div>
                                        <div className="w-full h-2 bg-white/60 rounded-full overflow-hidden">
                                          <div
                                            className="h-full bg-gradient-to-r from-amber-400 to-orange-400 transition-all duration-300"
                                            style={{ width: `${(range.count / stationaryStats.total) * 100}%` }}
                                          />
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                  {stationaryStats.idRanges.length > 5 && (
                                    <p className="text-xs text-amber-600 text-center">
                                      +{stationaryStats.idRanges.length - 5} more range(s)
                                    </p>
                                  )}
                                </div>
                              </div>
                            )}

                            {/* Sample IDs */}
                            {stationaryStats.sampleIds.length > 0 && (
                              <div className="pt-3 border-t border-amber-200">
                                <p className="text-xs font-semibold text-amber-800 mb-2">Sample IDs (showing representative selection)</p>
                                <div className="flex flex-wrap gap-2">
                                  {stationaryStats.sampleIds.slice(0, 12).map((id) => (
                                    <span
                                      key={id}
                                      className="px-2 py-1 rounded-md bg-white/80 border border-amber-200 text-xs font-medium text-amber-700"
                                    >
                                      #{id}
                                    </span>
                                  ))}
                                  {stationaryStats.total > 12 && (
                                    <span className="px-2 py-1 rounded-md bg-white/80 border border-amber-200 text-xs font-medium text-amber-600">
                                      +{stationaryStats.total - 12} more
                                    </span>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="p-4 rounded-xl bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200">
                            <div className="flex items-start gap-3">
                              <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center flex-shrink-0">
                                <Activity className="w-4 h-4 text-emerald-600" />
                              </div>
                              <div>
                                <p className="font-medium text-emerald-800 text-sm">All Animals Active</p>
                                <p className="text-xs text-emerald-700 mt-1">
                                  No stationary animals detected at current timestamp
                                </p>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Movement Summary Bars */}
                        {movementSummary && (
                          <div className="space-y-2">
                            <h5 className="text-sm font-semibold text-slate-700">Movement Summary</h5>
                            <div className="grid grid-cols-1 gap-2">
                              {Object.entries(movementSummary).slice(0, 6).map(([id, data]: [string, any]) => (
                                <div
                                  key={id}
                                  className="p-3 rounded-lg bg-white border border-slate-200"
                                >
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-xs font-semibold text-slate-700">Animal #{id}</span>
                                    <span className={cn(
                                      "text-xs font-bold",
                                      data.percent_moving > 50 ? "text-emerald-600" : "text-amber-600"
                                    )}>
                                      {data.percent_moving}%
                                    </span>
                                  </div>
                                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                    <div
                                      className={cn(
                                        "h-full rounded-full transition-all",
                                        data.percent_moving > 50 ? "bg-emerald-500" : "bg-amber-500"
                                      )}
                                      style={{ width: `${data.percent_moving}%` }}
                                    />
                                  </div>
                                  <p className="text-[10px] text-slate-500 mt-1 text-right">
                                    {data.frames_moving}/{data.total_frames_tracked} frames active
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center h-40 text-slate-500">
                        <Loader2 className="w-6 h-6 animate-spin mb-2" />
                        <p>Loading analysis data...</p>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                /* Layout for other cameras (Vehicle, Entry, Mobile) */
                <div className="space-y-4">
                  {selectedCamera === 'mobile' ? (
                    <div className="h-[60vh] bg-slate-900 rounded-xl overflow-hidden">
                      <MobileStreamViewer onClose={() => {
                        setShowCameraModal(false);
                        setSelectedCamera(null);
                      }} />
                    </div>
                  ) : (
                    <div className="relative rounded-xl overflow-hidden border border-slate-200">
                      <video
                        ref={undefined}
                        className="w-full max-h-[60vh] object-cover bg-slate-900"
                        autoPlay
                        muted
                        loop
                        src={
                          selectedCamera === 'vehicle'
                            ? '/vehicle.mp4'
                            : '/ppe.mp4'
                        }
                      />
                      <div className="absolute bottom-4 left-4 text-white">
                        <p className="text-sm font-semibold">
                          {selectedCamera === 'vehicle' && 'Vehicle Intrusion'}
                          {selectedCamera === 'entry' && 'Individual Entry'}
                        </p>
                        <p className="text-xs text-white/80">{currentTime.toLocaleTimeString()}</p>
                      </div>
                      <div className="absolute top-4 right-4">
                        <div className="px-2 py-1 rounded-lg bg-black/50 backdrop-blur-sm text-white text-xs">
                          {selectedCamera === 'vehicle'
                            ? 'Motion Alert'
                            : 'Access Control'}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Task Modal */}
      {selectedTask && (
        <TaskModal
          key={selectedTask.id}
          task={selectedTask}
          isOpen={isModalOpen}
          onClose={closeModal}
          onSubmit={handleTaskSubmit}
        />
      )}
    </div>
  );
};

export default Dashboard;
