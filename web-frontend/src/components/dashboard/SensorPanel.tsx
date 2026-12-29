import { AlertOctagon, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { cn } from '../../lib/utils';
import { Shed } from '../../types';
import { DemoBadge } from '../shared/DemoBadge';

type Status = 'healthy' | 'warning' | 'critical';

const STATUS_COLOR: Record<Status, string> = { healthy: 'text-leaf', warning: 'text-ochre', critical: 'text-brick' };
const STATUS_ICON = { healthy: CheckCircle2, warning: AlertTriangle, critical: AlertOctagon };

const getTemperatureStatus = (temp: number): Status => {
  if (temp < 20 || temp > 35) return 'critical';
  if (temp < 22 || temp > 32) return 'warning';
  return 'healthy';
};

const getHumidityStatus = (humidity: number): Status => {
  if (humidity < 40 || humidity > 80) return 'critical';
  if (humidity < 45 || humidity > 75) return 'warning';
  return 'healthy';
};

const getWaterIntakeStatus = (waterIntake: number): Status => {
  // Assuming normal water intake is 80-150L per day
  if (waterIntake < 50) return 'critical';
  if (waterIntake < 70 || waterIntake > 160) return 'warning';
  return 'healthy';
};

interface ReadingProps {
  label: string;
  value: number;
  unit: string;
  status: Status;
  hint: string;
  /** Ends of the scale and of the normal range drawn on it */
  scale: [number, number];
  normal: [number, number];
}

const Reading = ({ label, value, unit, status, hint, scale: [low, high], normal: [from, to] }: ReadingProps) => {
  const place = (x: number) => Math.min(100, Math.max(0, ((x - low) / (high - low)) * 100));
  const color = status === 'healthy' ? 'text-ink' : STATUS_COLOR[status];
  return (
    <div>
      <p className="text-stone">{label}</p>
      <p className={cn('font-display text-[29px] font-medium leading-[1.2]', color)}>
        {value}<span className="text-[0.65em]">{unit}</span>
        {status !== 'healthy' && <span className="sr-only"> {status}</span>}
      </p>
      <div aria-hidden className={cn('relative my-[9px] h-1.5 bg-rule', color)}>
        <span className="absolute inset-y-0 bg-ink/40" style={{ left: `${place(from)}%`, width: `${place(to) - place(from)}%` }} />
        <span className="absolute -top-1 h-3.5 w-1 -translate-x-1/2 bg-current shadow-[0_0_0_2px_#fff]" style={{ left: `${place(value)}%` }} />
      </div>
      <p className="text-stone">{hint}</p>
    </div>
  );
};

interface SensorPanelProps {
  sheds: Shed[];
  selectedShed: Shed;
  hasSensors: boolean;
  onSelect: (id: string) => void;
}

export const SensorPanel = ({ sheds, selectedShed, hasSensors, onSelect }: SensorPanelProps) => {
  const { temperature, humidity, waterIntake } = selectedShed.sensorData;
  const waterUnit = hasSensors ? '%' : 'L';

  return (
    <>
      <div className="flex items-baseline justify-between gap-4">
        <div>
          <h2 className="section-title">IoT Sensor Analytics</h2>
          <p className="mt-0.5 text-stone">Real-time shed environment monitoring</p>
        </div>
        <span className="text-stone">Live</span>
      </div>

      {!hasSensors && <div className="mt-3"><DemoBadge>Sample readings: no sensors are connected to this farm</DemoBadge></div>}

      <div className="mt-3 grid gap-x-8 gap-y-6 md:grid-cols-[276px_1fr] lg:max-xl:grid-cols-1">
        <ul>
          {sheds.map((shed) => {
            const isSelected = selectedShed.id === shed.id;
            const Icon = STATUS_ICON[shed.status as Status];
            return (
              <li key={shed.id} className={cn('border-t border-rule last:border-b', isSelected && 'border-y-[1.5px] !border-ink')}>
                <button onClick={() => onSelect(shed.id)} aria-pressed={isSelected} className="flex min-h-[44px] w-full items-center justify-between gap-3 py-2 text-left transition-colors hover:text-brick">
                  <span className="min-w-0 leading-snug">
                    <span className="font-semibold">{shed.shedCode}</span>
                    <span className="block break-words text-sm text-stone">{shed.location}</span>
                  </span>
                  <span className={cn('flex flex-none items-center gap-1.5 font-semibold capitalize', STATUS_COLOR[shed.status as Status])}>
                    <Icon className="h-[17px] w-[17px]" aria-hidden />
                    {shed.status}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <div className="grid content-start gap-x-6 gap-y-6 pt-1 sm:grid-cols-3">
          <Reading label="Temperature" value={temperature} unit="°C" status={getTemperatureStatus(temperature)} hint="Optimal: 20-32°C" scale={[10, 40]} normal={[20, 32]} />
          <Reading label="Humidity" value={humidity} unit="%" status={getHumidityStatus(humidity)} hint="Optimal: 45-75%" scale={[20, 100]} normal={[45, 75]} />
          <Reading
            label="Water Intake"
            value={waterIntake}
            unit={` ${waterUnit}`}
            status={getWaterIntakeStatus(waterIntake)}
            hint={hasSensors ? 'Tank level' : 'Daily: 80-150L normal'}
            scale={hasSensors ? [0, 100] : [40, 170]}
            normal={hasSensors ? [70, 100] : [80, 150]}
          />
        </div>
      </div>

      {selectedShed.status !== 'healthy' && (
        <div className={cn('mt-4 flex items-start gap-2.5 leading-snug', STATUS_COLOR[selectedShed.status as Status])}>
          <AlertTriangle className="mt-0.5 h-[18px] w-[18px] flex-none" aria-hidden />
          <p className="max-w-[75ch]">
            <span className="font-semibold">Sensor Alert: </span>
            {selectedShed.status === 'critical'
              ? `Critical conditions detected in ${selectedShed.shedCode}. Temperature: ${temperature}°C, Humidity: ${humidity}%, Water Intake: ${waterIntake}${waterUnit}. Immediate attention required.`
              : `Warning: ${selectedShed.shedCode} shows abnormal sensor readings. Please check environmental conditions and water supply.`}
          </p>
        </div>
      )}
    </>
  );
};
