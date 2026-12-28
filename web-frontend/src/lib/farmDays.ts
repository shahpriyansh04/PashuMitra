import { FarmLog } from '../services/farmApi';

export interface FarmDay {
  iso: string;
  date: Date;
  logs: FarmLog[];
}

/** Local date as YYYY-MM-DD */
export const isoDay = (daysAgo: number) => {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return date.toLocaleDateString('en-CA');
};

const EXPERT_TYPES = ['mortality', 'morbidity', 'egg_production', 'disease_report'];

/** The day an entry belongs to. Entries without a date of their own follow the rule the expert system uses. */
function dayOf(log: FarmLog): string {
  const own = log.activity_json?.date || log.activity_json?.entry_date;
  if (own) return String(own).slice(0, 10);
  if (!log.entryDate) return '';
  return EXPERT_TYPES.includes(log.activity_type)
    ? new Date(log.entryDate).toISOString().slice(0, 10)
    : new Date(log.entryDate).toLocaleDateString('en-CA');
}

/** The last days with their logs, oldest first, today last */
export function lastDays(logs: FarmLog[], days = 14): FarmDay[] {
  return Array.from({ length: days }, (_, index) => {
    const iso = isoDay(days - 1 - index);
    return { iso, date: new Date(`${iso}T12:00:00`), logs: logs.filter((log) => dayOf(log) === iso).sort((a, b) => rank(a) - rank(b)) };
  });
}

/** Health entries come first, because a day's cell has room for one */
const rank = (log: FarmLog) => {
  const place = ['disease_report', 'morbidity', 'mortality', 'egg_production'].indexOf(log.activity_type);
  return place === -1 ? 9 : place;
};

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** A log entry in a few words, from its own fields */
export function describeLog(log: FarmLog): string {
  const data = log.activity_json || {};
  const text = () => {
    switch (log.activity_type) {
      case 'morbidity':
        return Array.isArray(data.morbidity_reported) && data.morbidity_reported.length ? data.morbidity_reported.join(', ') : 'Morbidity log';
      case 'mortality':
        return Number(data.count) === 1 ? '1 death' : `${Number(data.count) || 'No'} deaths`;
      case 'egg_production':
        return `Eggs ${data.count_status || 'logged'}${data.defect_noticed === true || data.defect_noticed === 'yes' ? ', defects' : ''}`;
      case 'disease_report':
        return `${data.disease_name || 'Disease'} reported`;
      case 'feed_check':
        return data.feed_consumed_percent !== undefined ? `Feed ${data.feed_consumed_percent}% eaten` : 'Feed check';
      case 'vaccination':
        return data.vaccination_name ? `Vaccine: ${data.vaccination_name}` : 'Vaccination';
      case 'visitor_entry':
        return `${data.visitor_name || 'Visitor'} visited`;
      case 'vehicle_entry':
        return `Vehicle ${data.vehicle_number || 'entry'}`;
      case 'footbath_disinfection':
        return data.status === 'no' ? 'Footbath not disinfected' : 'Footbath disinfected';
      case 'shed_disinfection':
        return data.status === 'no' ? 'Shed not disinfected' : 'Shed disinfected';
      case 'water_disinfection':
        return data.chlorine_added === 'no' ? 'Water not chlorinated' : 'Water disinfected';
      case 'waste_disposal':
        return `${data.waste_type || 'Waste'} disposed`.replace(/_/g, ' ');
      case 'inventory_log':
        return `Bought ${data.name_of_product || 'supplies'}`;
      case 'general_note':
        return data.note || log.description || 'Note';
      default:
        return log.description || log.activity_type.replace(/_/g, ' ');
    }
  };
  return capitalize(String(text()));
}

/** What a sign is about, without the measured value, so that the same sign can be found on another day */
const signKind = (sign: string) => (sign.includes("'") ? sign : sign.replace(/( to| by)? ?[\d:(].*$/, ''));

/** The recent days on which the expert system finds this sign in that day's entries alone */
export function daysOfSign(sign: string, signsByDay: Record<string, DaySigns>, days: string[]): string[] {
  const kind = signKind(sign);
  return days.filter((day) => signsByDay[day]?.all.some((other) => signKind(other) === kind));
}

export interface DaySigns {
  /** Best matching disease for that day, empty when the day looks healthy */
  disease: string;
  /** Signs of that disease: what the tally marks count */
  signs: string[];
  /** Signs of every disease at risk that day */
  all: string[];
}

const SIGN_SOURCES: Array<[RegExp, string]> = [
  [/^(Clinical sign|Eye symptom)/, 'Morbidity log or microphone'],
  [/mortality|escalation/i, 'Mortality log'],
  [/^Egg/, 'Egg Production log'],
  [/humidity|temperature|^Water/i, 'Shed sensor'],
  [/huddling/, 'Camera'],
];

/** Where the expert system takes a sign from */
export const sourceOfSign = (sign: string) => SIGN_SOURCES.find(([pattern]) => pattern.test(sign))?.[1] || 'Farm logs';
