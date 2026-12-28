import { useCallback, useEffect, useState } from 'react';
import { mockSheds } from '../data/mockData';
import api, { errorMessage } from '../services/api';
import { FarmLog, findBreaches, getFarmLogs, getShedReadings } from '../services/farmApi';
import { DiseaseRisk, Shed } from '../types';

export interface Weather {
  location: string;
  region: string;
  country: string;
  temperature_c: number;
  temperature_f: number;
  condition: string;
  humidity: number;
  wind_kph: number;
  pressure_mb: number;
  precip_mm: number;
  uv_index: number;
  visibility_km: number;
  icon: string;
}

export interface WeatherReport {
  farmer_profile: { pincode?: string };
  weather: Weather;
  last_updated: string;
  demo?: boolean;
}

const isoDay = (daysAgo: number) => {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return date.toLocaleDateString('en-CA');
};

function toShed(reading: { shed: string; temperature: number; humidity: number; water_level: number; measured_at: string }, index: number): Shed {
  const critical = reading.temperature > 35 || reading.humidity > 80 || reading.water_level < 40;
  const warning = reading.temperature > 32 || reading.humidity > 75 || reading.water_level < 60;
  return {
    id: reading.shed,
    shedCode: reading.shed.replace(/_/g, ' ').toUpperCase(),
    farmerId: '',
    location: `Reading ${index + 1}, ${reading.measured_at}`,
    status: critical ? 'critical' : warning ? 'warning' : 'healthy',
    sensorData: { temperature: reading.temperature, humidity: reading.humidity, waterIntake: reading.water_level },
    lastUpdated: reading.measured_at,
  };
}

/** Everything the dashboard shows apart from the checklist and alerts */
export function useDashboardData() {
  const [weather, setWeather] = useState<WeatherReport | null>(null);
  const [weatherError, setWeatherError] = useState('');
  const [sheds, setSheds] = useState<Shed[]>(mockSheds);
  const [hasSensors, setHasSensors] = useState(false);
  const [logs, setLogs] = useState<FarmLog[]>([]);
  const [risk, setRisk] = useState<DiseaseRisk | null>(null);
  const [riskError, setRiskError] = useState('');

  const reloadLogs = useCallback(async () => {
    const latest = await getFarmLogs().catch(() => [] as FarmLog[]);
    setLogs(latest);
    return latest;
  }, []);

  useEffect(() => {
    api.get('/activity/weather')
      .then(({ data }) => setWeather(data.data))
      .catch((error) => setWeatherError(errorMessage(error, 'The weather could not be loaded.')));

    getShedReadings()
      .then((readings) => {
        if (!readings.length) return;
        setSheds(readings.map(toShed));
        setHasSensors(true);
      })
      .catch(() => { /* the sample readings stay, marked as sample */ });

    Promise.all([
      api.post('/activity/expert-system', { start_date: isoDay(2), end_date: isoDay(0), scores_only: true }),
      reloadLogs(),
    ])
      .then(([response, latest]) => {
        const analysis = response.data.data.disease_risk_analysis;
        const top = analysis.diseases_at_risk[0];
        setRisk({
          id: 'current',
          status: top ? 'at_risk' : 'safe',
          diseaseName: top && `${top.disease_name}, score ${Math.round(top.score)}%`,
          issues: analysis.detailed_reasons,
          biosecurityBreaches: findBreaches(latest),
          lastUpdated: new Date().toISOString(),
        });
      })
      .catch((error) => setRiskError(errorMessage(error, 'The disease risk could not be calculated.')));
  }, [reloadLogs]);

  return { weather, weatherError, sheds, hasSensors, logs, reloadLogs, risk, riskError };
}
