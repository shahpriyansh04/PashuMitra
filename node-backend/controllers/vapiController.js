const JsonResponse = require('../helper/JsonResponse');
const Messages = require('../constants/Message');
const { makeTherapyCall } = require('../helper/vapiService');
const { scoreActivity, extractEntryExitTimes, normalizeActivityData } = require('../helper/geminiHelper');
const ActivityLog = require('../models/ActivityLog');
const mongoose = require('mongoose');
const axios = require('axios');
const Farmer = require('../models/Farmer');

// Helper function to get current time in HH:MM:SS format
function getCurrentTimeString() {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');
  return `${hours}:${minutes}:${seconds}`;
}

/**
 * Simple VAPI controller - placeholder for a calling agent integration.
 */
exports.ping = function (req, res) {
  try {
    new JsonResponse(req, res).jsonSuccess({ ok: true }, 'vapi pong');
  } catch (error) {
    res.locals.data = { isValid: false };
    res.locals.message = error.message || error;
    new JsonResponse(req, res).jsonError();
  }
};

/**
 * Call the external agent / adapter.
 * Expects application/json or form-data (no files).
 * This is a placeholder that currently echoes the payload; replace with your agent logic.
 */
exports.callAgent = async function (req, res) {
  try {
    const payload = req.body || {};

    // TODO: integrate with calling agent here (send payload to agent, await response)

    // For now, echo back the payload as proof-of-concept
    new JsonResponse(req, res).jsonSuccess({ echoed: payload }, 'vapi call received');
  } catch (error) {
    res.locals.data = { isValid: false };
    res.locals.message = error.message || error;
    new JsonResponse(req, res).jsonError();
  }
};

exports.startTherapyCall = async function (req, res) {
  try {
    const { phoneNumber, name } = req.body || {};
    if (!phoneNumber) {
      res.locals.data = { isValid: false };
      res.locals.message = 'phoneNumber is required';
      return new JsonResponse(req, res).jsonError();
    }

    const result = await makeTherapyCall(phoneNumber, name || '');
    new JsonResponse(req, res).jsonSuccess(result, 'therapy call initiated');
  } catch (error) {
    res.locals.data = { isValid: false };
    res.locals.message = error.message || error;
    new JsonResponse(req, res).jsonError();
  }
};

/**
 * Lookup user/farmer by phone number (public)
 */
exports.getUserByPhone = async function (req, res) {
  try {
    const { phone } = req.body || {};
    if (!phone) {
      res.locals.data = { isValid: false };
      res.locals.message = 'phone is required';
      return new JsonResponse(req, res).jsonError();
    }

    const farmerModel = new Farmer({});
    const doc = await farmerModel.findByPhone(phone);
    if (!doc) {
      return new JsonResponse(req, res).jsonSuccess(null, 'No user found');
    }

    // Return only basic public fields from new schema
    const publicData = {
      farmer_id: doc._id,
      name: doc.personal_details?.name || '',
      phone: doc.personal_details?.phone || '',
      district: doc.location?.district || '',
      state: doc.location?.state || '',
      species_type: doc.species?.species_type || ''
    };

    new JsonResponse(req, res).jsonSuccess(publicData, 'User found');
  } catch (error) {
    res.locals.data = { isValid: false };
    res.locals.message = error.message || error;
    new JsonResponse(req, res).jsonError();
  }
};

/**
 * Create an ActivityLog synchronously (called by VAPI agent during the call).
 * Minimal input required: activity_type, farmer_id, value
 * Public endpoint (no auth) intended to be called by trusted agents.
 * Extracts entry/exit times from the value text using AI.
 */
exports.createLogRealtime = async function (req, res) {
  try {
    let { activity_type, farmer_id, value } = req.body || {};
    if (!farmer_id || !value) {
      res.locals.data = { isValid: false };
      res.locals.message = 'farmer_id and value are required';
      return new JsonResponse(req, res).jsonError();
    }

    // If activity_type missing, infer it from the value using the gemini helper
    if (!activity_type) {
      const { inferActivityFromText } = require('../helper/geminiHelper');
      try {
        activity_type = await inferActivityFromText(value);
      } catch (e) {
        activity_type = 'general_note';
      }
    }

    // Optionally cast farmer_id to ObjectId if it's a valid hex
    let farmerIdCast = farmer_id;
    if (mongoose.Types.ObjectId.isValid(farmer_id)) {
      farmerIdCast = new mongoose.Types.ObjectId(farmer_id);
    }

    // Call unified normalizeActivityData for structured activity data
    const normalized = await normalizeActivityData(activity_type, value);

    // Extract entry/exit dates and times from the value text using AI
    const extractedTimes = await extractEntryExitTimes(value);

    // Use extracted times if available, otherwise use current date/time
    const entryDate = extractedTimes.entryDate 
      ? new Date(extractedTimes.entryDate) 
      : new Date();
    
    const entryTime = extractedTimes.entryTime || getCurrentTimeString();
    
    const exitDate = extractedTimes.exitDate 
      ? new Date(extractedTimes.exitDate) 
      : null;
    
    const exitTime = extractedTimes.exitTime || '';

    const doc = {
      farmer_id: farmerIdCast,
      activity_type,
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
      meta: { source: 'vapi-realtime' }
    };

    const created = await ActivityLog.create(doc);
    new JsonResponse(req, res).jsonSuccess(created, 'Activity logged (realtime)');
  } catch (error) {
    res.locals.data = { isValid: false };
    res.locals.message = error.message || error;
    new JsonResponse(req, res).jsonError();
  }
};

exports.getWeatherAndNews = async function (req, res) {
  try {
    const { pincode } = req.body || {};
    if (!pincode) return res.status(400).json({ msg: "Pincode is required" });

    // 1️⃣ Convert pincode → city/state
    const pinUrl = `https://api.postalpincode.in/pincode/${pincode}`;
    const pinRes = await axios.get(pinUrl);

    if (!pinRes.data[0] || pinRes.data[0].Status !== "Success")
      return res.status(404).json({ msg: "Invalid Pincode or location not found" });

    const { District: city, State: state } = pinRes.data[0].PostOffice[0];

    // 2️⃣ Fetch weather
    const weatherUrl = `https://api.weatherapi.com/v1/current.json?key=${process.env.WEATHER_API_KEY}&q=${city}`;
    const weatherRes = await axios.get(weatherUrl);

    const weatherData = {
      city,
      state,
      temperature_c: weatherRes.data.current.temp_c,
      condition: weatherRes.data.current.condition.text,
      humidity: weatherRes.data.current.humidity,
      wind_kph: weatherRes.data.current.wind_kph,
      icon: weatherRes.data.current.condition.icon,
    };

    // 3️⃣ Fetch news (safe query – prevents 422)
    const rawQuery = `${state} + (weather OR poultry OR pig)`;
    const query = encodeURIComponent(rawQuery);

    const newsUrl = `https://newsdata.io/api/1/news?apikey=${process.env.NEWSDATA_API_KEY}&q=${query}&country=in&language=en`;
    const newsRes = await axios.get(newsUrl);

    let news = (newsRes.data.results || []).map((n) => ({
      title: n.title,
      description: n.description,
      link: n.link,
      pubDate: n.pubDate,
      source: n.source_id,
    }));

    // 4️⃣ PRIORITIZE government/authority news
    const govPrioritySources = [
      "krishijagran",
      "agricoop",
      "nabard",
      "icar",
      "fssai",
      "pashupalan",
      "icarnews",
      "agriguru"
    ];

    news.sort((a, b) => {
      const aGov = govPrioritySources.includes(a.source);
      const bGov = govPrioritySources.includes(b.source);
      if (aGov && !bGov) return -1;
      if (!aGov && bGov) return 1;
      return 0;
    });

    // 5️⃣ Only TOP 3
    news = news.slice(0, 3);

    return res.json({
      location: `${city}, ${state}`,
      weather: weatherData,
      news,
    });

  } catch (err) {
    console.error(err);
    return res.status(500).json({ msg: "Something went wrong" });
  }
};