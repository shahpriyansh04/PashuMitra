const path = require('path');
const schemes = require(path.join(__dirname, 'farmer_scheme_catalog_india_mp_livestock_poultry_infra.json'));

// Simple in-memory cache: Map<farmerId, { ts, result }>
const cache = new Map();
const DEFAULT_TTL_MS = 10 * 60 * 1000; // 10 minutes

function normalizeFarmer(farmer) {
  // Handle new nested schema structure
  const species = farmer.species || {};
  const location = farmer.location || {};
  const financialProfile = farmer.financial_profile || {};
  const monitoring = farmer.monitoring || {};
  const personalDetails = farmer.personal_details || {};

  // Determine farm type from species_type
  let farm_types = [];
  if (species.species_type === 'poultry') farm_types = ['poultry'];
  else if (species.species_type === 'pig') farm_types = ['pig'];
  else if (species.species_type === 'both') farm_types = ['poultry', 'pig'];

  // Get animal count from species details
  let animal_count = 0;
  if (species.poultry_details && species.poultry_details.flock_size) {
    animal_count += species.poultry_details.flock_size;
  }
  if (species.pig_details && species.pig_details.herd_size) {
    animal_count += species.pig_details.herd_size;
  }

  // Determine if farmer has loan or insurance
  const hasLoan = financialProfile.has_loan || false;
  const hasInsurance = financialProfile.has_insurance || false;

  return {
    farm_types: farm_types,
    animal_count: animal_count,
    farm_size_acres: location.land_size_acres || 0,
    land_type: 'owned', // default assumption
    income_level: personalDetails.annual_income ? (personalDetails.annual_income > 100000 ? 'high' : (personalDetails.annual_income > 50000 ? 'medium' : 'low')) : 'low',
    state: location.state || null,
    infrastructure: {
      has_sensors: (monitoring.sensors && monitoring.sensors.length > 0),
      has_monitoring_equipment: (monitoring.monitoring_equipment && monitoring.monitoring_equipment.length > 0)
    },
    financial: {
      has_loan: hasLoan,
      has_insurance: hasInsurance,
      loan_type: financialProfile.loan_type || null,
      insurance_type: financialProfile.insurance_type || null
    },
    biosecurity: {}, // Empty for now, can be extended based on monitoring data
    recent_disease_outbreak: false
  };
}

function infraMatchFraction(required, have) {
  if (!required || required.length === 0) return 1;
  if (!have) return 0;
  const matched = required.filter(r => have[r]);
  return matched.length / required.length;
}

function scoreScheme(scheme, farmerNorm) {
  const sig = scheme.eligibility_signals || {};

  // farm_type match
  const farmTypeMatch = (sig.farm_types || []).some(t => farmerNorm.farm_types.includes(t)) ? 1 : 0;

  // state match: central schemes (state null) get 0.6, exact state match 1, else 0
  const stateMatch = scheme.state ? (scheme.state === farmerNorm.state ? 1 : 0) : 0.6;

  // animal_count score
  let animalCountScore = 0;
  if (sig.min_animal_count != null) {
    animalCountScore = Math.min(1, farmerNorm.animal_count / sig.min_animal_count);
  } else {
    animalCountScore = 1;
  }

  // farm size
  let farmSizeScore = 1;
  if (sig.min_farm_size_acres != null) {
    farmSizeScore = Math.min(1, farmerNorm.farm_size_acres / sig.min_farm_size_acres);
  }

  // land type
  const landTypeMatch = (sig.land_type || []).length === 0 ? 1 : ((sig.land_type || []).includes(farmerNorm.land_type) ? 1 : 0);

  // income
  const incomeMatch = (sig.income_level || []).length === 0 ? 1 : ((sig.income_level || []).includes(farmerNorm.income_level) ? 1 : 0);

  // infrastructure fraction
  const infraFraction = infraMatchFraction(sig.infrastructure_needs || [], farmerNorm.infrastructure);

  // financial eligibility bonus: schemes favoring farmers with loans/insurance
  let financialBonus = 0;
  if (sig.financial_support && farmerNorm.financial.has_loan) {
    financialBonus += 0.05;
  }
  if (sig.insurance_support && farmerNorm.financial.has_insurance) {
    financialBonus += 0.05;
  }

  // bonuses
  const biosecurityBonus = sig.biosecurity_focus && farmerNorm.biosecurity ? 0.05 : 0;
  const outbreakBonus = sig.recent_disease_outbreak_relevant && farmerNorm.recent_disease_outbreak ? 0.05 : 0;

  // weighted sum
  const scoreRaw = (
    0.30 * farmTypeMatch +
    0.20 * stateMatch +
    0.15 * animalCountScore +
    0.10 * farmSizeScore +
    0.08 * infraFraction +
    0.07 * landTypeMatch +
    0.05 * incomeMatch +
    biosecurityBonus +
    outbreakBonus +
    financialBonus
  );

  return Math.round(Math.max(0, Math.min(1, scoreRaw)) * 100);
}

function explainMatch(scheme, farmerNorm) {
  const sig = scheme.eligibility_signals || {};
  const reasons = [];
  if ((sig.farm_types || []).some(t => farmerNorm.farm_types.includes(t))) reasons.push(`Matches farm type: ${ (sig.farm_types || []).filter(t=>farmerNorm.farm_types.includes(t)).join(', ')}`);
  if (scheme.state) {
    if (scheme.state === farmerNorm.state) reasons.push(`State match: ${scheme.state}`);
    else reasons.push(`Scheme is for ${scheme.state}`);
  } else {
    reasons.push('Central scheme');
  }
  if (sig.min_animal_count != null) {
    reasons.push(`Requires min animals: ${sig.min_animal_count}, you have ${farmerNorm.animal_count}`);
  }
  if ((sig.infrastructure_needs || []).length) {
    const missing = (sig.infrastructure_needs || []).filter(n => !farmerNorm.infrastructure[n]);
    if (missing.length) reasons.push(`Missing infrastructure: ${missing.join(', ')}`);
    else reasons.push('Infrastructure requirements satisfied');
  }
  if (sig.financial_support && farmerNorm.financial.has_loan) {
    reasons.push(`Supports farmers with loans (you have: ${farmerNorm.financial.loan_type || 'loan'})`);
  }
  if (sig.insurance_support && farmerNorm.financial.has_insurance) {
    reasons.push(`Supports farmers with insurance (you have: ${farmerNorm.financial.insurance_type || 'insurance'})`);
  }
  return reasons;
}

function findEligibleSchemes(farmerProfile, options = {}) {
  const topN = options.topN || 5;
  const useCache = options.useCache !== false;

  const farmerIdKey = farmerProfile._id || farmerProfile.phone || JSON.stringify(farmerProfile);
  if (useCache && cache.has(farmerIdKey)) {
    const entry = cache.get(farmerIdKey);
    if (Date.now() - entry.ts < (options.ttl || DEFAULT_TTL_MS)) return entry.result;
    cache.delete(farmerIdKey);
  }

  const norm = normalizeFarmer(farmerProfile);
  const scored = schemes.map(s => ({ scheme: s, score: scoreScheme(s, norm) }));
  scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, topN).map(({ scheme, score }) => ({
    id: scheme.id,
    scheme_name: scheme.scheme_name,
    category: scheme.category,
    level: scheme.level,
    state: scheme.state,
    score,
    matched_signals: scheme.eligibility_signals,
    reasons: explainMatch(scheme, norm),
    official_link: scheme.official_link
  }));

  const result = top;
  if (useCache) cache.set(farmerIdKey, { ts: Date.now(), result });
  return result;
}

module.exports = { findEligibleSchemes, _cache: cache };
