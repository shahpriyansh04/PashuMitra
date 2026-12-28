/**
 * Calculate impact_score, weight, confidence, and generate value from activity_json
 * Used when the structured data is already known (quick entry, or parsed without AI)
 */
function calculateMetricsFromActivityJson(activity_type, activity_json) {
  let impact_score = 2;
  let weight = 1;
  let confidence = 0.95; // High confidence since user provided exact data
  let value = '';

  // Generate descriptive value from activity_json based on type
  switch (activity_type) {
    case 'visitor_entry':
      value = `Visitor ${activity_json.visitor_name} entered for ${activity_json.purpose} at ${activity_json.entry_time} on ${activity_json.entry_date}${activity_json.exit_time ? `, exited at ${activity_json.exit_time}` : ''}`;
      impact_score = activity_json.ppe_used === 'no' || activity_json.footbath_used === 'no' ? 4 : 2;
      weight = 2;
      break;

    case 'vehicle_entry':
      value = `Vehicle ${activity_json.vehicle_number} entered for ${activity_json.purpose} at ${activity_json.entry_time} on ${activity_json.entry_date}${activity_json.exit_time ? `, exited at ${activity_json.exit_time}` : ''}`;
      impact_score = activity_json.vehicle_disinfected === 'no' ? 4 : 2;
      weight = 2;
      break;

    case 'vaccination':
      value = `${activity_json.vaccination_name} vaccination administered in ${activity_json.location} on ${activity_json.date} at ${activity_json.time}`;
      impact_score = 3;
      weight = 3;
      break;

    case 'mortality':
      value = `${activity_json.count} bird(s) died (${activity_json.mortality_percent}% of population) on ${activity_json.date}. Disposed via ${activity_json.disposal_method}`;
      impact_score = activity_json.count > 5 ? 5 : 4;
      weight = 3;
      break;

    case 'footbath_disinfection':
      value = `Footbath in ${activity_json.location} ${activity_json.status === 'yes' ? 'disinfected' : 'checked'} on ${activity_json.date} at ${activity_json.time}`;
      impact_score = 2;
      weight = 2;
      break;

    case 'shed_disinfection':
      value = `Shed ${activity_json.location} ${activity_json.status === 'yes' ? 'disinfected' : 'checked'} on ${activity_json.date} at ${activity_json.time}`;
      impact_score = 3;
      weight = 2;
      break;

    case 'water_disinfection':
      value = `Water ${activity_json.chlorine_added === 'yes' ? 'disinfected with chlorine' : 'disinfection checked'} on ${activity_json.date} at ${activity_json.time}`;
      impact_score = 2;
      weight = 2;
      break;

    case 'waste_disposal':
      value = `${activity_json.waste_type} waste from ${activity_json.location} disposed via ${activity_json.disposal_method} on ${activity_json.date} at ${activity_json.time}`;
      impact_score = 2;
      weight = 1;
      break;

    case 'disease_report':
      value = `${activity_json.disease_name} reported in ${activity_json.location} on ${activity_json.date} at ${activity_json.time}`;
      impact_score = 5;
      weight = 3;
      break;

    case 'morbidity':
      value = `Morbidity reported: ${activity_json.morbidity_reported.join(', ')}`;
      impact_score = 4;
      weight = 3;
      break;

    case 'egg_production':
      value = `Egg production status: ${activity_json.count_status}${activity_json.defect_noticed ? ', defects noticed' : ''}`;
      impact_score = activity_json.count_status === 'low' ? 3 : 1;
      weight = 1;
      break;

    case 'feed_check':
      value = `Feed check in ${activity_json.location}: ${activity_json.feed_given_percent}% given, ${activity_json.feed_consumed_percent}% consumed on ${activity_json.date} at ${activity_json.time}`;
      impact_score = activity_json.feed_consumed_percent < 50 ? 3 : 2;
      weight = 2;
      break;

    case 'general_note':
      value = `Note: ${activity_json.note} (${activity_json.location}) on ${activity_json.date} at ${activity_json.time}`;
      impact_score = 1;
      weight = 1;
      break;

    default:
      value = JSON.stringify(activity_json);
      break;
  }

  // Leave out the optional fields the farmer did not fill in
  value = value
    .replace(/\s?\((undefined|null|)\)/g, '')
    .replace(/ (in|at|on|via|for) (undefined|null|(?=,|:|$|\s{1}(on|at)\b))/g, '')
    .replace(/_/g, ' ')
    .trim();

  return {
    value,
    description: value, // Use generated value as description
    impact_score: Math.max(0, Math.min(5, impact_score)),
    weight: Math.max(1, Math.min(3, weight)),
    confidence
  };
}

/**
 * How good an entry is for biosecurity: 0 (severe event) to 5 (excellent practice),
 * the scale of the `scoreActivity` prompt. `impact_score` only says how much an entry
 * matters, so a death and a vaccination can share the same impact.
 */
function biosecurityQuality(log) {
  const data = log.activity_json || {};
  const isNo = (v) => v === 'no' || v === false;
  switch (log.activity_type) {
    case 'visitor_entry':
      return 5 - 2 * [data.ppe_used, data.footbath_used].filter(isNo).length;
    case 'vehicle_entry':
      return isNo(data.vehicle_disinfected) ? 1 : 5;
    case 'vaccination':
      return 5;
    case 'footbath_disinfection':
    case 'shed_disinfection':
      return isNo(data.status) ? 1 : 5;
    case 'water_disinfection':
      return isNo(data.chlorine_added) ? 1 : 5;
    case 'waste_disposal':
      return 4;
    case 'mortality': {
      if (!Number(data.count)) return 5;
      const percent = Number(data.mortality_percent) || 0;
      if (percent >= 5) return 0;
      return percent >= 1 ? 1 : 2;
    }
    case 'disease_report':
      return 0;
    case 'morbidity':
      return data.morbidity_reported?.length ? 1 : 5;
    case 'egg_production':
      if (data.defect_noticed === true || data.defect_noticed === 'yes') return 2;
      return data.count_status === 'low' ? 2 : 4;
    case 'feed_check':
      return Number(data.feed_consumed_percent) < 50 ? 2 : 4;
    default:
      return 3;
  }
}

module.exports = { calculateMetricsFromActivityJson, biosecurityQuality };
