const axios = require('axios');
const models = require('../config/gemini');
const { getKey } = require('./requestKeys');

const BASE_URL = (process.env.EXPERT_SYSTEM_URL || 'http://localhost:5001').replace(/\/$/, '');
const RISK_ORDER = ['CRITICAL', 'HIGH', 'MODERATE', 'LOW', 'HEALTHY'];
const MIN_SCORE = 15; // below this the expert system calls the farm healthy

const DISEASE_DETAILS = {
  avian_influenza: 'Contagious viral disease (bird flu). Sudden high deaths, blue comb, swollen head and a sharp drop in eggs. Notifiable.',
  newcastle_disease: 'Contagious viral disease (Ranikhet). Breathing trouble, greenish droppings and nervous signs such as a twisted neck. Notifiable.',
  chronic_respiratory_disease: 'Bacterial infection (Mycoplasma) that builds up slowly: coughing, rattling breath and nasal discharge, with few deaths.',
  coccidiosis: 'Gut parasite that thrives in wet litter. Bloody droppings, weak birds and poor growth, mostly in young flocks.',
  african_swine_fever: 'Viral disease with very high deaths, high fever and red or purple skin. There is no treatment. Notifiable.',
  classical_swine_fever: 'Contagious viral disease with fever, constipation then diarrhoea, and unsteady walking. A vaccine exists. Notifiable.',
  foot_and_mouth_disease: 'Fast-spreading viral disease with blisters on the snout and feet, drooling and lameness. Notifiable.',
  prrs: 'Viral disease (blue ear) causing abortions, weak piglets and laboured breathing.'
};
const NOTIFIABLE = ['avian_influenza', 'newcastle_disease', 'african_swine_fever', 'classical_swine_fever', 'foot_and_mouth_disease'];

const level = (score) => (score >= 50 ? 'high' : score >= 30 ? 'medium' : 'low');

/** Fixed guidance used when there is no Gemini key to word the result. */
function standardGuidance(top, animals) {
  if (!top) {
    return {
      implications_for_farmer: 'The signs in your logs do not match any of the diseases the expert system knows. Keep recording deaths, symptoms and feed every day so a change is noticed early.',
      immediate_action_plan: ['Keep up the daily checks', 'Call a vet if animals look unwell, even when no disease is listed here'],
      additional_measures: ['Keep footbaths filled and visitor entry controlled', 'Keep vaccinations up to date']
    };
  }
  const notifiable = NOTIFIABLE.includes(top.disease_id);
  return {
    implications_for_farmer: `The logs match ${top.disease_name} best, with a score of ${Math.round(top.score)}%. The score shows how many known signs are present. It is not a diagnosis: only a vet, usually with a lab test, can confirm the disease. Until then, treat the shed as infected so that it does not spread.`,
    immediate_action_plan: [
      `Move sick ${animals} to a separate area and handle them last`,
      `Call a vet today and show them these findings`,
      ...(notifiable ? [`Tell the local veterinary officer: ${top.disease_name} is a notifiable disease`] : []),
      `Stop moving ${animals}, eggs, feed and equipment off the farm`,
      'Disinfect boots, tools and vehicles at every entry and exit',
      'Bury dead animals deep with lime, away from water',
      'Check every shed twice a day and log deaths and symptoms'
    ],
    additional_measures: [
      'Keep a filled footbath at every shed and a record of all visitors and vehicles',
      'Review the vaccination plan with your vet once the cause is confirmed'
    ]
  };
}

async function analyze(input, useGemini) {
  const headers = {};
  const geminiKey = useGemini && getKey('gemini');
  if (geminiKey) headers['x-gemini-key'] = geminiKey;
  try {
    const { data } = await axios.post(`${BASE_URL}/analyze`, { ...input, include_recovery_plan: false }, { headers, timeout: 40000 });
    return data;
  } catch (error) {
    const reason = error.response?.data?.error || `not reachable (${error.code || error.message})`;
    throw new Error(`Expert system: ${reason}`);
  }
}

/** Score the farm report with the rule engine and shape the result for the web app. */
async function analyzeWithExpertSystem(report, { useGemini = true } = {}) {
  const animalTypes = report.animal_type === 'both' ? ['poultry', 'pig'] : [report.animal_type];
  const results = await Promise.all(animalTypes.map((animal_type) => analyze({ ...report, animal_type }, useGemini)));

  const diseases = results
    .flatMap((result) => result.differential_diagnosis)
    .map(([disease_id, data]) => ({
      disease_id,
      disease_name: data.name,
      confidence_level: level(data.confidence),
      score: data.confidence,
      disease_details: DISEASE_DETAILS[disease_id] || '',
      signs: data.triggered_indicators.map((indicator) => indicator.description)
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const atRisk = diseases.filter((disease) => disease.score >= MIN_SCORE);
  const animals = report.animal_type === 'pig' ? 'pigs' : report.animal_type === 'both' ? 'animals' : 'birds';
  const { explainExpertResult } = require('./geminiHelper');
  const warnings = [...new Set(results.flatMap((r) => r.warnings || []))];
  let wording = null;
  if (useGemini && models.isAvailable()) {
    try {
      wording = await explainExpertResult(report, atRisk);
    } catch (error) {
      // The scores do not depend on Gemini, so keep them and show the failure
      warnings.push(error.message);
    }
  }

  return {
    risk_level: results.map((r) => r.risk_level).sort((a, b) => RISK_ORDER.indexOf(a) - RISK_ORDER.indexOf(b))[0],
    diseases_at_risk: atRisk,
    detailed_reasons: [...new Set(atRisk.flatMap((disease) => disease.signs))].slice(0, 6),
    confirmed_diseases: results[0].confirmed_diseases,
    ...(wording || standardGuidance(atRisk[0], animals)),
    warnings,
    standard_guidance: !wording
  };
}

module.exports = { analyzeWithExpertSystem };
