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
    const allowed = new Set(['cleaning','feed_check','water_check','visitor_entry','footbath_change','waste_disposal','vaccination','disease_report','temperature_check','general_note']);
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
  "description": "activity description" or null,
  "activity_type": "one of: cleaning, feed_check, water_check, visitor_entry, footbath_change, waste_disposal, vaccination, disease_report, temperature_check, general_note, alert_log" or null
}

Return ONLY the array, like: [{"date":"2025-09-11","entryTime":"08:00:00",...}, {"date":"2025-09-12",...}]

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

module.exports = { extractAadharFields, scoreActivity, extractTextFromImage, inferActivityFromText, extractEntryExitTimes, parseTabularActivityData };