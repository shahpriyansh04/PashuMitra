const fs = require("fs");
const models = require("../config/gemini");

async function extractAadharFields(filePath) {
  try {
    const imageBuffer = fs.readFileSync(filePath);
    const imageBase64 = imageBuffer.toString("base64");

    const prompt = `Extract Aadhaar card details from this image.
Return ONLY a JSON object with no markdown formatting, no code blocks, no explanation.
Format:
{"name":"","aadhaar_number":"","phone":"","district":"","state":"","pincode":""}`;

    const result = await models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType: "image/jpeg",
                data: imageBase64,
              },
            },
          ],
        },
      ],
    });

    const text = result.text || result.output_text;

    // Clean JSON - remove markdown code blocks and extra text
    const cleaned = text
      .replace(/```json\n?/gi, "")
      .replace(/```\n?/g, "")
      .trim();

    // Extract JSON object
    const jsonStart = cleaned.indexOf("{");
    const jsonEnd = cleaned.lastIndexOf("}");

    if (jsonStart === -1 || jsonEnd === -1) {
      throw new Error("No valid JSON found in response");
    }

    const jsonString = cleaned.substring(jsonStart, jsonEnd + 1);
    const data = JSON.parse(jsonString);
    console.log("Extracted Aadhaar data:", data);
    // Ensure all fields exist, support common name keys
    const name = data.name || data.full_name || data.fullname || data.aadhaar_name || "";
    return {
      name: name,
      aadhaar_number: data.aadhaar_number || "",
      phone: data.phone || "",
      district: data.district || "",
      state: data.state || "",
      pincode: data.pincode || "",
    };
  } catch (error) {
    throw new Error(`Aadhaar extraction failed: ${error.message}`);
  }
}

/**
 * Score an activity using the Gemini model and return structured JSON:
 * { impact_score, weight, description, confidence }
 * @param {string} activity_type
 * @param {string} value
 */
async function scoreActivity(activity_type, value) {
  try {
    const prompt = `You are an intelligent biosecurity compliance evaluator for pig and poultry farms.

You will be given:
1. activity_type  → one of:
   cleaning, feed_check, water_check, visitor_entry, footbath_change, 
   waste_disposal, vaccination, disease_report, temperature_check, general_note

2. value → a natural language description of what the farmer did.

Your job:
- Understand the action.
- Determine the biosecurity impact.
- Assign an impact_score from 0 to 5:
    0 = only for extremely severe events (e.g. disease_report of outbreak)
    1 = high-risk activity 
    2 = medium risk
    3 = neutral/unclear
    4 = good practice
    5 = excellent practice

- Assign a weight depending on the activity_type:
    vaccination → 3
    disease_report → 3
    cleaning → 2
    footbath_change → 2
    visitor_entry → 2
    waste_disposal → 2
    temperature_check → 1
    feed_check → 1
    water_check → 1
    general_note → 1

- Generate a short description (3-4 sentences) explaining your reasoning, the potential impact on biosecurity and about confidence score.

- Assign a confidence score from 0 to 1 indicating how certain you are.

Return ONLY this JSON object with no extra text:

{
  "impact_score": <0-5 number>,
  "weight": <1-3 number>,
  "description": "<short reasoning>",
  "confidence": <0 to 1 number>
}

Inputs:
activity_type: ${activity_type}
value: ${value}`;

    const result = await models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ parts: [{ text: prompt }] }],
      // optional: you may add timeout/other params depending on SDK
    });

    const text = result.text || result.output_text || "";

    // Clean JSON - remove markdown/code fences and surrounding text
    const cleaned = text.replace(/```json\n?/gi, "").replace(/```\n?/g, "").trim();
    const jsonStart = cleaned.indexOf("{");
    const jsonEnd = cleaned.lastIndexOf("}");
    if (jsonStart === -1 || jsonEnd === -1) {
      throw new Error("No valid JSON found in AI response");
    }

    const jsonString = cleaned.substring(jsonStart, jsonEnd + 1);
    const parsed = JSON.parse(jsonString);

    // Validate and coerce fields
    const impact_score = Number(parsed.impact_score);
    const weight = Number(parsed.weight);
    const description = (parsed.description || "").toString();
    const confidence = Number(parsed.confidence);

    if (Number.isNaN(impact_score) || Number.isNaN(weight) || Number.isNaN(confidence)) {
      throw new Error("AI returned non-numeric score fields");
    }

    // clamp values to allowed ranges
    const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
    const finalImpact = clamp(Math.round(impact_score), 0, 5);
    const finalWeight = clamp(Math.round(weight), 1, 3);
    const finalConfidence = clamp(Number(confidence), 0, 1);

    return {
      impact_score: finalImpact,
      weight: finalWeight,
      description: description,
      confidence: finalConfidence,
      raw: parsed
    };
  } catch (error) {
    throw new Error(`Activity scoring failed: ${error.message}`);
  }
}

module.exports = { extractAadharFields, scoreActivity };

/**
 * Extract plain text from an image using the generative model's multimodal input.
 * Returns a string with the extracted text.
 */
async function extractTextFromImage(filePath) {
  try {
    const imageBuffer = fs.readFileSync(filePath);
    const imageBase64 = imageBuffer.toString('base64');

    const prompt = `Extract the handwritten or printed text from the provided image. Return ONLY the raw extracted text, no JSON, no explanations.`;

    const result = await models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [{ parts: [{ text: prompt }, { inlineData: { mimeType: 'image/jpeg', data: imageBase64 } }] }]
    });

    const text = result.text || result.output_text || '';
    // strip markdown fences if any and trim
    return text.replace(/```[\s\S]*?```/g, '').trim();
  } catch (error) {
    throw new Error(`Text extraction failed: ${error.message}`);
  }
}

/**
 * Try to infer activity_type from a free text note. Returns null if unsure.
 * This is a lightweight classifier that asks the model to return a single keyword matching the known activity types.
 */
async function inferActivityFromText(text) {
  try {
    const prompt = `Given the following free-form note, return ONLY one keyword identifying the activity type from this list: cleaning, feed_check, water_check, visitor_entry, footbath_change, waste_disposal, vaccination, disease_report, temperature_check, general_note. If none match, return general_note.\n\nNote:\n${text}`;

    const result = await models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [{ parts: [{ text: prompt }] }]
    });

    const out = (result.text || result.output_text || '').trim();
    // Clean and reduce to single word
    const cleaned = out.replace(/[^a-zA-Z_\s]/g, '').split(/\s+/)[0];
    const candidate = cleaned && cleaned.toLowerCase();
    const allowed = new Set(['cleaning', 'feed_check', 'water_check', 'visitor_entry', 'footbath_change', 'waste_disposal', 'vaccination', 'disease_report', 'temperature_check', 'general_note']);
    return allowed.has(candidate) ? candidate : 'general_note';
  } catch (error) {
    // on failure fallback to general_note
    return 'general_note';
  }
}

/**
 * Extract entry and exit dates/times from activity note text using AI.
 * Returns an object with: { entryDate, entryTime, exitDate, exitTime }
 * All values default to null/empty string if not found.
 */
async function extractEntryExitTimes(text) {
  try {
    const prompt = `From the following activity note, extract the entry and exit date/time information.
Return ONLY a JSON object with no markdown, no explanation:
{
  "entryDate": "YYYY-MM-DD" or null,
  "entryTime": "HH:MM:SS" or null,
  "exitDate": "YYYY-MM-DD" or null,
  "exitTime": "HH:MM:SS" or null
}

Activity Note:
${text}`;

    const result = await models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [{ parts: [{ text: prompt }] }]
    });

    const responseText = (result.text || result.output_text || '').trim();
    // Extract JSON from response (remove markdown code blocks if present)
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);

    if (!jsonMatch) {
      return { entryDate: null, entryTime: null, exitDate: null, exitTime: null };
    }

    const parsed = JSON.parse(jsonMatch[0]);

    return {
      entryDate: parsed.entryDate || null,
      entryTime: parsed.entryTime || null,
      exitDate: parsed.exitDate || null,
      exitTime: parsed.exitTime || null
    };
  } catch (error) {
    // On failure, return all nulls
    return { entryDate: null, entryTime: null, exitDate: null, exitTime: null };
  }
}

/**
 * Parse tabular/structured handwritten data and extract individual activity entries.
 * Uses AI to intelligently parse table-like formats and return array of activity objects.
 * Each object contains: { date, time, exitTime, description, activity_type }
 */
async function parseTabularActivityData(text) {
  try {
    const prompt = `You are an expert at parsing handwritten tabular farm activity data.
The farmer has written farm activities in a table or structured list format.
Parse the text and extract EACH ROW/ENTRY as a separate activity.

For each entry, return ONLY a JSON array of objects with NO markdown, NO code blocks, NO explanations.
Each object must have this structure (use null for missing values):
{
  "date": "YYYY-MM-DD" or null,
  "entryTime": "HH:MM:SS" or null,
  "exitTime": "HH:MM:SS" or null,
  "description": "activity description - detailed text for this specific activity" or null,
  "activity_type": "one of: visitor_entry, vehicle_entry, vaccination, mortality, footbath_disinfection, shed_disinfection, water_disinfection, waste_disposal, disease_report, morbidity, egg_production, feed_check, general_note" or null
}

IMPORTANT INSTRUCTIONS:
- Extract EACH distinct activity as a separate entry in the array
- For each activity, identify what type it is (visitor_entry, feed_check, water_disinfection, etc.)
- Each description should ONLY contain information relevant to that specific activity
- Do NOT combine multiple activities into one entry
- Return ONLY the array, like: [{"date":"2025-09-11","entryTime":"08:00:00",...}, {"date":"2025-09-12",...}]

Handwritten Data:
${text}`;

    const result = await models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [{ parts: [{ text: prompt }] }]
    });

    const responseText = (result.text || result.output_text || '').trim();

    // Extract JSON array from response
    const jsonMatch = responseText.match(/\[[\s\S]*\]/);

    if (!jsonMatch) {
      return [];
    }

    const parsed = JSON.parse(jsonMatch[0]);

    // Validate and sanitize the array
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.map(entry => ({
      date: entry.date || null,
      entryTime: entry.entryTime || null,
      exitTime: entry.exitTime || null,
      description: entry.description || '',
      activity_type: entry.activity_type || 'general_note'
    }));
  } catch (error) {
    console.error('Tabular data parsing error:', error.message);
    // On failure, return empty array
    return [];
  }
}

/**
 * Normalize activity data to structured format based on activity_type.
 * Extracts all relevant fields and structures them according to predefined schema.
 * Returns: { activity_json, description, impact_score, weight, confidence }
 * 
 * @param {string} activity_type - Type of activity
 * @param {string} value - User input text
 * @param {object} preExtractedData - Optional pre-extracted dates: { date, time, entryDate, entryTime, exitDate, exitTime }
 */
async function normalizeActivityData(activity_type, value, preExtractedData = null) {
  try {
    // Define structured schema for each activity type
    const schemas = {
      visitor_entry: `{
        "visitor_name": "string",
        "purpose": "string - any purpose description",
        "ppe_used": "enum: yes | no",
        "footbath_used": "enum: yes | no",
        "entry_date": "YYYY-MM-DD",
        "entry_time": "HH:MM:SS",
        "exit_date": "YYYY-MM-DD",
        "exit_time": "HH:MM:SS"
      }`,

      vehicle_entry: `{
        "vehicle_number": "string",
        "purpose": "string - any purpose description",
        "vehicle_disinfected": "enum: yes | no",
        "entry_date": "YYYY-MM-DD",
        "entry_time": "HH:MM:SS",
        "exit_date": "YYYY-MM-DD",
        "exit_time": "HH:MM:SS"
      }`,

      vaccination: `{
        "vaccination_name": "string",
        "location": "enum: poultry_shed_1 | poultry_shed_2 | pig_pen_1 | pig_pen_2",
        "date": "YYYY-MM-DD",
        "time": "HH:MM:SS"
      }`,

      mortality: `{
        "date": "YYYY-MM-DD",
        "count": "number",
        "disposal_method": "string - how disposed",
        "mortality_percent": "number 0-100"
      }`,

      footbath_disinfection: `{
        "location": "enum: poultry_shed_1 | poultry_shed_2 | pig_pen_1 | pig_pen_2",
        "status": "enum: yes | no",
        "date": "YYYY-MM-DD",
        "time": "HH:MM:SS"
      }`,

      shed_disinfection: `{
        "location": "enum: poultry_shed_1 | poultry_shed_2 | pig_pen_1 | pig_pen_2",
        "status": "enum: yes | no",
        "date": "YYYY-MM-DD",
        "time": "HH:MM:SS"
      }`,

      water_disinfection: `{
        "date": "YYYY-MM-DD",
        "time": "HH:MM:SS",
        "chlorine_added": "enum: yes | no"
      }`,

      waste_disposal: `{
        "waste_type": "enum: litter | manure | plastic | feed_waste",
        "location": "enum: poultry_shed_1 | poultry_shed_2 | pig_pen_1 | pig_pen_2",
        "disposal_method": "enum: compost_pit | deep_burial | incineration | vendor_pickup",
        "date": "YYYY-MM-DD",
        "time": "HH:MM:SS"
      }`,

      disease_report: `{
        "location": "enum: poultry_shed_1 | poultry_shed_2 | pig_pen_1 | pig_pen_2",
        "disease_name": "string",
        "date": "YYYY-MM-DD",
        "time": "HH:MM:SS"
      }`,

      morbidity: `{
        "morbidity_reported": "array of strings describing symptoms or observations"
      }`,

      egg_production: `{
        "count_status": "enum: low | medium | high",
        "defect_noticed": "boolean - true if defects noticed, false otherwise"
      }`,

      feed_check: `{
        "location": "enum: poultry_shed_1 | poultry_shed_2 | pig_pen_1 | pig_pen_2",
        "feed_given_percent": "number 0-100",
        "feed_consumed_percent": "number 0-100",
        "date": "YYYY-MM-DD",
        "time": "HH:MM:SS"
      }`,

      general_note: `{
        "location": "enum: poultry_shed_1 | poultry_shed_2 | pig_pen_1 | pig_pen_2",
        "note": "string - free text",
        "date": "YYYY-MM-DD",
        "time": "HH:MM:SS"
      }`,

      inventory_log: `{
        "type": "enum: food | tool",
        "source_of_purchase": "string - vendor/supplier name",
        "date_of_purchase": "YYYY-MM-DD",
        "name_of_product": "string - product name",
        "quantity_of_purchase": "string - quantity with units (e.g., '50 kg', '100 bags')"
      }`
    };

    const schema = schemas[activity_type] || schemas.general_note;

    // Build activity-specific guidelines
    let specificGuidelines = `- Extract dates in YYYY-MM-DD format
- Extract times in HH:MM:SS format
- For enums, use ONLY the exact values provided
- For free text fields, extract relevant information from user input
- For numeric fields, extract numbers or use null if not provided
- impact_score: Consider biosecurity, disease risk, and farm management impact
- weight: Consider importance for daily farm operations
- confidence: Rate how well you understood the user's input (0.5-1.0 range)`;

    // Special handling for morbidity - array of symptoms
    if (activity_type === 'morbidity') {
      specificGuidelines += `
- morbidity_reported MUST be an array of strings
- Each string should describe a symptom or observation (e.g., "lethargy", "coughing", "nasal discharge")
- Extract all symptoms mentioned by user and return as array
- If multiple symptoms mentioned, split them appropriately`;
    }

    // Special handling for egg_production
    if (activity_type === 'egg_production') {
      specificGuidelines += `
- count_status: Use ONLY "low", "medium", or "high"
- defect_noticed: MUST be a boolean (true if defects mentioned, false otherwise)
- Do not use null for these fields`;
    }

    // Special handling for feed_check
    if (activity_type === 'feed_check') {
      specificGuidelines += `
- For feed_given_percent and feed_consumed_percent: MUST extract or calculate percentages (0-100)
- If user provides weight in kg (e.g., "2kg"), estimate the percentage:
  * Standard poultry shed capacity: ~3-5kg per day (assume 5kg max)
  * If "2kg given", calculate as (2/5)*100 = 40%
  * If user says "full", use 100%; "half", use 50%; "quarter", use 25%
  * If user says "2/3rd consumed", convert to percentage (2/3 = 67%)
  * IMPORTANT: Never use null for these fields - always estimate if needed`;
    }

    // Special handling for mortality
    if (activity_type === 'mortality') {
      specificGuidelines += `
- mortality_percent: Calculate as (count / 100) * 100 if total population = 100
- disposal_method: Describe how the dead birds were disposed (e.g., "deep burial", "composting", "vendor pickup")`;
    }

    // Special handling for inventory_log
    if (activity_type === 'inventory_log') {
      specificGuidelines += `
- type: MUST be either "food" or "tool" - infer from context
- source_of_purchase: Extract vendor/supplier name (e.g., "ABC Suppliers", "Local Market", "Rajesh Feeds")
- date_of_purchase: Extract date in YYYY-MM-DD format
- name_of_product: Extract product name (e.g., "Poultry Feed", "Cleaning Brush", "Disinfectant")
- quantity_of_purchase: Extract quantity with units (e.g., "50 kg", "100 pieces", "10 bags")
- IMPORTANT: Never use null for these fields - always extract or infer from user input`;
    }

    const prompt = `You are an expert farm activity analyzer. Parse the following farm activity and extract structured data.

Activity Type: ${activity_type}
User Input: "${value}"

Extract all relevant information and structure it according to this schema:
${schema}

Return ONLY a JSON object with NO markdown, NO code blocks, NO explanations:
{
  "activity_json": {
    // Structured data matching the schema above
    // Use null for fields you cannot determine from the input
    // For enum fields, use exact values from the schema
  },
  "description": "Brief 1-2 sentence professional description of the activity",
  "impact_score": number between 0-5 (0=no impact, 5=critical impact on farm),
  "weight": number between 1-3 (1=routine, 2=important, 3=critical),
  "confidence": number between 0-1 (confidence in extracted data accuracy)
}

Guidelines:
${specificGuidelines}`;

    const result = await models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [{ parts: [{ text: prompt }] }]
    });

    const responseText = (result.text || result.output_text || '').trim();
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);

    if (!jsonMatch) {
      // Fallback: return minimal structure
      return {
        activity_json: getDefaultSchema(activity_type),
        description: value,
        impact_score: 2,
        weight: 1,
        confidence: 0.3
      };
    }

    const parsed = JSON.parse(jsonMatch[0]);

    // Post-process activity_json to fill null dates/times with pre-extracted data or current date/time
    const activity_json = parsed.activity_json || getDefaultSchema(activity_type);
    const now = new Date();
    const defaultDate = now.toISOString().split('T')[0]; // YYYY-MM-DD
    const defaultTime = String(now.getHours()).padStart(2, '0') + ':' +
      String(now.getMinutes()).padStart(2, '0') + ':' +
      String(now.getSeconds()).padStart(2, '0'); // HH:MM:SS

    // Use pre-extracted dates if provided, otherwise use defaults
    const dateToUse = preExtractedData?.date || defaultDate;
    const timeToUse = preExtractedData?.time || defaultTime;
    const entryDateToUse = preExtractedData?.entryDate || dateToUse;
    const entryTimeToUse = preExtractedData?.entryTime || timeToUse;
    const exitDateToUse = preExtractedData?.exitDate || dateToUse;
    const exitTimeToUse = preExtractedData?.exitTime || timeToUse;

    // Fill null date/time fields with appropriate values
    if ('date' in activity_json && activity_json.date === null) {
      activity_json.date = dateToUse;
    }
    if ('time' in activity_json && activity_json.time === null) {
      activity_json.time = timeToUse;
    }

    // Special handling for visitor_entry which has entry_date/entry_time and exit_date/exit_time
    if ('entry_date' in activity_json && activity_json.entry_date === null) {
      activity_json.entry_date = entryDateToUse;
    }
    if ('entry_time' in activity_json && activity_json.entry_time === null) {
      activity_json.entry_time = entryTimeToUse;
    }
    if ('exit_date' in activity_json && activity_json.exit_date === null) {
      activity_json.exit_date = exitDateToUse;
    }
    if ('exit_time' in activity_json && activity_json.exit_time === null) {
      activity_json.exit_time = exitTimeToUse;
    }

    return {
      activity_json,
      description: parsed.description || value,
      impact_score: Math.max(0, Math.min(5, parsed.impact_score || 2)),
      weight: Math.max(1, Math.min(3, parsed.weight || 1)),
      confidence: Math.max(0, Math.min(1, parsed.confidence || 0.5))
    };
  } catch (error) {
    console.error('Activity normalization error:', error.message);
    // Return minimal structure on error with default date/time
    const defaultSchema = getDefaultSchema(activity_type);
    const now = new Date();
    const defaultDate = now.toISOString().split('T')[0];
    const defaultTime = String(now.getHours()).padStart(2, '0') + ':' +
      String(now.getMinutes()).padStart(2, '0') + ':' +
      String(now.getSeconds()).padStart(2, '0');

    // Use pre-extracted dates if provided
    const dateToUse = preExtractedData?.date || defaultDate;
    const timeToUse = preExtractedData?.time || defaultTime;
    const entryDateToUse = preExtractedData?.entryDate || dateToUse;
    const entryTimeToUse = preExtractedData?.entryTime || timeToUse;
    const exitDateToUse = preExtractedData?.exitDate || dateToUse;
    const exitTimeToUse = preExtractedData?.exitTime || timeToUse;

    // Fill date/time with appropriate values
    if ('date' in defaultSchema) defaultSchema.date = dateToUse;
    if ('time' in defaultSchema) defaultSchema.time = timeToUse;
    if ('entry_date' in defaultSchema) defaultSchema.entry_date = entryDateToUse;
    if ('entry_time' in defaultSchema) defaultSchema.entry_time = entryTimeToUse;
    if ('exit_date' in defaultSchema) defaultSchema.exit_date = exitDateToUse;
    if ('exit_time' in defaultSchema) defaultSchema.exit_time = exitTimeToUse;

    return {
      activity_json: defaultSchema,
      description: value,
      impact_score: 2,
      weight: 1,
      confidence: 0.3
    };
  }
}

/**
 * Get default schema template for an activity type
 */
function getDefaultSchema(activity_type) {
  const defaults = {
    visitor_entry: { visitor_name: null, purpose: null, ppe_used: null, footbath_used: null, entry_date: null, entry_time: null, exit_date: null, exit_time: null },
    vehicle_entry: { vehicle_number: null, purpose: null, vehicle_disinfected: null, entry_date: null, entry_time: null, exit_date: null, exit_time: null },
    vaccination: { vaccination_name: null, location: null, date: null, time: null },
    mortality: { date: null, count: 0, disposal_method: null, mortality_percent: 0 },
    footbath_disinfection: { location: null, status: null, date: null, time: null },
    shed_disinfection: { location: null, status: null, date: null, time: null },
    water_disinfection: { date: null, time: null, chlorine_added: null },
    waste_disposal: { waste_type: null, location: null, disposal_method: null, date: null, time: null },
    disease_report: { location: null, disease_name: null, date: null, time: null },
    morbidity: { morbidity_reported: [] },
    egg_production: { count_status: null, defect_noticed: false },
    feed_check: { location: null, feed_given_percent: 0, feed_consumed_percent: 0, date: null, time: null },
    general_note: { location: null, note: null, date: null, time: null }
  };
  return defaults[activity_type] || {};
}

/**
 * Generate AI-powered compliance recommendations based on identified problems
 * @param {Object} problems - Object containing identified issues with counts and details
 * @returns {Promise<Array>} Array of AI-generated recommendations
 */
async function generateComplianceRecommendations(problems) {
  try {
    const prompt = `You are an expert agricultural compliance advisor for livestock farms. Based on the following compliance issues found in farm logs, generate actionable, priority-based recommendations.

Issues Found:
${JSON.stringify(problems, null, 2)}

Generate exactly 3-5 recommendations in JSON format. Each recommendation should have:
1. priority: 'URGENT', 'HIGH', 'MEDIUM', or 'LOW' based on severity
2. title: concise recommendation title (5-10 words)
3. description: detailed explanation of why this matters (2-3 sentences)
4. action_items: array of 2-3 specific actions to take
5. estimated_impact: expected outcome if implemented (e.g., "Reduce mortality by 20%")

Return ONLY valid JSON array, no markdown, no explanation. Example structure:
[
  {
    "priority": "URGENT",
    "title": "Implement Daily Mortality Monitoring",
    "description": "...",
    "action_items": ["...", "..."],
    "estimated_impact": "..."
  }
]`;

    const result = await models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          parts: [{ text: prompt }],
        },
      ],
    });

    const text = result.text || result.output_text;

    // Clean JSON response
    const cleaned = text
      .replace(/```json\n?/gi, "")
      .replace(/```\n?/g, "")
      .trim();

    const jsonStart = cleaned.indexOf("[");
    const jsonEnd = cleaned.lastIndexOf("]");

    if (jsonStart === -1 || jsonEnd === -1) {
      console.error("[COMPLIANCE] No valid JSON found in recommendations");
      return [];
    }

    const jsonString = cleaned.substring(jsonStart, jsonEnd + 1);
    const recommendations = JSON.parse(jsonString);

    console.log("[COMPLIANCE] Generated recommendations:", recommendations.length);
    return recommendations;
  } catch (error) {
    console.error("[COMPLIANCE] Error generating recommendations:", error.message);
    return [];
  }
}

async function analyzeComplianceWithGemini(reportData) {
  try {
    const prompt = `You are an expert veterinary epidemiology assistant for poultry and pigs.

The farm will send you 3–7 days of logs in JSON format.  
These logs can contain:
- sensor_data (temperature, humidity, water intake),
- mortality logs,
- morbidity observations (free-text, including Hindi-English mix),
- egg production defects,
- CCTV activity,
- microphone respiratory audio.

Your job is to strictly analyze risk ONLY among these 8 diseases:

Poultry:
1. Avian Influenza
2. Newcastle Disease
3. Chronic Respiratory Disease
4. Coccidiosis

Pigs:
5. African Swine Fever
6. Classical Swine Fever
7. Foot and Mouth Disease
8. PRRS

The JSON sent by the farmer contains animal_type: ${reportData.animal_type || 'unknown'}.
Analyze only diseases relevant to that animal type.

CRITICAL INSTRUCTIONS:
- Do NOT diagnose anything outside the 8 diseases.
- If multiple diseases match, explain differential diagnosis.
- Treat Hindi-English morbidity observations normally.
- Keep detailed_reasons EXTREMELY SHORT and precise (max 10-12 words per point, 3-5 points total).
- Make implications_for_farmer descriptive but focused (3-4 sentences covering severity, risk, and urgency).
- Provide ONLY ONE action plan (immediate_action_plan) with 5-7 clear steps.
- Provide exactly 2 additional_measures for ongoing prevention.

Return ONLY valid JSON with NO markdown, NO code blocks, NO explanations:

{
  "diseases_at_risk": [
    {
      "disease_name": "string",
      "confidence_level": "high | medium | low",
      "disease_details": "1-2 sentence description of the disease"
    }
  ],
  
  "detailed_reasons": [
    "Short precise point (max 10-12 words)",
    "Another short point",
    "Keep it brief and to the point"
  ],

  "implications_for_farmer": "3-4 descriptive sentences covering: severity level, mortality/spread risk, production impact, and why immediate action is critical.",

  "immediate_action_plan": [
    "Step 1: Clear, actionable instruction",
    "Step 2: ...",
    "Step 3: ...",
    "Step 4: ...",
    "Step 5: ..."
  ],

  "additional_measures": [
    "First preventive measure for ongoing protection",
    "Second preventive measure for long-term biosecurity"
  ]
}

Now analyze the following farm log:

${JSON.stringify(reportData, null, 2)}`;

    const result = await models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [{ parts: [{ text: prompt }] }]
    });

    const responseText = (result.text || result.output_text || '').trim();

    // Extract JSON from response
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);

    if (!jsonMatch) {
      throw new Error('No valid JSON found in Gemini response');
    }

    const parsed = JSON.parse(jsonMatch[0]);

    return {
      diseases_at_risk: parsed.diseases_at_risk || [],
      detailed_reasons: parsed.detailed_reasons || [],
      implications_for_farmer: parsed.implications_for_farmer || '',
      immediate_action_plan: parsed.immediate_action_plan || [],
      additional_measures: parsed.additional_measures || []
    };
  } catch (error) {
    throw new Error(`Disease risk analysis failed: ${error.message}`);
  }
}

module.exports = { extractAadharFields, scoreActivity, extractTextFromImage, inferActivityFromText, extractEntryExitTimes, parseTabularActivityData, normalizeActivityData, generateComplianceRecommendations, analyzeComplianceWithGemini };