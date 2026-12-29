/**
 * Demo mode: what the app answers when no Gemini key is available.
 *
 * Text the farmer typed or spoke is read with keyword rules, so the result
 * depends on the real input. Images cannot be read without a model: they get a
 * fixed sample. Every result has the same shape as the Gemini path.
 */
const { calculateMetricsFromActivityJson } = require('./activityMetrics');

const pad = (n) => String(n).padStart(2, '0');
const isoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const firstMatch = (text, regex) => (text.match(regex) || [])[1]?.trim() || null;

const SYMPTOMS = [
  'blue comb', 'purple comb', 'swollen head', 'twisted neck', 'greenish diarrhea', 'green droppings',
  'bloody diarrhea', 'bloody droppings', 'watery droppings', 'loose stools', 'diarrhea', 'nasal discharge', 'runny nose',
  'eye discharge', 'coughing', 'sneezing', 'gasping', 'rattling', 'difficulty breathing', 'rapid breathing',
  'not eating', 'loss of appetite', 'lethargy', 'lethargic', 'weak', 'fever', 'vomiting', 'limping', 'lameness',
  'blisters', 'drooling', 'red skin', 'purple ears', 'tremors', 'ruffled feathers', 'huddling', 'abortion'
];

const TYPE_KEYWORDS = [
  ['inventory_log', /\b(bought|purchased|purchase)\b/i],
  ['vehicle_entry', /\b(vehicle|truck|tempo|van|tractor|lorry)\b/i],
  ['mortality', /\b(died|dead|death|deaths|mortality)\b/i],
  ['vaccination', /\bvaccin/i],
  ['water_disinfection', /\b(chlorin|water (tank|line|disinfect))/i],
  ['footbath_disinfection', /\bfoot ?bath\b.*\b(clean|refill|disinfect|chang)/i],
  ['shed_disinfection', /\b(shed|pen)\b.*\b(disinfect|sprayed|cleaned|washed)/i],
  ['egg_production', /\beggs?\b/i],
  ['feed_check', /\b(feed|ate|consumed)\b/i],
  ['waste_disposal', /\b(litter|manure|waste|compost)\b/i],
  ['visitor_entry', /\b(visitor|visited|entered|inspection|came to)\b/i]
];

function inferActivityType(text) {
  const symptom = SYMPTOMS.some((s) => text.toLowerCase().includes(s));
  const match = TYPE_KEYWORDS.find(([, regex]) => regex.test(text));
  if (match) return match[0];
  return symptom ? 'morbidity' : 'general_note';
}

/** All clock times in the text as HH:MM, in order. */
function findTimes(text) {
  return [...text.matchAll(/\b(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)\b|\b(\d{1,2}):(\d{2})\b/gi)].map((m) => {
    let hour = Number(m[1] ?? m[4]);
    const period = m[3]?.toLowerCase();
    if (period === 'pm' && hour < 12) hour += 12;
    if (period === 'am' && hour === 12) hour = 0;
    return `${pad(hour)}:${m[2] || m[5] || '00'}`;
  });
}

function findDate(text) {
  const date = new Date();
  if (/\byesterday\b/i.test(text)) date.setDate(date.getDate() - 1);
  return firstMatch(text, /\b(\d{4}-\d{2}-\d{2})\b/) || isoDate(date);
}

function findLocation(text) {
  const match = text.match(/\b(shed|pen)\s*(?:no\.?|number)?\s*(1|2|one|two)\b/i);
  if (!match) return null;
  const number = /1|one/i.test(match[2]) ? 1 : 2;
  return `${/pen/i.test(match[1]) ? 'pig_pen' : 'poultry_shed'}_${number}`;
}

const NAMES = "([A-Z][\\w.']*(?:\\s+[A-Z][\\w.']*){0,2})";
/** "no footbath", "without gloves", "did not use the footbath" -> no; mentioned otherwise -> yes */
const usage = (text, noun) => {
  if (!new RegExp(noun, 'i').test(text)) return null;
  return new RegExp(`\\b(no|not|without|didn'?t|skipped)\\b[^.,;]{0,25}(${noun})`, 'i').test(text) ? 'no' : 'yes';
};
const percent = (text) => [...text.matchAll(/(\d{1,3}(?:\.\d+)?)\s*(?:%|percent|per cent)/gi)].map((m) => Math.min(100, Number(m[1])));

function parseFields(type, text) {
  const date = findDate(text);
  const times = findTimes(text);
  const now = new Date();
  const time = times[0] || `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const location = findLocation(text);
  const done = /\b(not|missed|skipped|forgot|didn'?t)\b/i.test(text) ? 'no' : 'yes';
  const purpose = firstMatch(text, /\b(?:for|to)\s+((?!the farm\b|shed\b)(?:(?!(?:with|without|wearing|and|at|on|in)\b)[a-z]+\s?){1,4})/i);
  const visit = { entry_date: date, entry_time: time, exit_date: date, exit_time: times[1] || null };

  switch (type) {
    case 'visitor_entry':
      return {
        visitor_name: firstMatch(text, new RegExp(`\\b(?:[Vv]isitor|by|named|Dr\\.?)\\s+${NAMES}`)) || firstMatch(text, new RegExp(`^${NAMES}`)) || 'Visitor',
        purpose, ppe_used: usage(text, 'ppe|gloves|boots|mask|apron'), footbath_used: usage(text, 'foot ?bath'), ...visit
      };
    case 'vehicle_entry':
      return {
        vehicle_number: firstMatch(text, /\b([A-Z]{2}[\s-]?\d{1,2}[\s-]?[A-Z]{1,3}[\s-]?\d{3,4})\b/i),
        purpose, vehicle_disinfected: usage(text, 'disinfect|sprayed|wheel (?:dip|wash)'), ...visit
      };
    case 'vaccination':
      return {
        vaccination_name: firstMatch(text, new RegExp(`${NAMES}\\s+(?:disease\\s+)?vaccin`)) || firstMatch(text, new RegExp(`(?:with|for|against|vaccine)\\s+${NAMES}`)),
        location, date, time
      };
    case 'mortality': {
      const count = Number(firstMatch(text, /\b(\d+)\b/) || (/\b(no|zero)\b/i.test(text) ? 0 : 1));
      return {
        date, count,
        disposal_method: firstMatch(text, /\b(deep burial|burial|buried|incinerat\w*|compost\w*|rendering)\b/i),
        mortality_percent: percent(text)[0] ?? 0
      };
    }
    case 'footbath_disinfection':
    case 'shed_disinfection':
      return { location, status: done, date, time };
    case 'water_disinfection':
      return { date, time, chlorine_added: done };
    case 'waste_disposal':
      return {
        waste_type: firstMatch(text.toLowerCase(), /\b(litter|manure|plastic|feed waste)\b/)?.replace(' ', '_') || 'litter',
        location,
        disposal_method: /compost/i.test(text) ? 'compost_pit' : /buri/i.test(text) ? 'deep_burial' : /inciner|burn/i.test(text) ? 'incineration' : 'vendor_pickup',
        date, time
      };
    case 'disease_report':
      return { location, disease_name: firstMatch(text, new RegExp(`(?:suspected|confirmed|report(?:ed)?|of)\\s+${NAMES}`)) || text.slice(0, 60), date, time };
    case 'morbidity': {
      const lower = text.toLowerCase();
      const found = SYMPTOMS.filter((s) => lower.includes(s));
      return { morbidity_reported: found.length ? found : [text.trim()], date };
    }
    case 'egg_production':
      return {
        count_status: /\b(low|drop|dropped|less|fewer|reduced)\b/i.test(text) ? 'low' : /\b(high|good|more)\b/i.test(text) ? 'high' : 'medium',
        defect_noticed: /\b(soft|thin|broken|cracked|deformed|defect)/i.test(text) && !/\bno (defect|soft|broken|cracked)/i.test(text),
        date
      };
    case 'feed_check': {
      const [given, eaten] = percent(text);
      return { location, feed_given_percent: eaten === undefined ? 100 : given, feed_consumed_percent: eaten ?? given ?? 100, date, time };
    }
    case 'inventory_log':
      return {
        type: /\b(feed|maize|grain|supplement|soy)/i.test(text) ? 'food' : 'tool',
        source_of_purchase: firstMatch(text, new RegExp(`\\bfrom\\s+${NAMES}`)) || 'Unknown supplier',
        date_of_purchase: date,
        name_of_product: firstMatch(text, /\b(?:of|bags?|kg|litres?)\s+(?:of\s+)?([a-z ]+?)(?:\s+from|[.,]|$)/i) || 'Farm supplies',
        quantity_of_purchase: firstMatch(text, /\b(\d+\s*(?:kg|bags?|litres?|liters?|pieces?|packets?|boxes))\b/i) || '1'
      };
    default:
      return { location, note: text.trim(), date, time };
  }
}

function demoNormalize(type, text) {
  const activity_json = parseFields(type, text);
  const metrics = calculateMetricsFromActivityJson(type, activity_json);
  return {
    activity_json,
    description: text.trim(),
    impact_score: metrics.impact_score,
    weight: metrics.weight,
    confidence: 0.6,
    demo: true
  };
}

/** What Gemini returns for the bundled sample note (web-frontend/public/samples/handwritten-note.jpg). */
const SAMPLE_NOTE_ROWS = [
  ['visitor_entry', 'Visitor Suresh Patil entered at 9:30 am for feed delivery with gloves, no footbath'],
  ['feed_check', 'Shed 1 feed given 100%, eaten 70% at 11:00 am'],
  ['water_disinfection', 'Water tank cleaned, chlorine added at 4:15 pm']
];

function demoNoteEntries() {
  return SAMPLE_NOTE_ROWS.map(([activity_type, text]) => {
    const parsed = demoNormalize(activity_type, text);
    return { ...parsed, activity_type, value: text, entryDate: new Date(), entryTime: findTimes(text)[0], demo: true };
  });
}

function demoAadhaar() {
  return { name: 'Ramesh Jadhav', aadhaar_number: '', phone: '9000000101', district: 'Pune', state: 'Maharashtra', pincode: '410501', demo: true };
}

const ADVICE = {
  visitor_entry: ['Tighten visitor entry checks', 'Visitors carry disease on shoes and clothes. Some recent visits had no footbath or protective wear recorded.', ['Keep a filled footbath at every shed door', 'Give visitors clean boots and gloves', 'Turn away anyone who visited another farm today'], 'Fewer chances for disease to enter with people'],
  vehicle_entry: ['Disinfect every vehicle at the gate', 'Feed and egg vehicles visit many farms. Vehicles were recorded without disinfection.', ['Set up a wheel dip or sprayer at the gate', 'Unload outside the shed area where possible'], 'Lower risk from shared feed and egg vehicles'],
  mortality: ['Investigate recent deaths with a vet', 'Deaths above the usual level are often the first sign of an outbreak.', ['Record deaths twice a day', 'Ask a vet about a post-mortem', 'Bury or compost carcasses the same day'], 'Outbreaks are found days earlier'],
  morbidity: ['Separate and watch sick animals', 'Sick animals were reported. Early separation slows the spread inside the shed.', ['Move sick animals to a separate pen', 'Tend healthy animals first, sick animals last', 'Call a vet if signs last more than one day'], 'Slower spread inside the shed'],
  feed_check: ['Find out why feed is left over', 'Low feed intake usually shows before other signs of illness.', ['Check feed for mould and smell', 'Check that drinkers are working'], 'Illness and feed problems are noticed sooner'],
  egg_production: ['Follow up the drop in egg quality', 'Fewer eggs or soft shells can point to disease, heat or a calcium shortage.', ['Compare with the same week last month', 'Check calcium in the feed and shed temperature'], 'Production recovers faster'],
  footbath_disinfection: ['Refresh the footbath on schedule', 'A dirty footbath gives no protection.', ['Change the solution daily or when dirty', 'Scrub boots before stepping in'], 'Working protection at every door'],
  disease_report: ['Follow the vet plan for the reported disease', 'A disease report is the most serious entry in your log.', ['Stop moving animals off the farm', 'Inform the local veterinary officer'], 'Protects neighbouring farms']
};
const GENERAL_ADVICE = ['Keep daily records complete', 'Gaps in the log hide early warning signs.', ['Finish the daily checklist before evening', 'Ask each worker to report unusual signs'], 'Better early warnings'];

/** Same shape as the Gemini recommendations, chosen from the problems found in the logs. */
function demoRecommendations(problems) {
  const priority = { CRITICAL: 'URGENT', HIGH: 'HIGH', MEDIUM: 'MEDIUM', LOW: 'LOW' };
  const order = ['URGENT', 'HIGH', 'MEDIUM', 'LOW'];
  const items = problems.areas_requiring_attention
    .filter((area) => ADVICE[area.activity_type])
    .map((area) => [priority[area.severity] || 'MEDIUM', ...ADVICE[area.activity_type]])
    .sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]))
    .slice(0, 4);
  items.push(['LOW', ...GENERAL_ADVICE]);
  return items.map(([level, title, description, action_items, estimated_impact]) => ({
    priority: level, title, description, action_items, estimated_impact
  }));
}

/** Seasonal sample weather in the shape of the WeatherAPI response the dashboard uses. */
function demoWeather(district) {
  const month = new Date().getMonth();
  const monsoon = month >= 5 && month <= 8;
  const temperature = [24, 26, 30, 33, 34, 29, 27, 27, 28, 29, 27, 24][month];
  return {
    location: district, region: 'Sample weather', country: 'India',
    temperature_c: temperature, temperature_f: Math.round(temperature * 1.8 + 32),
    condition: monsoon ? 'Moderate rain' : 'Partly cloudy',
    humidity: monsoon ? 86 : 58, wind_kph: 11, wind_mph: 7, pressure_mb: 1012,
    precip_mm: monsoon ? 6.4 : 0, feels_like_c: temperature + 1, uv_index: 6, visibility_km: 8, icon: '', is_day: 1
  };
}

module.exports = { demoNormalize, inferActivityType, findTimes, findDate, demoNoteEntries, demoAadhaar, demoRecommendations, demoWeather };
