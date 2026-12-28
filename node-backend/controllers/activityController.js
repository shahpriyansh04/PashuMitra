const JsonResponse = require('../helper/JsonResponse');
const ActivityLog = require('../models/ActivityLog');
const DailyChecklist = require('../models/DailyChecklist');
const TrustedSupplier = require('../models/TrustedSupplier');
const Farmer = require('../models/Farmer');
const Messages = require('../constants/Message');
const mongoose = require('mongoose');
const fs = require('fs');
const { calculateMetricsFromActivityJson } = require('../helper/activityMetrics');
const { analyzeWithExpertSystem } = require('../helper/expertSystem');
const { getKey } = require('../helper/requestKeys');
const { demoWeather, demoNoteEntries } = require('../helper/demoAi');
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
 * Get today's date in YYYY-MM-DD format (server timezone)
 */
function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const requiredActivities = (checklist) =>
  ['mortality', 'morbidity', 'footbath_disinfection', 'feed_check', 'egg_production']
    .filter((type) => checklist.animal_type !== 'pig' || type !== 'egg_production');

/**
 * Update daily checklist when an activity is logged
 * Only updates if activity is one of the 5 required types
 */
async function updateDailyChecklist(farmer_id, activity_type, activity_id, animal_type) {
  const REQUIRED_ACTIVITIES = {
    poultry: ['mortality', 'morbidity', 'footbath_disinfection', 'feed_check', 'egg_production'],
    pig: ['mortality', 'morbidity', 'footbath_disinfection', 'feed_check']
  };

  // Check if this activity type is required for daily checklist
  const requiredForType = REQUIRED_ACTIVITIES[animal_type] || REQUIRED_ACTIVITIES.poultry;

  if (!requiredForType.includes(activity_type)) {
    return null; // Not a required activity
  }

  try {
    const today = getTodayDateString();
    const totalRequired = requiredForType.length;

    // Find or create daily checklist for today
    let checklist = await DailyChecklist.findOne({
      farmer_id,
      date: today
    });

    if (!checklist) {
      checklist = await DailyChecklist.create({
        farmer_id,
        date: today,
        animal_type,
        total_required: totalRequired
      });
    }

    // Mark activity as completed if not already done
    if (!checklist.activities[activity_type].completed) {
      checklist.activities[activity_type].completed = true;
      checklist.activities[activity_type].activity_id = activity_id;
      checklist.activities[activity_type].completed_at = new Date();

      // Recalculate completion stats
      let completedCount = 0;
      requiredForType.forEach(type => {
        if (checklist.activities[type].completed) {
          completedCount++;
        }
      });

      checklist.total_completed = completedCount;
      checklist.completion_percentage = Math.round((completedCount / totalRequired) * 100);
      checklist.checklist_completed = completedCount === totalRequired;

      if (checklist.checklist_completed) {
        checklist.completed_at = new Date();
      }

      checklist.updated_at = new Date();
      await checklist.save();
    }

    return {
      date: today,
      animal_type,
      total_required: totalRequired,
      total_completed: checklist.total_completed,
      completion_percentage: checklist.completion_percentage,
      checklist_completed: checklist.checklist_completed,
      pending_activities: requiredForType.filter(type => !checklist.activities[type].completed),
      completed_activities: requiredForType.filter(type => checklist.activities[type].completed)
    };
  } catch (error) {
    console.error('Error updating daily checklist:', error);
    return null;
  }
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
      meta: { ...(req.body.meta || {}), ...(normalized.demo && { source: 'keyword-rules' }) }
    };

    const created = await ActivityLog.create(doc);

    // Get farmer's animal type for daily checklist
    const FarmerModel = mongoose.model('Farmer');
    const farmer = await FarmerModel.findById(req.apiUser._id).select('species').exec();
    const animal_type = farmer?.species?.species_type || 'poultry';

    // Update daily checklist
    const dailyChecklistStatus = await updateDailyChecklist(req.apiUser._id, activity_type, created._id, animal_type);

    // Build response with daily checklist info
    const response = {
      activity: created,
      daily_checklist: dailyChecklistStatus,
      demo: Boolean(normalized.demo)
    };

    new JsonResponse(req, res).jsonSuccess(response, 'Activity logged');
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

    // Without a Gemini key the photo cannot be read. Show the sample note's
    // entries, marked as demo and not saved, so no invented record enters the log.
    if (!getKey('gemini')) {
      const activities = demoNoteEntries();
      return new JsonResponse(req, res).jsonSuccess(
        { count: activities.length, activities, demo: true },
        'Demo reading of the sample note (not saved)'
      );
    }

    // Extract text from image
    const extractedText = await extractTextFromImage(req.file.path, req.file.mimetype);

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
            if (entryError.provider) throw entryError;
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
  } finally {
    if (req.file?.path) fs.promises.unlink(req.file.path).catch(() => {});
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
    delete updateData.farmer_id;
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

    const updated = await ActivityLog.findOneAndUpdate({ _id: req.params.id, farmer_id: req.apiUser._id }, { $set: updateData }, { new: true }).exec();
    new JsonResponse(req, res).jsonSuccess(updated, new Messages().SUCCESSFULLY_UPDATED);
  } catch (error) {
    res.locals.data = { isValid: false };
    res.locals.message = error.message || error;
    new JsonResponse(req, res).jsonError();
  }
};

exports.deleteById = async function (req, res) {
  try {
    await ActivityLog.findOneAndDelete({ _id: req.params.id, farmer_id: req.apiUser._id }).exec();
    new JsonResponse(req, res).jsonSuccess(true, new Messages().SUCCESSFULLY_DELETED);
  } catch (error) {
    res.locals.data = { isValid: false };
    res.locals.message = error.message || error;
    new JsonResponse(req, res).jsonError();
  }
};

/**
 * Get compliance report for a farmer between two dates
 * Includes: mortality, disease_report, morbidity, egg_production
 * Filters logs based on activity_json date field
 */
exports.getComplianceReport = async function (req, res) {
  try {
    // Get farmer_id from authenticated user
    if (!req.apiUser || !req.apiUser._id) {
      res.locals.data = { isValid: false };
      res.locals.message = 'authentication required';
      return new JsonResponse(req, res).jsonError();
    }

    // scores_only: rule scores without any Gemini call (dashboard summary)
    const { start_date, end_date, scores_only } = req.body || {};

    // Validate dates
    if (!start_date || !end_date) {
      res.locals.data = { isValid: false };
      res.locals.message = 'start_date and end_date are required (format: YYYY-MM-DD)';
      return new JsonResponse(req, res).jsonError();
    }

    const startDate = new Date(start_date);
    const endDate = new Date(end_date);

    if (isNaN(startDate) || isNaN(endDate)) {
      res.locals.data = { isValid: false };
      res.locals.message = 'Invalid date format. Use YYYY-MM-DD';
      return new JsonResponse(req, res).jsonError();
    }

    // Fetch farmer to get animal_type/species_type
    const FarmerModel = mongoose.model('Farmer');
    const farmer = await FarmerModel.findById(req.apiUser._id).exec();

    if (!farmer) {
      res.locals.data = { isValid: false };
      res.locals.message = 'Farmer not found';
      return new JsonResponse(req, res).jsonError();
    }

    const animal_type = farmer.species?.species_type || 'unknown';

    // Fetch all activity logs for this farmer
    const logs = await ActivityLog.find({ farmer_id: req.apiUser._id }).exec();

    // Filter logs by date and categorize by activity type
    const mortality = [];
    const disease_report = [];
    const morbidity_map = {}; // Map to group observations by date
    const egg_production = [];

    logs.forEach(log => {
      const activityJson = log.activity_json || {};
      // Morbidity and egg entries carry no date of their own: use the day they were logged
      const dateStr = activityJson.date || log.entryDate?.toISOString().split('T')[0];
      const logDate = dateStr ? new Date(dateStr) : null;

      // Check if log date falls within range
      if (!logDate || logDate < startDate || logDate > endDate) {
        return;
      }

      // Categorize by activity type
      if (log.activity_type === 'mortality') {
        mortality.push({
          date: dateStr,
          count: activityJson.count || 0,
          disposal_method: activityJson.disposal_method || 'NA',
          mortality_percent: activityJson.mortality_percent || 0
        });
      } else if (log.activity_type === 'disease_report') {
        disease_report.push({
          date: dateStr,
          disease_name: activityJson.disease_name || 'Unknown',
          location: activityJson.location || 'NA'
        });
      } else if (log.activity_type === 'morbidity') {
        // Group observations by date
        if (!morbidity_map[dateStr]) {
          morbidity_map[dateStr] = [];
        }
        // Add observations from this log
        if (Array.isArray(activityJson.morbidity_reported)) {
          morbidity_map[dateStr] = [...morbidity_map[dateStr], ...activityJson.morbidity_reported];
        }
      } else if (log.activity_type === 'egg_production') {
        egg_production.push({
          date: dateStr,
          count_status: activityJson.count_status || 'NA',
          defect_noticed: activityJson.defect_noticed === true || activityJson.defect_noticed === 'yes'
        });
      }
    });

    // Convert morbidity map to array format
    const morbidity = Object.keys(morbidity_map).map(date => ({
      date,
      observations: morbidity_map[date]
    }));

    // Readings sent by the farm's devices. Empty when the farm has none.
    const { sensor_data, cctv_activity, microphone_audio } = await getDeviceReadings(req.apiUser._id, start_date, end_date);

    // The engine compares days in order
    const byDate = (a, b) => a.date.localeCompare(b.date);
    [mortality, disease_report, morbidity, egg_production].forEach((list) => list.sort(byDate));

    // Calculate days
    const days = Math.floor((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1;

    // Build compliance report data
    const report = {
      animal_type,
      data_period: {
        start_date,
        end_date,
        days
      },
      sensor_data,
      mortality,
      disease_report,
      morbidity,
      egg_production,
      cctv_activity,
      microphone_audio
    };

    // Fixed rules score the diseases; Gemini only words the result when a key is present
    const diseaseAnalysis = await analyzeWithExpertSystem(report, { useGemini: !scores_only });

    // Build final response with both data and analysis
    const finalResponse = {
      compliance_data: report,
      disease_risk_analysis: diseaseAnalysis
    };

    new JsonResponse(req, res).jsonSuccess(finalResponse, 'Compliance report generated with disease risk analysis');
  } catch (error) {
    res.locals.data = { isValid: false };
    res.locals.message = error.message || error;
    new JsonResponse(req, res).jsonError();
  }
};

/**
 * Sensor, camera and microphone readings of one farm between two dates.
 * Devices post them to /sensor/create with farmer_id, kind, date and time.
 */
async function getDeviceReadings(farmer_id, start_date, end_date) {
  const readings = await require('../db').db().collection('sensor').find({
    'sensorData.farmer_id': String(farmer_id),
    'sensorData.date': { $gte: start_date, $lte: end_date }
  }).sort({ 'sensorData.date': 1, 'sensorData.time': 1 }).toArray();

  const ofKind = (kind) => readings
    .filter((reading) => reading.sensorData.kind === kind)
    .map(({ sensorData: { farmer_id: _owner, kind: _kind, ...reading } }) => reading);

  return {
    sensor_data: ofKind('environment'),
    cctv_activity: ofKind('cctv'),
    microphone_audio: ofKind('microphone')
  };
}

/**
 * Create multiple activity logs in bulk
 * Accepts an array of activity objects
 */
exports.createLogBulk = async function (req, res) {
  try {
    // Get farmer_id from authenticated user
    if (!req.apiUser || !req.apiUser._id) {
      res.locals.data = { isValid: false };
      res.locals.message = 'authentication required';
      return new JsonResponse(req, res).jsonError();
    }

    const { activities } = req.body || {};

    // Validate activities array
    if (!Array.isArray(activities)) {
      res.locals.data = { isValid: false };
      res.locals.message = 'activities must be an array';
      return new JsonResponse(req, res).jsonError();
    }

    if (activities.length === 0) {
      res.locals.data = { isValid: false };
      res.locals.message = 'activities array cannot be empty';
      return new JsonResponse(req, res).jsonError();
    }

    const results = [];
    const errors = [];

    // Process each activity
    for (let i = 0; i < activities.length; i++) {
      const activity = activities[i];

      try {
        const { activity_type, value, activity_json, entryDate, entryTime, exitDate, exitTime } = activity;

        // Validate activity_type is provided
        if (!activity_type) {
          errors.push({
            index: i,
            error: 'activity_type is required'
          });
          continue;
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
            errors.push({
              index: i,
              error: 'activity_json must be a non-empty object when value is not provided'
            });
            continue;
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
        } else {
          errors.push({
            index: i,
            error: 'Either value (for AI parsing) or activity_json (for quick entry) must be provided'
          });
          continue;
        }

        // Create the activity log document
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
          meta: { source: 'bulk-create' }
        };

        const created = await ActivityLog.create(doc);
        results.push({
          index: i,
          success: true,
          id: created._id,
          activity_type: created.activity_type
        });
      } catch (err) {
        errors.push({
          index: i,
          error: err.message || 'Failed to create activity'
        });
      }
    }

    // Build response
    const response = {
      total: activities.length,
      created: results.length,
      failed: errors.length,
      results,
      errors: errors.length > 0 ? errors : undefined
    };

    new JsonResponse(req, res).jsonSuccess(response, 'Bulk activity creation completed');
  } catch (error) {
    res.locals.data = { isValid: false };
    res.locals.message = error.message || error;
    new JsonResponse(req, res).jsonError();
  }
};

/**
 * Get today's daily checklist for authenticated farmer
 */
exports.getTodayChecklist = async function (req, res) {
  try {
    if (!req.apiUser || !req.apiUser._id) {
      res.locals.data = { isValid: false };
      res.locals.message = 'authentication required';
      return new JsonResponse(req, res).jsonError();
    }

    const today = getTodayDateString();

    const checklist = await DailyChecklist.findOne({
      farmer_id: req.apiUser._id,
      date: today
    }).populate('activities.mortality.activity_id activities.morbidity.activity_id activities.footbath_disinfection.activity_id activities.feed_check.activity_id activities.egg_production.activity_id', 'activity_type description').exec();

    if (!checklist) {
      // Return template for today if not yet created
      const FarmerModel = mongoose.model('Farmer');
      const farmer = await FarmerModel.findById(req.apiUser._id).select('species').exec();
      const animal_type = farmer?.species?.species_type || 'poultry';

      const template = {
        date: today,
        animal_type,
        total_required: animal_type === 'pig' ? 4 : 5,
        total_completed: 0,
        completion_percentage: 0,
        checklist_completed: false,
        pending_activities: animal_type === 'pig'
          ? ['mortality', 'morbidity', 'footbath_disinfection', 'feed_check']
          : ['mortality', 'morbidity', 'footbath_disinfection', 'feed_check', 'egg_production'],
        completed_activities: [],
        message: 'No activities logged yet today'
      };

      return new JsonResponse(req, res).jsonSuccess(template, 'Today\'s checklist template');
    }

    const response = {
      date: checklist.date,
      animal_type: checklist.animal_type,
      total_required: checklist.total_required,
      total_completed: checklist.total_completed,
      completion_percentage: checklist.completion_percentage,
      checklist_completed: checklist.checklist_completed,
      completed_at: checklist.completed_at,
      activities: checklist.activities,
      pending_activities: requiredActivities(checklist).filter(
        type => !checklist.activities[type].completed
      ),
      completed_activities: requiredActivities(checklist).filter(
        type => checklist.activities[type].completed
      )
    };

    new JsonResponse(req, res).jsonSuccess(response, 'Today\'s daily checklist');
  } catch (error) {
    res.locals.data = { isValid: false };
    res.locals.message = error.message || error;
    new JsonResponse(req, res).jsonError();
  }
};

/**
 * Get daily checklist for a specific date
 */
exports.getChecklistByDate = async function (req, res) {
  try {
    if (!req.apiUser || !req.apiUser._id) {
      res.locals.data = { isValid: false };
      res.locals.message = 'authentication required';
      return new JsonResponse(req, res).jsonError();
    }

    const { date } = req.params;

    // Validate date format YYYY-MM-DD
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      res.locals.data = { isValid: false };
      res.locals.message = 'Invalid date format. Use YYYY-MM-DD';
      return new JsonResponse(req, res).jsonError();
    }

    const checklist = await DailyChecklist.findOne({
      farmer_id: req.apiUser._id,
      date
    }).populate('activities.mortality.activity_id activities.morbidity.activity_id activities.footbath_disinfection.activity_id activities.feed_check.activity_id activities.egg_production.activity_id', 'activity_type description').exec();

    if (!checklist) {
      res.locals.data = { isValid: false };
      res.locals.message = `No checklist found for date ${date}`;
      return new JsonResponse(req, res).jsonError();
    }

    const response = {
      date: checklist.date,
      animal_type: checklist.animal_type,
      total_required: checklist.total_required,
      total_completed: checklist.total_completed,
      completion_percentage: checklist.completion_percentage,
      checklist_completed: checklist.checklist_completed,
      completed_at: checklist.completed_at,
      activities: checklist.activities,
      pending_activities: requiredActivities(checklist).filter(
        type => !checklist.activities[type].completed
      ),
      completed_activities: requiredActivities(checklist).filter(
        type => checklist.activities[type].completed
      )
    };

    new JsonResponse(req, res).jsonSuccess(response, `Checklist for ${date}`);
  } catch (error) {
    res.locals.data = { isValid: false };
    res.locals.message = error.message || error;
    new JsonResponse(req, res).jsonError();
  }
};

/**
 * Get monthly checklist summary - shows completion stats for entire month
 */
exports.getMonthlyChecklistSummary = async function (req, res) {
  try {
    if (!req.apiUser || !req.apiUser._id) {
      res.locals.data = { isValid: false };
      res.locals.message = 'authentication required';
      return new JsonResponse(req, res).jsonError();
    }

    const { year, month } = req.params;

    // Validate inputs
    if (!/^\d{4}$/.test(year) || !/^\d{1,2}$/.test(month)) {
      res.locals.data = { isValid: false };
      res.locals.message = 'Invalid format. Use year=YYYY and month=MM';
      return new JsonResponse(req, res).jsonError();
    }

    const monthStr = String(month).padStart(2, '0');
    const datePrefix = `${year}-${monthStr}`;

    // Get all checklists for the month
    const checklists = await DailyChecklist.find({
      farmer_id: req.apiUser._id,
      date: { $regex: `^${datePrefix}` }
    }).sort({ date: 1 }).exec();

    if (checklists.length === 0) {
      res.locals.data = { isValid: false };
      res.locals.message = `No checklists found for ${year}-${monthStr}`;
      return new JsonResponse(req, res).jsonError();
    }

    // Calculate statistics
    const totalDays = checklists.length;
    const completedDays = checklists.filter(c => c.checklist_completed).length;
    const averageCompletion = Math.round(
      checklists.reduce((sum, c) => sum + c.completion_percentage, 0) / totalDays
    );

    // Activity-wise completion count
    const activityCompletion = {};
    checklists.forEach(c => {
      Object.keys(c.activities).forEach(activity => {
        if (!activityCompletion[activity]) {
          activityCompletion[activity] = { completed: 0, total: 0 };
        }
        activityCompletion[activity].total++;
        if (c.activities[activity].completed) {
          activityCompletion[activity].completed++;
        }
      });
    });

    const activityCompletionStats = Object.entries(activityCompletion).map(([activity, stats]) => ({
      activity,
      completed: stats.completed,
      total: stats.total,
      percentage: Math.round((stats.completed / stats.total) * 100)
    }));

    const response = {
      period: `${year}-${monthStr}`,
      total_days: totalDays,
      completed_days: completedDays,
      incomplete_days: totalDays - completedDays,
      average_completion_percentage: averageCompletion,
      compliance_rate: Math.round((completedDays / totalDays) * 100),
      activity_completion_stats: activityCompletionStats,
      daily_breakdown: checklists.map(c => ({
        date: c.date,
        completion_percentage: c.completion_percentage,
        checklist_completed: c.checklist_completed
      }))
    };

    new JsonResponse(req, res).jsonSuccess(response, `Monthly summary for ${year}-${monthStr}`);
  } catch (error) {
    res.locals.data = { isValid: false };
    res.locals.message = error.message || error;
    new JsonResponse(req, res).jsonError();
  }
};

/**
 * Get activities by type for a farmer identified by phone number
 * Requires authentication
 */
exports.getActivitiesByTypeAndPhone = async function (req, res) {
  try {
    if (!req.apiUser || !req.apiUser._id) {
      res.locals.data = { isValid: false };
      res.locals.message = 'Authentication required';
      return new JsonResponse(req, res).jsonError();
    }

    const { phone, activity_type } = req.params;

    // Validate inputs
    if (!phone) {
      res.locals.data = { isValid: false };
      res.locals.message = 'Phone number is required';
      return new JsonResponse(req, res).jsonError();
    }

    if (!activity_type) {
      res.locals.data = { isValid: false };
      res.locals.message = 'Activity type is required';
      return new JsonResponse(req, res).jsonError();
    }

    // Find farmer by phone
    const Farmer = require('../models/Farmer');
    const farmer = await Farmer.findByPhone(phone);

    if (!farmer) {
      res.locals.data = { isValid: false };
      res.locals.message = `No farmer found with phone number ${phone}`;
      return new JsonResponse(req, res).jsonError();
    }

    // Fetch activities for this farmer with the specified activity_type
    const activities = await ActivityLog.find({
      farmer_id: farmer._id,
      activity_type: activity_type
    }).sort({ entryDate: -1 }).exec();

    const response = {
      farmer_id: farmer._id,
      phone: phone,
      activity_type: activity_type,
      total_activities: activities.length,
      activities: activities
    };

    new JsonResponse(req, res).jsonSuccess(response, `${activities.length} ${activity_type} activities found`);
  } catch (error) {
    res.locals.data = { isValid: false };
    res.locals.message = error.message || error;
    new JsonResponse(req, res).jsonError();
  }
};

/**
 * Create an inventory log for tracking product purchases
 * Checks if source of purchase is new (within last 21 days for same type)
 * Supports both AI parsing (value) and structured data (activity_json)
 */
exports.createInventoryLog = async function (req, res) {
  try {
    console.log('=== [INVENTORY] createInventoryLog START ===');
    console.log('Request body:', JSON.stringify(req.body, null, 2));

    // Get farmer_id from authenticated user
    if (!req.apiUser || !req.apiUser._id) {
      res.locals.data = { isValid: false };
      res.locals.message = 'authentication required';
      return new JsonResponse(req, res).jsonError();
    }

    let { activity_type, value, activity_json } = req.body || {};

    // Validate activity_type
    if (!activity_type) {
      console.log('❌ Validation failed: activity_type is required');
      res.locals.data = { isValid: false };
      res.locals.message = 'activity_type is required';
      return new JsonResponse(req, res).jsonError();
    }

    // Ensure activity_type is inventory_log
    if (activity_type !== 'inventory_log') {
      console.log('❌ Validation failed: activity_type must be inventory_log');
      res.locals.data = { isValid: false };
      res.locals.message = 'activity_type must be inventory_log';
      return new JsonResponse(req, res).jsonError();
    }

    let normalized;
    let generatedValue;

    // FLOW 1: If value is provided, use AI parsing
    if (value) {
      console.log('📝 Using AI parsing for value:', value);
      normalized = await normalizeActivityData(activity_type, value);
      generatedValue = value;
    }
    // FLOW 2: If activity_json is provided, use structured data
    else if (activity_json) {
      console.log('📋 Using structured data mode');

      // Validate required fields in activity_json
      const requiredFields = ['type', 'source_of_purchase', 'date_of_purchase', 'name_of_product', 'quantity_of_purchase'];
      const missingFields = requiredFields.filter(field => !activity_json[field]);

      if (missingFields.length > 0) {
        console.log('❌ Validation failed: Missing fields:', missingFields);
        res.locals.data = { isValid: false };
        res.locals.message = `Missing required fields: ${missingFields.join(', ')}`;
        return new JsonResponse(req, res).jsonError();
      }

      // Validate type is either 'food' or 'tool'
      if (!['food', 'tool'].includes(activity_json.type)) {
        console.log('❌ Validation failed: type must be food or tool');
        res.locals.data = { isValid: false };
        res.locals.message = 'type must be either "food" or "tool"';
        return new JsonResponse(req, res).jsonError();
      }

      // Generate description from activity_json
      const description = `Purchased ${activity_json.quantity_of_purchase} of ${activity_json.name_of_product} from ${activity_json.source_of_purchase} on ${activity_json.date_of_purchase}`;

      normalized = {
        activity_json,
        description,
        impact_score: 1,
        weight: 1,
        confidence: 0.95
      };
      generatedValue = description;
    }
    // Neither value nor activity_json provided
    else {
      console.log('❌ Validation failed: Either value or activity_json must be provided');
      res.locals.data = { isValid: false };
      res.locals.message = 'Either value (for AI parsing) or activity_json (for structured data) must be provided';
      return new JsonResponse(req, res).jsonError();
    }

    console.log('✅ Normalized data:', JSON.stringify(normalized, null, 2));

    // Check if supplier is in trusted list
    console.log('🔍 Checking if supplier is trusted...');
    const inventoryType = normalized.activity_json?.type;
    const sourceOfPurchase = normalized.activity_json?.source_of_purchase;

    let isTrustedSource = false;

    if (!inventoryType || !sourceOfPurchase) {
      console.log('⚠️ Missing type or source for trusted check');
    } else {
      console.log('� Looking up supplier:', { type: inventoryType, source: sourceOfPurchase });

      // Check if this supplier is in trusted list and active
      const trustedEntry = await TrustedSupplier.findOne({
        farmer_id: req.apiUser._id,
        type: inventoryType,
        source_of_purchase: sourceOfPurchase.toLowerCase(),
        status: 'active'
      }).exec();

      if (trustedEntry) {
        console.log('✅ Found in trusted suppliers list');
        isTrustedSource = true;
      } else {
        console.log('❌ Not in trusted suppliers list - this is a NEW source');
        isTrustedSource = false;
      }
    }

    // Create the activity log document
    const doc = {
      farmer_id: req.apiUser._id,
      activity_type: 'inventory_log',
      value: generatedValue,
      activity_json: normalized.activity_json,
      description: normalized.description,
      impact_score: normalized.impact_score,
      weight: normalized.weight,
      confidence: normalized.confidence,
      entryDate: new Date(),
      entryTime: getCurrentTimeString(),
      meta: { source: 'inventory-log' }
    };

    console.log('💾 Saving document:', JSON.stringify(doc, null, 2));
    const created = await ActivityLog.create(doc);
    console.log('✅ Inventory log created with ID:', created._id);

    const response = {
      activity: created,
      isNewSource: !isTrustedSource
    };

    if (isTrustedSource) {
      // Same source as before - return 200
      console.log('✅ Source is trusted - returning 200');
      console.log('=== [INVENTORY] createInventoryLog SUCCESS (TRUSTED SOURCE) ===');
      res.status(200).json({
        status: 'success',
        data: response,
        message: 'Inventory log created successfully'
      });
    } else {
      // New source - return 409 Conflict
      console.log('⚠️ New source detected - returning 409');
      console.log('=== [INVENTORY] createInventoryLog NEW SOURCE (409) ===');
      res.status(409).json({
        status: 'conflict',
        data: response,
        message: 'Inventory log created. New source detected - please verify product safety'
      });
    }
  } catch (error) {
    console.log('❌ [INVENTORY] createInventoryLog ERROR:', error.message);
    console.log('Stack trace:', error.stack);

    res.locals.data = { isValid: false };
    res.locals.message = error.message || error;
    new JsonResponse(req, res).jsonError();
  }
};

/**
 * Create a trusted supplier entry manually
 * Farmer can add suppliers they trust
 */
exports.createTrustedSupplier = async function (req, res) {
  try {
    console.log('=== [TRUSTED-SUPPLIER] createTrustedSupplier START ===');
    console.log('Request body:', JSON.stringify(req.body, null, 2));

    // Get farmer_id from authenticated user
    if (!req.apiUser || !req.apiUser._id) {
      res.locals.data = { isValid: false };
      res.locals.message = 'authentication required';
      return new JsonResponse(req, res).jsonError();
    }

    const { type, source_of_purchase, notes } = req.body || {};

    // Validate inputs
    if (!type || !source_of_purchase) {
      console.log('❌ Validation failed: type and source_of_purchase are required');
      res.locals.data = { isValid: false };
      res.locals.message = 'type and source_of_purchase are required';
      return new JsonResponse(req, res).jsonError();
    }

    // Validate type is either 'food' or 'tool'
    if (!['food', 'tool'].includes(type)) {
      console.log('❌ Validation failed: type must be food or tool');
      res.locals.data = { isValid: false };
      res.locals.message = 'type must be either "food" or "tool"';
      return new JsonResponse(req, res).jsonError();
    }

    console.log('📋 Creating trusted supplier:', { type, source_of_purchase });

    // Check if this supplier already exists for this farmer
    const existing = await TrustedSupplier.findOne({
      farmer_id: req.apiUser._id,
      type,
      source_of_purchase: source_of_purchase.toLowerCase()
    }).exec();

    if (existing) {
      console.log('⚠️ Supplier already exists in trusted list');

      // If blocked, reactivate it
      if (existing.status === 'blocked') {
        console.log('🔄 Reactivating previously blocked supplier');
        existing.status = 'active';
        existing.updated_at = new Date();
        await existing.save();

        console.log('✅ Supplier reactivated');
        console.log('=== [TRUSTED-SUPPLIER] createTrustedSupplier REACTIVATED ===');
        return new JsonResponse(req, res).jsonSuccess(existing, 'Supplier reactivated successfully');
      } else {
        console.log('ℹ️ Supplier already active');
        console.log('=== [TRUSTED-SUPPLIER] createTrustedSupplier ALREADY EXISTS ===');
        res.locals.data = { isValid: false };
        res.locals.message = 'Supplier already in trusted list';
        return new JsonResponse(req, res).jsonError();
      }
    }

    // Create new trusted supplier
    const trustedSupplier = await TrustedSupplier.create({
      farmer_id: req.apiUser._id,
      type,
      source_of_purchase: source_of_purchase.toLowerCase(),
      notes: notes || '',
      status: 'active'
    });

    console.log('✅ Trusted supplier created with ID:', trustedSupplier._id);
    console.log('=== [TRUSTED-SUPPLIER] createTrustedSupplier SUCCESS ===');

    new JsonResponse(req, res).jsonSuccess(trustedSupplier, 'Supplier added to trusted list');
  } catch (error) {
    console.log('❌ [TRUSTED-SUPPLIER] createTrustedSupplier ERROR:', error.message);
    console.log('Stack trace:', error.stack);

    // Handle duplicate key error
    if (error.code === 11000) {
      console.log('⚠️ Duplicate key error - supplier already exists');
      res.locals.data = { isValid: false };
      res.locals.message = 'Supplier already in trusted list';
      return new JsonResponse(req, res).jsonError();
    }

    res.locals.data = { isValid: false };
    res.locals.message = error.message || error;
    new JsonResponse(req, res).jsonError();
  }
};

/**
 * Check inventory for a specific product (by type and name)
 * Returns total quantity from last 30 days
 * Returns 0 if product not found
 */
exports.checkInventoryProduct = async function (req, res) {
  try {
    console.log('=== [INVENTORY-CHECK] checkInventoryProduct START ===');
    console.log('Request params:', req.params);

    // Get farmer_id from authenticated user
    if (!req.apiUser || !req.apiUser._id) {
      res.locals.data = { isValid: false };
      res.locals.message = 'authentication required';
      return new JsonResponse(req, res).jsonError();
    }

    const { type, product_name } = req.params;

    // Validate inputs
    if (!type || !product_name) {
      console.log('❌ Validation failed: type and product_name are required');
      res.locals.data = { isValid: false };
      res.locals.message = 'type and product_name are required';
      return new JsonResponse(req, res).jsonError();
    }

    // Validate type is either 'food' or 'tool'
    if (!['food', 'tool'].includes(type)) {
      console.log('❌ Validation failed: type must be food or tool');
      res.locals.data = { isValid: false };
      res.locals.message = 'type must be either "food" or "tool"';
      return new JsonResponse(req, res).jsonError();
    }

    console.log('🔍 Searching for product:', { type, product_name });

    // Calculate date 30 days ago
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    console.log('📅 Searching in last 30 days from:', thirtyDaysAgo);

    // Query for inventory logs matching type and product name in last 30 days
    const inventoryLogs = await ActivityLog.find({
      farmer_id: req.apiUser._id,
      activity_type: 'inventory_log',
      entryDate: { $gte: thirtyDaysAgo },
      'activity_json.type': type,
      'activity_json.name_of_product': { $regex: product_name, $options: 'i' } // case-insensitive search
    }).exec();

    console.log('📊 Found', inventoryLogs.length, 'matching inventory logs');

    let totalQuantity = 0;
    let quantityFound = false;

    // Sum up quantities from all matching logs
    inventoryLogs.forEach(log => {
      const quantityStr = log.activity_json?.quantity_of_purchase || '0';
      console.log('📦 Log quantity string:', quantityStr);

      // Extract numeric value from quantity string (e.g., "50 kg" -> 50)
      const quantityMatch = quantityStr.match(/\d+\.?\d*/);
      if (quantityMatch) {
        const quantity = parseFloat(quantityMatch[0]);
        totalQuantity += quantity;
        quantityFound = true;
        console.log('✅ Extracted quantity:', quantity, '| Running total:', totalQuantity);
      }
    });

    console.log('✅ Total quantity calculated:', totalQuantity);
    console.log('=== [INVENTORY-CHECK] checkInventoryProduct SUCCESS ===');

    const response = {
      found: quantityFound,
      type: type,
      product_name: product_name,
      quantity: totalQuantity,
      period_days: 30,
      logs_count: inventoryLogs.length
    };

    new JsonResponse(req, res).jsonSuccess(response, 'Inventory check completed');
  } catch (error) {
    console.log('❌ [INVENTORY-CHECK] checkInventoryProduct ERROR:', error.message);
    console.log('Stack trace:', error.stack);

    res.locals.data = { isValid: false };
    res.locals.message = error.message || error;
    new JsonResponse(req, res).jsonError();
  }
};

/**
 * Get weather data based on farmer's pincode from profile
 * Uses farmer_id from JWT token to fetch pincode, then fetches weather
 */
exports.getWeatherByPincode = async (req, res) => {
  try {
    console.log('[WEATHER] Fetching weather for farmer:', req.apiUser._id);

    if (!req.apiUser || !req.apiUser._id) {
      res.locals.data = { isValid: false };
      res.locals.message = 'Unauthorized - invalid token';
      return new JsonResponse(req, res).jsonError();
    }

    const farmer_id = req.apiUser._id;

    // 1. Fetch farmer profile to get pincode
    const FarmerModel = mongoose.model('Farmer');
    const farmer = await FarmerModel.findById(farmer_id).select('location').exec();

    if (!farmer || !farmer.location) {
      res.locals.data = { isValid: false };
      res.locals.message = 'Farmer profile not found';
      return new JsonResponse(req, res).jsonError();
    }

    const { pincode, district, state, village } = farmer.location;

    if (!district && !pincode) {
      res.locals.data = { isValid: false };
      res.locals.message = 'No location data found in farmer profile';
      return new JsonResponse(req, res).jsonError();
    }

    console.log('[WEATHER] Farmer location - Pincode:', pincode, 'District:', district, 'State:', state);

    const weatherKey = getKey('weather');
    if (!weatherKey) {
      return new JsonResponse(req, res).jsonSuccess({
        farmer_profile: { pincode, district, state, village },
        weather: demoWeather(district || pincode),
        last_updated: new Date().toISOString(),
        demo: true
      }, 'Sample weather (no weather key configured)');
    }

    // 2. Fetch weather using district (more reliable than pincode)
    const axios = require('axios');
    const locationQuery = district || pincode; // Use district if available, else pincode
    const weatherUrl = `https://api.weatherapi.com/v1/current.json?key=${weatherKey}&q=${encodeURIComponent(locationQuery)}`;

    console.log('[WEATHER] Fetching from API with location:', locationQuery);
    
    let weatherRes;
    try {
      weatherRes = await axios.get(weatherUrl);
    } catch (axiosError) {
      console.log('[WEATHER] API Error:', axiosError.response?.status, axiosError.response?.data);
      res.locals.data = { isValid: false };
      res.locals.message = `Weather API error: ${axiosError.response?.data?.error?.message || 'Location not found'}`;
      return new JsonResponse(req, res).jsonError();
    }

    const weatherData = {
      location: weatherRes.data.location.name,
      region: weatherRes.data.location.region,
      country: weatherRes.data.location.country,
      temperature_c: weatherRes.data.current.temp_c,
      temperature_f: weatherRes.data.current.temp_f,
      condition: weatherRes.data.current.condition.text,
      humidity: weatherRes.data.current.humidity,
      wind_kph: weatherRes.data.current.wind_kph,
      wind_mph: weatherRes.data.current.wind_mph,
      pressure_mb: weatherRes.data.current.pressure_mb,
      precip_mm: weatherRes.data.current.precip_mm,
      feels_like_c: weatherRes.data.current.feels_like_c,
      uv_index: weatherRes.data.current.uv,
      visibility_km: weatherRes.data.current.vis_km,
      icon: weatherRes.data.current.condition.icon,
      is_day: weatherRes.data.current.is_day
    };

    console.log('[WEATHER] Weather fetched successfully:', weatherData.condition);

    const response = {
      farmer_profile: {
        pincode,
        district,
        state,
        village
      },
      weather: weatherData,
      last_updated: weatherRes.data.current.last_updated
    };

    new JsonResponse(req, res).jsonSuccess(response, 'Weather data fetched successfully');
  } catch (error) {
    console.log('[WEATHER] Error fetching weather:', error.message);
    console.log('[WEATHER] Stack trace:', error.stack);

    res.locals.data = { isValid: false };
    res.locals.message = error.message || 'Error fetching weather data';
    new JsonResponse(req, res).jsonError();
  }
};

exports.getAnalysisResults = async (req, res) => {
  try {
    const analysisResults = require('../helper/analysis_results.json');
    return res.status(200).json({
      success: true,
      data: analysisResults
    });
  } catch (error) {
    console.log("[ANALYSIS] Error:", error.message);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch analysis results"
    });
  }
};

exports.getTodayActivityLogs = async (req, res) => {
  try {
    if (!req.apiUser || !req.apiUser._id) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }

    const farmer_id = req.apiUser._id;

    // Get start of today and end of today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const startOfDay = new Date(today);
    const endOfDay = new Date(today);
    endOfDay.setHours(23, 59, 59, 999);

    console.log("[TODAY_LOGS] Fetching logs for farmer:", farmer_id);
    console.log("[TODAY_LOGS] Date range:", startOfDay.toISOString(), "to", endOfDay.toISOString());

    // Query ActivityLog for today's entries using entryDate field
    const todayLogs = await ActivityLog.find({
      farmer_id: farmer_id,
      entryDate: {
        $gte: startOfDay,
        $lte: endOfDay
      }
    }).sort({ entryDate: -1 });

    console.log("[TODAY_LOGS] Found", todayLogs.length, "logs for today");

    return res.status(200).json({
      success: true,
      data: todayLogs,
      count: todayLogs.length,
      date: startOfDay.toDateString()
    });
  } catch (error) {
    console.log("[TODAY_LOGS] Error:", error.message);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch today's activity logs"
    });
  }
};