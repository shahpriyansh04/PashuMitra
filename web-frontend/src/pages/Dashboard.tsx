import { ArrowRight, Check, Clock, Loader2, MapPin, Smartphone } from 'lucide-react';
import { FormEvent, ReactNode, useState, useEffect } from 'react';
import toast, { Toaster } from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { mockTasks } from '../data/mockData';
import api, { errorMessage } from '../services/api';
import { useFarmAlerts } from '../hooks/useFarmAlerts';
import { useDashboardData } from '../hooks/useDashboardData';
import { CameraDialog, CameraId } from '../components/dashboard/CameraDialog';
import { FarmLogStrip } from '../components/dashboard/FarmLogStrip';
import { MissingClip } from '../components/dashboard/MissingClip';
import { RiskPanel } from '../components/dashboard/RiskPanel';
import { SensorPanel } from '../components/dashboard/SensorPanel';
import { DemoBadge } from '../components/shared/DemoBadge';
import { Notice } from '../components/shared/Notice';
import { SeverityIcon } from '../components/shared/SeverityIcon';
import { TaskModal } from '../components/ui/task-modal';
import { cn } from '../lib/utils';
import { Task } from '../types';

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

const Stat = ({ label, value, note }: { label: string; value: ReactNode; note?: string }) => (
  <div className="flex flex-wrap items-baseline gap-x-2">
    <dt className="order-2 text-[15px] text-stone">{label}</dt>
    <dd className="order-1 font-display text-[22px] font-medium leading-tight">{value}</dd>
    {note && <dd className="order-3 text-[15px]">{note}</dd>}
  </div>
);

const Dashboard = () => {
  const { farmer } = useAuth();
  const { alerts, isLoading: isLoadingAlerts, error: alertsError } = useFarmAlerts();
  const { weather: apiWeatherData, weatherError, sheds, hasSensors, logs, logsState, reloadLogs, signsByDay, signsError, risk, riskError } = useDashboardData();
  const [selectedShedId, setSelectedShedId] = useState<string | null>(null);
  const selectedShed = sheds.find((shed) => shed.id === selectedShedId) || sheds[0];
  const [visitorEntry, setVisitorEntry] = useState({ name: '', purpose: '', vehicle: '' });
  const [showVisitorForm, setShowVisitorForm] = useState(false);
  const [tasks, setTasks] = useState(mockTasks);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoadingChecklist, setIsLoadingChecklist] = useState(false);
  const [openCamera, setOpenCamera] = useState<CameraId | null>(null);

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
            completed: task.taskType ? completedActivities.includes(getActivityType(task.taskType)) : false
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

  const currentWeather = {
    temperature: apiWeatherData?.weather.temperature_c ?? 0,
    humidity: apiWeatherData?.weather.humidity ?? 0,
    rainfall: apiWeatherData?.weather.precip_mm ?? 0,
  };
  const visits = logs.filter((log) => log.activity_type === 'visitor_entry' || log.activity_type === 'vehicle_entry').slice(0, 3);
  const healthySheds = sheds.filter((s) => s.status === 'healthy').length;
  const totalSheds = sheds.length;

  const handleTaskClick = (task: Task) => {
    // Only allow clicking on incomplete tasks
    if (task.completed) {
      toast.success('This task has already been completed today!');
      return;
    }
    setSelectedTask(task);
    setIsModalOpen(true);
  };

  // Build activity_json from form data
  const buildActivityJson = (taskType: string, formData: any): any => {
    const today = new Date().toLocaleDateString('en-CA');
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
          date: today,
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
          defect_noticed: formData.defect_noticed === 'yes',
          date: today,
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
      await Promise.all([fetchDailyChecklist(), reloadLogs()]);

      // Close modal
      setIsModalOpen(false);
      setSelectedTask(null);
    } catch (error: any) {
      console.error('Error submitting task:', error);
      toast.error(errorMessage(error, 'Failed to submit task'), { id: 'task-submit' });
    }
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedTask(null);
  };

  const handleVisitorSave = async (event: FormEvent) => {
    event.preventDefault();
    const now = new Date();
    const visit = { purpose: visitorEntry.purpose, entry_date: now.toLocaleDateString('en-CA'), entry_time: now.toTimeString().slice(0, 5) };
    try {
      await api.post('/activity/create', {
        activity_type: visitorEntry.vehicle ? 'vehicle_entry' : 'visitor_entry',
        activity_json: visitorEntry.vehicle
          ? { ...visit, vehicle_number: visitorEntry.vehicle, driver_name: visitorEntry.name }
          : { ...visit, visitor_name: visitorEntry.name },
        entryTime: visit.entry_time,
      });
      toast.success('Entry saved');
      setVisitorEntry({ name: '', purpose: '', vehicle: '' });
      setShowVisitorForm(false);
      await reloadLogs();
    } catch (error) {
      toast.error(errorMessage(error, 'The entry could not be saved.'));
    }
  };

  const weather = apiWeatherData?.weather;
  const weatherFacts = weather
    ? [
        ['Condition', weather.condition],
        ['Wind Speed', `${weather.wind_kph} km/h`],
        ['Pressure', `${weather.pressure_mb} mb`],
        ['UV Index', weather.uv_index],
        ['Visibility', `${weather.visibility_km} km`],
        ['Precipitation', `${weather.precip_mm || 0} mm`],
        ['Temperature', `${weather.temperature_c}°C / ${weather.temperature_f}°F`],
        ['Last Updated', apiWeatherData?.last_updated
          ? new Date(apiWeatherData.last_updated).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
          : 'N/A'],
      ]
    : [];

  const feeds: Array<{ id: CameraId; title: string; subtitle: string; badge: string; src?: string; wide?: boolean }> = [
    { id: 'main', title: 'Main Feeding Area', subtitle: currentTime.toLocaleTimeString(), badge: 'HD 1080p', src: '/videos/main-feeding-area.mp4' },
    { id: 'vehicle', title: 'Vehicle Intrusion', subtitle: 'Gate & perimeter watch', badge: 'Motion Alert' },
    { id: 'entry', title: 'Individual Entry', subtitle: 'Staff & visitor tracking', badge: 'Access Control' },
    { id: 'mobile', title: 'Mobile Camera', subtitle: 'Connect device', badge: 'Remote Stream' },
    { id: 'main_2', title: 'Main Feeding Area 2', subtitle: currentTime.toLocaleTimeString(), badge: 'HD 1080p', wide: true },
  ];

  const completedTasks = tasks.filter((task) => task.completed).length;
  const left = 'min-w-0 border-b border-rule lg:border-r';
  const right = 'min-w-0 border-b border-rule py-6 lg:pl-8';

  return (
    <div>
      <Toaster position="top-right" containerStyle={{ zIndex: 7200, top: 76 }} toastOptions={{ style: { borderRadius: 0, border: '1px solid #20242C', color: '#20242C' } }} />

      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2 py-4">
        <div className="flex flex-wrap items-baseline gap-x-[18px]">
          <h1 className="break-words font-display text-[28px] font-medium leading-[1.2] tracking-[-0.01em]">Welcome back, {farmer?.name || 'Farmer'}</h1>
          <p className="text-stone">Here's what's happening with your farm today</p>
        </div>
        <div className="flex items-center gap-5 text-stone">
          <span className="flex items-center gap-1.5">
            <MapPin className="h-4 w-4" aria-hidden />
            {apiWeatherData?.farmer_profile?.pincode || farmer?.pincode || '-'}
          </span>
          <span className="flex items-center gap-1.5">
            <Clock className="h-4 w-4" aria-hidden />
            {currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
      </div>

      {/* Farm figures and weather */}
      <div className="grid items-center gap-x-6 gap-y-4 border-t border-rule py-3.5 lg:grid-cols-[fit-content(50%)_minmax(0,1fr)]">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-2 sm:flex sm:flex-wrap">
          <Stat label="Total Sheds" value={totalSheds} note={`${healthySheds} healthy`} />
          <Stat label="Temperature" value={`${currentWeather.temperature}°C`} />
          <Stat label="Humidity" value={`${currentWeather.humidity}%`} />
          <Stat label="Rainfall" value={`${currentWeather.rainfall} mm`} />
        </dl>
        {weather && (
          <div className="border-rule text-[15px] max-lg:border-t max-lg:pt-3 lg:border-l lg:pl-[22px]">
            <div className="flex flex-wrap items-center gap-x-2.5">
              <h2 className="font-semibold">Current Weather</h2>
              <p className="text-stone">{weather.location}, {weather.region}, {weather.country}</p>
              {weather.icon && <img src={`https:${weather.icon}`} alt={weather.condition} className="h-7 w-7" />}
            </div>
            <dl className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5">
              {weatherFacts.map(([label, value]) => (
                <div key={label} className="flex gap-1.5">
                  <dt className="text-stone">{label}</dt>
                  <dd className="font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>
      {weatherError && <div className="pb-3"><Notice>{weatherError}</Notice></div>}
      {apiWeatherData?.demo && (
        <div className="pb-3.5"><DemoBadge>Demo: sample weather for the season. Add a WeatherAPI key in Settings for real data.</DemoBadge></div>
      )}

      <FarmLogStrip logs={logs} state={logsState} signsByDay={signsByDay} signsError={signsError} hasWarning={risk?.status === 'at_risk'} />

      <div className="grid border-t border-rule lg:grid-cols-[minmax(0,1.92fr)_minmax(0,1fr)] lg:grid-rows-[auto_auto_auto_1fr]">
        {/* Disease Risk */}
        <section className={left}>
          {riskError ? (
            <div className="py-6 lg:pr-8"><Notice>{riskError}</Notice></div>
          ) : risk ? (
            <div className="h-full lg:pr-8"><RiskPanel diseaseRisk={risk} signsByDay={signsByDay} /></div>
          ) : (
            <div className="py-6">
              <h2 className="font-semibold">Disease Risk Status</h2>
              <p className="mt-2 text-stone">Checking the logs of the last 3 days...</p>
            </div>
          )}
        </section>

        {/* Critical Alerts */}
        <section className={right}>
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="section-title">Critical Alerts</h2>
            <span className="text-stone">
              {alerts.filter((alert) => alert.severity === 'Critical' || alert.severity === 'High').length} critical
            </span>
          </div>
          {alerts.length === 0 && (
            <p className={cn('mt-3', alertsError ? 'text-brick' : 'text-stone')}>{alertsError || (isLoadingAlerts ? 'Loading alerts...' : 'No alerts')}</p>
          )}
          <ul className="mt-1.5">
            {alerts.slice(0, 4).map((alert) => (
              <li key={alert.id} className="flex items-start gap-3 border-t border-rule py-[11px] leading-[1.35] first:border-t-0">
                <SeverityIcon severity={alert.severity} />
                <div className="min-w-0">
                  <p className="break-words">{alert.title}: {alert.desc}</p>
                  <p className="mt-0.5 text-stone">{new Date(alert.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* IoT Sensor Analytics */}
        <section className={cn(left, 'py-6 lg:pr-8')}>
          <SensorPanel sheds={sheds} selectedShed={selectedShed} hasSensors={hasSensors} onSelect={setSelectedShedId} />
        </section>

        {/* Today's Tasks */}
        <section className={right}>
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="section-title">Today's Tasks</h2>
            <span className="text-stone">{completedTasks}/{tasks.length} completed</span>
          </div>
          <div aria-hidden className="mt-3 h-[3px] bg-rule">
            <div style={{ width: `${(completedTasks / tasks.length) * 100}%` }} className="h-full bg-ink transition-[width] duration-200" />
          </div>
          {isLoadingChecklist ? (
            <p className="flex items-center gap-2.5 py-6 text-stone">
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
              Loading checklist...
            </p>
          ) : (
            <ul>
              {tasks.map((task) => (
                <li key={task.id} className="border-t border-rule first:border-t-0">
                  <button onClick={() => handleTaskClick(task)} className="group flex w-full items-start gap-3 py-2.5 text-left">
                    <span className={cn('mt-0.5 grid h-[18px] w-[18px] flex-none place-items-center border-[1.5px]', task.completed ? 'border-ink bg-ink text-white' : 'border-stone group-hover:border-brick')}>
                      {task.completed && <Check className="h-3.5 w-3.5" strokeWidth={3} aria-label="Done" />}
                    </span>
                    <span className="min-w-0 leading-snug">
                      <span className={cn('block', !task.completed && 'font-medium group-hover:text-brick')}>{task.title}</span>
                      <span className="block text-sm text-stone">{task.description}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* CCTV Monitoring */}
        <section className={cn(left, 'py-6 lg:row-span-2 lg:border-b-0 lg:pr-8')}>
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <h2 className="section-title">CCTV Monitoring</h2>
              <p className="mt-0.5 text-stone">Click a feed for details</p>
            </div>
            <span className="font-semibold text-brick">LIVE</span>
          </div>
          <div className="mt-3"><DemoBadge>Recorded clips, not a live feed. Movement results come from our detector's run on them.</DemoBadge></div>

          <div className="mt-4 grid gap-5 md:grid-cols-2">
            {feeds.map((feed) => (
              <button
                key={feed.id}
                onClick={() => setOpenCamera(feed.id)}
                className={cn('group flex flex-col border border-rule text-left transition-colors hover:border-ink', feed.wide && 'md:col-span-2')}
              >
                <span className="block h-48 w-full overflow-hidden">
                  {feed.id === 'mobile' ? (
                    <span className="flex h-full flex-col items-center justify-center gap-2 bg-[#F2F3F4] font-medium text-ink">
                      <Smartphone className="h-7 w-7" strokeWidth={1.5} aria-hidden />
                      Connect Mobile Camera
                    </span>
                  ) : feed.src ? (
                    <video className="h-full w-full object-cover" autoPlay muted loop playsInline src={feed.src} />
                  ) : (
                    <MissingClip />
                  )}
                </span>
                <span className="flex w-full flex-wrap items-baseline justify-between gap-x-4 border-t border-rule px-3 py-2">
                  <span className="font-semibold group-hover:text-brick">{feed.title}</span>
                  <span className="text-sm text-stone">{feed.badge}</span>
                  <span className="w-full text-sm text-stone">{feed.subtitle}</span>
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Smart Suggestion */}
        <section className={right}>
          <h2 className="section-title">Smart Suggestion</h2>
          <p className="mb-3 mt-3 max-w-[60ch] leading-relaxed">
            Two birds show reduced motion. Recommend checking feed area for crowding and ensuring adequate water supply.
          </p>
          <DemoBadge>Example from the recorded clip</DemoBadge>
          <div className="mt-4">
            <button onClick={() => setOpenCamera('main')} className="btn-outline">
              View Details <ArrowRight className="h-[18px] w-[18px]" aria-hidden />
            </button>
          </div>
        </section>

        {/* Activity Logs */}
        <section className="min-w-0 py-6 lg:pl-8">
          <h2 className="section-title">Activity Logs</h2>
          <p className="mt-0.5 text-stone">Movement and visitor tracking</p>

          <ul className="mt-3 border-b border-rule">
            {visits.length === 0 && <li className="border-t border-rule py-3 text-stone">No visits logged yet</li>}
            {visits.map(({ _id, entryDate, activity_type, activity_json }) => {
              const name = activity_json.visitor_name || activity_json.driver_name || activity_json.vehicle_number;
              return (
                <li key={_id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 border-t border-rule py-2.5 leading-snug">
                  <span className="break-words font-semibold">{name}</span>
                  <span className="text-right text-stone">
                    {new Date(entryDate).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <span className="min-w-0 break-words">
                    {activity_json.purpose}
                    {activity_json.vehicle_number && activity_json.vehicle_number !== name && <span className="block text-stone">{activity_json.vehicle_number}</span>}
                    {activity_json.footbath_used === 'yes' && (
                      <span className="flex items-center gap-1 text-leaf"><Check className="h-4 w-4" aria-hidden />Footbath used</span>
                    )}
                  </span>
                  <span className="text-right text-stone">{activity_type === 'vehicle_entry' ? 'Vehicle' : 'Visitor'}</span>
                </li>
              );
            })}
          </ul>

          {showVisitorForm ? (
            <form onSubmit={handleVisitorSave} className="mt-5 border border-ink p-4">
              <h3 className="mb-3 font-semibold">Log New Visitor</h3>
              <div className="grid gap-3">
                <input
                  type="text"
                  required
                  value={visitorEntry.name}
                  onChange={(e) => setVisitorEntry({ ...visitorEntry, name: e.target.value })}
                  placeholder="Visitor Name"
                  aria-label="Visitor Name"
                  className="field"
                />
                <input
                  type="text"
                  value={visitorEntry.purpose}
                  onChange={(e) => setVisitorEntry({ ...visitorEntry, purpose: e.target.value })}
                  placeholder="Purpose of Visit"
                  aria-label="Purpose of Visit"
                  className="field"
                />
                <input
                  type="text"
                  value={visitorEntry.vehicle}
                  onChange={(e) => setVisitorEntry({ ...visitorEntry, vehicle: e.target.value })}
                  placeholder="Vehicle Number (Optional)"
                  aria-label="Vehicle Number (Optional)"
                  className="field"
                />
              </div>
              <div className="mt-4 flex gap-3">
                <button type="submit" className="btn-primary">Save Entry</button>
                <button type="button" onClick={() => setShowVisitorForm(false)} className="btn-outline">Cancel</button>
              </div>
            </form>
          ) : (
            <button onClick={() => setShowVisitorForm(true)} className="btn-outline mt-5">+ Add Visitor Entry</button>
          )}
        </section>
      </div>

      {openCamera && <CameraDialog camera={openCamera} currentTime={currentTime} onClose={() => setOpenCamera(null)} />}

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
