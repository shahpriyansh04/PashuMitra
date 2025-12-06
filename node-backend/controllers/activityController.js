const JsonResponse = require('../helper/JsonResponse');
const ActivityLog = require('../models/ActivityLog');
const Messages = require('../constants/Message');
const { scoreActivity, extractTextFromImage, inferActivityFromText, extractEntryExitTimes, parseTabularActivityData, normalizeActivityData } = require('../helper/geminiHelper');

// Helper function to get current time in HH:MM:SS format
function getCurrentTimeString() {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');
  return `${hours}:${minutes}:${seconds}`;
}

/**
 * Calculate impact_score, weight, confidence, and generate value from activity_json
 * Used for quick entry mode where user provides structured data directly
 */
function calculateMetricsFromActivityJson(activity_type, activity_json) {
  let impact_score = 2;
  let weight = 1;
  let confidence = 0.95; // High confidence since user provided exact data
  let value = '';

  // Generate descriptive value from activity_json based on type
  switch (activity_type) {
    case 'visitor_entry':
      value = `Visitor ${activity_json.visitor_name} entered for ${activity_json.purpose} at ${activity_json.entry_time} on ${activity_json.entry_date}, exited at ${activity_json.exit_time}`;
      impact_score = activity_json.ppe_used === 'no' || activity_json.footbath_used === 'no' ? 4 : 2;
      weight = 2;
      break;

    case 'vehicle_entry':
      value = `Vehicle ${activity_json.vehicle_number} entered for ${activity_json.purpose} at ${activity_json.entry_time} on ${activity_json.entry_date}, exited at ${activity_json.exit_time}`;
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

  return {
    value,
    description: value, // Use generated value as description
    impact_score: Math.max(0, Math.min(5, impact_score)),
    weight: Math.max(1, Math.min(3, weight)),
    confidence
  };
}

exports.createLog = async function (req, res) {
  try {
    let { activity_type, value, activity_json, entryDate, entryTime, exitDate, exitTime } = req.body || {};
    
    // Parse activity_json if it's a string (from form-data)
    if (typeof activity_json === 'string') {
      try {
        activity_json = JSON.parse(activity_json);
      } catch (e) {
        // silently fail if can't parse
      }
    }

    // Validate activity_type is provided
    if (!activity_type) {
      res.locals.data = { isValid: false };
      res.locals.message = 'activity_type is required';
      return new JsonResponse(req, res).jsonError();
    }

    // require authenticated user and use farmer id from token
    if (!req.apiUser || !req.apiUser._id) {
      res.locals.data = { isValid: false };
      res.locals.message = 'authentication required';
      return new JsonResponse(req, res).jsonError();
    }

    let normalized;
    let generatedValue;

    // FLOW 1: If value is provided, use AI parsing (takes precedence)
    if (value) {
      normalized = await normalizeActivityData(activity_type, value);
      generatedValue = value;
    }
    // FLOW 2: If activity_json is provided without value, use quick entry mode
    else if (activity_json) {
      // Validate that activity_json has required fields
      if (typeof activity_json !== 'object' || Object.keys(activity_json).length === 0) {
        res.locals.data = { isValid: false };
        res.locals.message = 'activity_json must be a non-empty object when value is not provided';
        return new JsonResponse(req, res).jsonError();
      }

      // Calculate metrics from activity_json
      const metrics = calculateMetricsFromActivityJson(activity_type, activity_json);

      // Use the provided activity_json directly
      normalized = {
        activity_json,
        description: metrics.description,
        impact_score: metrics.impact_score,
        weight: metrics.weight,
        confidence: metrics.confidence
      };
      generatedValue = metrics.value;
    }
    // Neither value nor activity_json provided
    else {
      res.locals.data = { isValid: false };
      res.locals.message = 'Either value (for AI parsing) or activity_json (for quick entry) must be provided';
      return new JsonResponse(req, res).jsonError();
    }

    // Build log document with normalized data
    const doc = {
      farmer_id: req.apiUser._id,
      activity_type,
      value: generatedValue,
      activity_json: normalized.activity_json,
      description: normalized.description,
      impact_score: normalized.impact_score,
      weight: normalized.weight,
      confidence: normalized.confidence,
      entryDate: entryDate ? new Date(entryDate) : new Date(),
      entryTime: entryTime || getCurrentTimeString(),
      exitDate: exitDate ? new Date(exitDate) : null,
      exitTime: exitTime || '',
      meta: { ...(req.body.meta || {}) }
    };

    const created = await ActivityLog.create(doc);
    new JsonResponse(req, res).jsonSuccess(created, 'Activity logged');
  } catch (error) {
    // AI or DB error
    res.locals.data = { isValid: false };
    res.locals.message = error.message || error;
    new JsonResponse(req, res).jsonError();
  }
};

/**
 * Create an activity log from a handwritten/printed note image.
 * Expects a multipart/form-data upload field named 'note'.
 * Automatically detects and handles tabular data (creates multiple activities if needed).
 */
exports.createFromNote = async function (req, res) {
  try {
    // file is at req.file.path (multer stores disk path)
    if (!req.file || !req.file.path) {
      res.locals.data = { isValid: false };
      res.locals.message = 'note image is required';
      return new JsonResponse(req, res).jsonError();
    }

    if (!req.apiUser || !req.apiUser._id) {
      res.locals.data = { isValid: false };
      res.locals.message = 'authentication required';
      return new JsonResponse(req, res).jsonError();
    }

    // Extract text from image
    const extractedText = await extractTextFromImage(req.file.path);

    // Try to detect if this is tabular data (contains multiple rows with dates/times)
    // Heuristic: if text contains multiple date/time patterns or line breaks with structure
    const isTabular = /(\d{1,2}[\/\-]\d{1,2}|\d{1,2}:\d{2}|\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|january|february|march|april|may|june|july|august|september|october|november|december)\b)/gi.test(extractedText) && 
                      extractedText.split('\n').length > 3;

    let createdActivities = [];

    if (isTabular) {
      // Parse as tabular data - extract multiple activity entries
      const entries = await parseTabularActivityData(extractedText);

      if (entries.length > 0) {
        // Create individual activity logs for each entry
        for (const entry of entries) {
          try {
            // Build entry date/time
            const entryDate = entry.date ? new Date(entry.date) : new Date();
            const entryTime = entry.entryTime || getCurrentTimeString();
            const exitDate = entry.exitTime ? new Date(entry.date || new Date()) : null;
            const exitTime = entry.exitTime || '';

            // Pass pre-extracted date/time to normalizeActivityData
            const preExtractedData = {
              date: entry.date,
              time: entry.entryTime,
              entryDate: entry.date,
              entryTime: entry.entryTime,
              exitDate: entry.date,
              exitTime: entry.exitTime
            };

            // Normalize the individual activity using AI with pre-extracted dates
            const normalized = await normalizeActivityData(
              entry.activity_type || 'general_note',
              entry.description || '',
              preExtractedData
            );

            const doc = {
              farmer_id: req.apiUser._id,
              activity_type: entry.activity_type || 'general_note',
              value: entry.description || extractedText,
              activity_json: normalized.activity_json,
              description: normalized.description,
              impact_score: normalized.impact_score,
              weight: normalized.weight,
              confidence: normalized.confidence,
              entryDate,
              entryTime,
              exitDate,
              exitTime,
              meta: { ...(req.body.meta || {}), source: 'note-tabular', parsed_from_table: true }
            };

            const created = await ActivityLog.create(doc);
            createdActivities.push(created);
          } catch (entryError) {
            console.error('Error creating individual activity:', entryError.message);
            // Continue with next entry if one fails
          }
        }

        if (createdActivities.length > 0) {
          return new JsonResponse(req, res).jsonSuccess(
            { count: createdActivities.length, activities: createdActivities },
            `${createdActivities.length} activities logged from tabular note`
          );
        }
      }
    }

    // Fallback to single activity mode (non-tabular or tabular parsing failed)
    const activity_type = (req.body && req.body.activity_type) ? req.body.activity_type : null;
    const activityTypeToUse = activity_type || await inferActivityFromText(extractedText);
    const value = extractedText;

    // Normalize activity data using AI
    const normalized = await normalizeActivityData(activityTypeToUse, value);

    // Extract entry/exit dates and times from the note text using AI
    const extractedTimes = await extractEntryExitTimes(extractedText);

    // Priority: AI-extracted times from note > user-provided times > defaults
    const entryDate = req.body?.entryDate 
      ? new Date(req.body.entryDate) 
      : (extractedTimes.entryDate ? new Date(extractedTimes.entryDate) : new Date());
    
    const entryTime = req.body?.entryTime 
      ? req.body.entryTime 
      : (extractedTimes.entryTime || getCurrentTimeString());
    
    const exitDate = req.body?.exitDate 
      ? new Date(req.body.exitDate) 
      : (extractedTimes.exitDate ? new Date(extractedTimes.exitDate) : null);
    
    const exitTime = req.body?.exitTime 
      ? req.body.exitTime 
      : (extractedTimes.exitTime || '');

    const doc = {
      farmer_id: req.apiUser._id,
      activity_type: activityTypeToUse,
      value,
      activity_json: normalized.activity_json,
      description: normalized.description,
      impact_score: normalized.impact_score,
      weight: normalized.weight,
      confidence: normalized.confidence,
      entryDate,
      entryTime,
      exitDate,
      exitTime,
      meta: { ...(req.body.meta || {}), source: 'note' }
    };

    const created = await ActivityLog.create(doc);
    new JsonResponse(req, res).jsonSuccess(created, 'Activity logged from note');
  } catch (error) {
    res.locals.data = { isValid: false };
    res.locals.message = error.message || error;
    new JsonResponse(req, res).jsonError();
  }
};

exports.getById = async function (req, res) {
  try {
    const doc = await ActivityLog.findById(req.params.id).exec();
    new JsonResponse(req, res).jsonSuccess(doc, new Messages().SUCCESSFULLY_RECEIVED);
  } catch (error) {
    res.locals.data = { isValid: false };
    res.locals.message = error.message || error;
    new JsonResponse(req, res).jsonError();
  }
};

exports.getByFarmerId = async function (req, res) {
  try {
    let { farmer_id } = req.params;
    // allow special keyword 'me' to fetch logs for the authenticated user
    if ((farmer_id === 'me' || farmer_id === 'self') && req.apiUser && req.apiUser._id) {
      farmer_id = req.apiUser._id;
    }
    const docs = await ActivityLog.find({ farmer_id }).sort({ entryDate: -1 }).exec();
    new JsonResponse(req, res).jsonSuccess(docs, new Messages().SUCCESSFULLY_RECEIVED);
  } catch (error) {
    res.locals.data = { isValid: false };
    res.locals.message = error.message || error;
    new JsonResponse(req, res).jsonError();
  }
};

exports.getAllLogs = async function (req, res) {
  try {
    const docs = await ActivityLog.find({}).sort({ entryDate: -1 }).exec();
    new JsonResponse(req, res).jsonSuccess(docs, new Messages().SUCCESSFULLY_RECEIVED);
  } catch (error) {
    res.locals.data = { isValid: false };
    res.locals.message = error.message || error;
    new JsonResponse(req, res).jsonError();
  }
};

exports.updateById = async function (req, res) {
  try {
    // Parse activity_json if it's provided and is a string
    const updateData = { ...req.body };
    if (updateData.activity_json) {
      try {
        updateData.activity_json = typeof updateData.activity_json === 'string' 
          ? JSON.parse(updateData.activity_json) 
          : updateData.activity_json;
      } catch (parseError) {
        console.warn('Failed to parse activity_json in update:', parseError);
        // Keep original value if parsing fails
      }
    }
    
    const updated = await ActivityLog.findByIdAndUpdate(req.params.id, { $set: updateData }, { new: true }).exec();
    new JsonResponse(req, res).jsonSuccess(updated, new Messages().SUCCESSFULLY_UPDATED);
  } catch (error) {
    res.locals.data = { isValid: false };
    res.locals.message = error.message || error;
    new JsonResponse(req, res).jsonError();
  }
};

exports.deleteById = async function (req, res) {
  try {
    await ActivityLog.findByIdAndDelete(req.params.id).exec();
    new JsonResponse(req, res).jsonSuccess(true, new Messages().SUCCESSFULLY_DELETED);
  } catch (error) {
    res.locals.data = { isValid: false };
    res.locals.message = error.message || error;
    new JsonResponse(req, res).jsonError();
  }
};
