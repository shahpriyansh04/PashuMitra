const Farmer = require('../models/Farmer');
const { findEligibleSchemes } = require('../helper/schemeMatcher');
const models = require('../config/gemini');

// Return only a single message string in JSON: { message: "..." }
exports.suggestForPhone = async function (req, res) {
  try {
    const { phone } = req.body || {};
    if (!phone) return res.status(400).json({ message: 'phone is required' });

    const farmerModel = new Farmer();
    const farmer = await farmerModel.findByPhone(phone);
    if (!farmer) return res.status(404).json({ message: 'no farmer found for this phone' });

    const suggestions = findEligibleSchemes(farmer, { topN: 5 });
    const top3 = suggestions.slice(0, 3);

    // Build a concise prompt for the AI explaining why these top 3 schemes fit this farmer
    const farmerName = farmer.personal_details?.name || 'N/A';
    const farmerPhone = farmer.personal_details?.phone || phone;
    const farmerState = farmer.location?.state || 'N/A';
    const speciesType = farmer.species?.species_type || '';
    const animalCount = (farmer.species?.poultry_details?.flock_size || 0) + (farmer.species?.pig_details?.herd_size || 0);
    const landSize = farmer.location?.land_size_acres || 0;

    const farmerSummary = `Farmer: name=${farmerName}, phone=${farmerPhone}, state=${farmerState}, species_types=${speciesType}, animal_count=${animalCount}, land_size_acres=${landSize}`;

    const schemesText = top3.map((s, idx) => `${idx + 1}. ${s.scheme_name} — ${s.level} - ${s.state || 'central'}. Brief: ${s.matched_signals && s.matched_signals.description ? s.matched_signals.description : (s.scheme_name)}.`).join('\n');

    const prompt = `You are an expert agricultural advisor. Given the farmer profile and the following top 3 government schemes, produce one short, actionable paragraph (2-4 sentences) in plain English explaining why these schemes are a good fit for this farmer and which scheme to prioritize and why. Do NOT return JSON, only return the paragraph.
\nFarmer:\n${farmerSummary}\n\nTop schemes:\n${top3.map(s=>`- ${s.scheme_name}: ${s.reasons ? s.reasons.join('; ') : ''}`).join('\n')}
`;

    let aiMessage = null;
    try {
      const result = await models.generateContent({
        model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
        contents: [{ parts: [{ text: prompt }] }]
      });
      aiMessage = (result.text || result.output_text || '').trim();
    } catch (e) {
      // ignore; fallback below
      aiMessage = null;
    }

    if (!aiMessage) {
      // fallback deterministic message
      const lines = top3.map((s, i) => `${i + 1}. ${s.scheme_name} (${s.level}${s.state ? ' - ' + s.state : ''})`);
      aiMessage = `Top recommendations for ${farmerName || 'this farmer'}: ${lines.join('; ')}. These are chosen because they match your species type, farm size and monitoring setup. Prioritise the first scheme as it best matches your state and requirements.`;
    }

    // Return message + top3 details so UI can display both explanation and actionable data
    const top3Details = top3.map(s => ({ id: s.id, scheme_name: s.scheme_name, category: s.category, score: s.score, reasons: s.reasons, official_link: s.official_link }));
    return res.json({ message: aiMessage, schemes: top3Details });
  } catch (err) {
    return res.status(500).json({ message: 'Something went wrong' });
  }
};
