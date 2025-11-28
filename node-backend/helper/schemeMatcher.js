const path = require('path');
const schemes = require(path.join(__dirname, 'farmer_scheme_catalog_india_mp_livestock_poultry_infra.json'));

// Simple in-memory cache: Map<farmerId, { ts, result }>
const cache = new Map();
const DEFAULT_TTL_MS = 10 * 60 * 1000; // 10 minutes

function normalizeFarmer(farmer) {
  return {
    farm_types: Array.isArray(farmer.farm_profile?.farm_type) ? farmer.farm_profile.farm_type : (farmer.farm_profile?.farm_type ? [farmer.farm_profile.farm_type] : []),
    animal_count: Number(farmer.farm_profile?.animal_count || farmer.farm_profile?.animal_count === 0 ? farmer.farm_profile.animal_count : (farmer.animal_count || 0)),
    farm_size_acres: Number(farmer.farm_profile?.farm_size_acres || farmer.farm_size_acres || 0),
    land_type: farmer.farm_profile?.land_type || farmer.land_type || '',
    income_level: farmer.financial_profile?.annual_income ? (farmer.financial_profile.annual_income > 100000 ? 'high' : (farmer.financial_profile.annual_income > 50000 ? 'medium' : 'low')) : (farmer.income_level || 'low'),
    state: farmer.state || (farmer.preferences && farmer.preferences.state) || null,
    infrastructure: farmer.infrastructure || {},
    biosecurity: farmer.biosecurity || {},
    recent_disease_outbreak: farmer.health_status?.recent_disease_outbreak || false,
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
    outbreakBonus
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
