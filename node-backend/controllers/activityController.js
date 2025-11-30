const JsonResponse = require('../helper/JsonResponse');
const ActivityLog = require('../models/ActivityLog');
const Messages = require('../constants/Message');
const { scoreActivity, extractTextFromImage, inferActivityFromText, extractEntryExitTimes, parseTabularActivityData } = require('../helper/geminiHelper');

// Helper function to get current time in HH:MM:SS format
function getCurrentTimeString() {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');
  return `${hours}:${minutes}:${seconds}`;
}

exports.createLog = async function (req, res) {
  try {
    const { activity_type, value, entryDate, entryTime, exitDate, exitTime, activity_json } = req.body || {};

    // basic validation
    if (!activity_type || !value) {
      res.locals.data = { isValid: false };
      res.locals.message = 'activity_type and value are required';
      return new JsonResponse(req, res).jsonError();
    }

    // require authenticated user and use farmer id from token
    if (!req.apiUser || !req.apiUser._id) {
      res.locals.data = { isValid: false };
      res.locals.message = 'authentication required';
      return new JsonResponse(req, res).jsonError();
    }

    // Parse activity_json if it's a string (frontend might send it as JSON string)
    let parsedActivityJson = {};
    if (activity_json) {
      try {
        parsedActivityJson = typeof activity_json === 'string' 
          ? JSON.parse(activity_json) 
          : activity_json;
      } catch (parseError) {
        // If parsing fails, use empty object
        console.warn('Failed to parse activity_json:', parseError);
        parsedActivityJson = {};
      }
    }

    // Call AI scoring helper
    const aiResult = await scoreActivity(activity_type, value);

    // Build log document merging input + AI output
    const doc = {
      farmer_id: req.apiUser._id,
      activity_type,
      value,
      impact_score: aiResult.impact_score,
      weight: aiResult.weight,
      description: aiResult.description,
      confidence: aiResult.confidence,
      entryDate: entryDate ? new Date(entryDate) : new Date(),
      entryTime: entryTime || getCurrentTimeString(),
      exitDate: exitDate ? new Date(exitDate) : null,
      exitTime: exitTime || '',
      activity_json: parsedActivityJson,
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
            // Score the individual activity
            const aiResult = await scoreActivity(entry.activity_type || 'general_note', entry.description || '');

            // Build entry date/time
            const entryDate = entry.date ? new Date(entry.date) : new Date();
            const entryTime = entry.entryTime || getCurrentTimeString();
            const exitDate = entry.exitTime ? new Date(entry.date || new Date()) : null;
            const exitTime = entry.exitTime || '';

            // Parse activity_json if provided
            let parsedActivityJson = {};
            if (req.body.activity_json) {
              try {
                parsedActivityJson = typeof req.body.activity_json === 'string' 
                  ? JSON.parse(req.body.activity_json) 
                  : req.body.activity_json;
              } catch (parseError) {
                console.warn('Failed to parse activity_json:', parseError);
                parsedActivityJson = {};
              }
            }

            const doc = {
              farmer_id: req.apiUser._id,
              activity_type: entry.activity_type || 'general_note',
              value: entry.description || extractedText,
              impact_score: aiResult.impact_score,
              weight: aiResult.weight,
              description: aiResult.description,
              confidence: aiResult.confidence,
              entryDate,
              entryTime,
              exitDate,
              exitTime,
              activity_json: parsedActivityJson,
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

    // Score using AI
    const aiResult = await scoreActivity(activityTypeToUse, value);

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

    // Parse activity_json if provided
    let parsedActivityJson = {};
    if (req.body.activity_json) {
      try {
        parsedActivityJson = typeof req.body.activity_json === 'string' 
          ? JSON.parse(req.body.activity_json) 
          : req.body.activity_json;
      } catch (parseError) {
        console.warn('Failed to parse activity_json:', parseError);
        parsedActivityJson = {};
      }
    }

    const doc = {
      farmer_id: req.apiUser._id,
      activity_type: activityTypeToUse,
      value,
      impact_score: aiResult.impact_score,
      weight: aiResult.weight,
      description: aiResult.description,
      confidence: aiResult.confidence,
      entryDate,
      entryTime,
      exitDate,
      exitTime,
      activity_json: parsedActivityJson,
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
