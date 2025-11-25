const JsonResponse = require('../helper/JsonResponse');
const ActivityLog = require('../models/ActivityLog');
const Messages = require('../constants/Message');
const { scoreActivity } = require('../helper/geminiHelper');
const { extractTextFromImage, inferActivityFromText } = require('../helper/geminiHelper');

exports.createLog = async function (req, res) {
  try {
    const { activity_type, value } = req.body || {};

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

    // Determine activity_type: prefer req.body.activity_type if provided, else infer
    let activity_type = (req.body && req.body.activity_type) ? req.body.activity_type : null;
    if (!activity_type) {
      activity_type = await inferActivityFromText(extractedText);
    }

    // Use note text as the value
    const value = extractedText;

    // Score using AI
    const aiResult = await scoreActivity(activity_type, value);

    const doc = {
      farmer_id: req.apiUser._id,
      activity_type,
      value,
      impact_score: aiResult.impact_score,
      weight: aiResult.weight,
      description: aiResult.description,
      confidence: aiResult.confidence,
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
    const docs = await ActivityLog.find({ farmer_id }).sort({ timestamp: -1 }).exec();
    new JsonResponse(req, res).jsonSuccess(docs, new Messages().SUCCESSFULLY_RECEIVED);
  } catch (error) {
    res.locals.data = { isValid: false };
    res.locals.message = error.message || error;
    new JsonResponse(req, res).jsonError();
  }
};

exports.getAllLogs = async function (req, res) {
  try {
    const docs = await ActivityLog.find({}).sort({ timestamp: -1 }).exec();
    new JsonResponse(req, res).jsonSuccess(docs, new Messages().SUCCESSFULLY_RECEIVED);
  } catch (error) {
    res.locals.data = { isValid: false };
    res.locals.message = error.message || error;
    new JsonResponse(req, res).jsonError();
  }
};

exports.updateById = async function (req, res) {
  try {
    const updated = await ActivityLog.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true }).exec();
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
