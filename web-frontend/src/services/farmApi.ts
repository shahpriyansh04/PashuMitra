import api, { aiApi, currentFarmerId } from './api';

export interface NearbyAlert {
  problem_reported: string;
  reported_date: string;
  severity: string;
  pincode: string;
  farm_type: string;
  distance_km: number;
  days_ago: number;
}

export interface FarmAlert {
  id: string;
  source: 'SOS' | 'DiseaseConcern' | 'CCTV';
  title: string;
  desc: string;
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  riskImpactScore: number;
  createdAt: string;
}

export interface ShedReading {
  shed: string;
  temperature: number;
  humidity: number;
  water_level: number;
  measured_at: string;
}

export interface FarmLog {
  _id: string;
  activity_type: string;
  description: string;
  value: string;
  entryDate: string;
  activity_json: Record<string, any>;
}

interface StoredFarmer {
  id: string;
  species: string;
  pincode: string;
}

function storedFarmer(): StoredFarmer | null {
  try {
    return JSON.parse(localStorage.getItem('farmer') || 'null');
  } catch {
    return null;
  }
}

const severityFromImpact = (impact: number): FarmAlert['severity'] =>
  impact >= 9 ? 'Critical' : impact >= 6 ? 'High' : impact >= 4 ? 'Medium' : 'Low';

const capitalize = (value: string) => (value.charAt(0).toUpperCase() + value.slice(1).toLowerCase()) as FarmAlert['severity'];

/** Disease reports within 7 km, last 30 days, same animals */
export async function getNearbyAlerts(): Promise<NearbyAlert[]> {
  const farmer = storedFarmer();
  if (!farmer?.pincode) return [];
  const records = (await api.get('/sosdiseasealerts/get-all')).data.data || [];
  const { data } = await aiApi.post('/nearby_alerts', {
    current_farmer: { user_id: farmer.id, farm_type: farmer.species, pincode: farmer.pincode },
    db_records: records,
  });
  return data.data.alerts;
}

/** Everything that needs the farmer's attention: cameras, own concerns and nearby disease */
export async function getFarmAlerts(): Promise<FarmAlert[]> {
  const [cameras, concerns, nearby] = await Promise.allSettled([
    api.get('/cctvalert/get-all'),
    api.get('/diseaseconcern/get-all'),
    getNearbyAlerts(),
  ]);
  if ([cameras, concerns, nearby].every((result) => result.status === 'rejected')) {
    throw (cameras as PromiseRejectedResult).reason;
  }
  const list = (result: PromiseSettledResult<any>) => (result.status === 'fulfilled' ? result.value.data?.data || [] : []);

  const alerts: FarmAlert[] = [
    ...list(cameras).map((item: any) => ({
      id: item._id, source: 'CCTV' as const, title: item.alertType || 'Camera alert', desc: item.alertDesc || '',
      severity: severityFromImpact(Number(item.riskImpactScore) || 0), riskImpactScore: Number(item.riskImpactScore) || 0, createdAt: item.createdAt,
    })),
    ...list(concerns).map((item: any) => ({
      id: item._id, source: 'DiseaseConcern' as const, title: item.category || 'Disease concern', desc: item.notes || '',
      severity: item.severity ? capitalize(item.severity) : severityFromImpact(Number(item.riskImpactScore) || 0),
      riskImpactScore: Number(item.riskImpactScore) || 0, createdAt: item.createdAt,
    })),
    ...(nearby.status === 'fulfilled' ? nearby.value : []).map((item, index) => ({
      id: `near-${item.pincode}-${item.reported_date}-${index}`, source: 'SOS' as const, title: item.problem_reported,
      desc: `Reported ${item.distance_km} km away (${item.pincode})`, severity: capitalize(item.severity),
      riskImpactScore: { critical: 8, high: 5, medium: 3 }[item.severity] || 1, createdAt: item.reported_date,
    })),
  ];
  return alerts.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
}

export async function getShedReadings(): Promise<ShedReading[]> {
  return (await api.get('/sensor/my-sheds')).data.data;
}

export async function getFarmLogs(): Promise<FarmLog[]> {
  return (await api.get(`/activity/get-by-farmer/${currentFarmerId()}`)).data.data || [];
}

/** Recent entries that broke a biosecurity rule, in words */
export function findBreaches(logs: FarmLog[], days = 14): string[] {
  const since = Date.now() - days * 24 * 60 * 60 * 1000;
  const when = (log: FarmLog) => new Date(log.entryDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  return logs
    .filter((log) => new Date(log.entryDate).getTime() >= since)
    .flatMap((log) => {
      const data = log.activity_json || {};
      if (log.activity_type === 'visitor_entry') {
        const missing = [data.ppe_used === 'no' && 'protective wear', data.footbath_used === 'no' && 'the footbath'].filter(Boolean);
        return missing.length ? [`${data.visitor_name || 'A visitor'} entered without ${missing.join(' and ')} (${when(log)})`] : [];
      }
      if (log.activity_type === 'vehicle_entry' && data.vehicle_disinfected === 'no') {
        return [`Vehicle ${data.vehicle_number || ''} was not disinfected (${when(log)})`];
      }
      if (['footbath_disinfection', 'shed_disinfection'].includes(log.activity_type) && data.status === 'no') {
        return [`${log.activity_type === 'footbath_disinfection' ? 'Footbath' : 'Shed'} was not disinfected (${when(log)})`];
      }
      return [];
    });
}
