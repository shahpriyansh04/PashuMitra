const JsonResponse = require('../helper/JsonResponse');
const Messages = require('../constants/Message');
const { makeTherapyCall, makeSquadCall, isPhoneAgentConfigured } = require('../helper/vapiService');
const { scoreActivity, extractEntryExitTimes, normalizeActivityData } = require('../helper/geminiHelper');
const ActivityLog = require('../models/ActivityLog');
const mongoose = require('mongoose');
const axios = require('axios');
const Farmer = require('../models/Farmer');
const { getKey } = require('../helper/requestKeys');

// Helper function to get current time in HH:MM:SS format
function getCurrentTimeString() {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');
  return `${hours}:${minutes}:${seconds}`;
}

// Simple template replacer for spoken messages. Replaces {{key}} with values from obj.
function formatTemplate(template, obj) {
  if (!template) return '';
  return template.replace(/{{\s*([\w\.]+)\s*}}/g, (m, key) => {
    // support shallow dot access e.g. personal_details.name
    try {
      const parts = key.split('.');
      let v = obj;
      for (const p of parts) {
        if (v == null) return '';
        v = v[p];
      }
      return (v === null || v === undefined) ? '' : String(v);
    } catch (e) {
      return '';
    }
  });
}

// Helper to generate conversational activity messages
function getActivityConversation(activityType, activityJson, description) {
  const conversations = {
    mortality: `Thank you for reporting. I've recorded that ${activityJson?.count || 'some'} bird${activityJson?.count > 1 ? 's have' : ' has'} passed away. The cause was noted as ${activityJson?.cause || 'natural causes'}. I'm sorry to hear that. Is there anything else I can help you with today?`,
    
    morbidity: `Got it, I've logged the health concern you mentioned. The symptoms recorded were ${description || 'illness in your flock'}. We'll keep a close eye on this. Do you need any health recommendations?`,
    
    feed_check: `Excellent! I've noted your feed check. You provided ${activityJson?.feed_given_percent || ''}% of feed and the birds consumed about ${activityJson?.feed_consumed_percent || ''}% of it. That sounds like healthy feeding behavior. Great job taking care of your flock!`,
    
    egg_production: `Perfect! I've recorded your egg production numbers today. Thank you for keeping such detailed records. This helps us track the productivity of your flock. Anything else you'd like to report?`,
    
    footbath_disinfection: `Great! I've noted that you've completed the disinfection procedure. Maintaining proper hygiene is crucial for the health of your birds. Well done!`,
    
    general_note: `Thank you for that update. I've recorded the information in your farm record. Is there anything else you'd like me to note?`
  };
  
  return conversations[activityType] || conversations.general_note;
}

/**
 * Simple VAPI controller - placeholder for a calling agent integration.
 */
exports.ping = function (req, res) {
  try {
    const data = { ok: true };
    // spoken message for TTS agents
    data.tts_message = 'Hello! The farm assistant system is online and ready to help. How can I assist you today?';
    new JsonResponse(req, res).jsonSuccess(data, 'vapi pong');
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
    const data = { echoed: payload };
    data.tts_message = "Thank you for calling. I've received your request and I'm here to help. What can I do for you?";
    new JsonResponse(req, res).jsonSuccess(data, 'vapi call received');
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
    const data = { ...result };
    const nameStr = name ? `for ${name}` : '';
    data.tts_message = `Perfect! I'm setting up a therapy call for you ${nameStr}. Please stay on the line while I connect you with our support team.`;
    new JsonResponse(req, res).jsonSuccess(data, 'therapy call initiated');
  } catch (error) {
    res.locals.data = { isValid: false };
    res.locals.message = error.message || error;
    new JsonResponse(req, res).jsonError();
  }
};

/**
 * POST /vapi/call-me - the phone button of the web app.
 * Calls only the signed-in farmer's own number. Without Vapi and Twilio it
 * returns a sample of the conversation instead of placing a call.
 */
exports.callMe = async function (req, res) {
  const farmer = await new Farmer().getById(req.apiUser._id);
  if (!farmer) throw new Error('Farmer not found');
  const name = farmer.personal_details?.name || '';
  const phone = farmer.personal_details?.phone || '';

  if (!isPhoneAgentConfigured()) {
    const place = `${farmer.location?.district || ''}, ${farmer.location?.state || ''}`;
    const species = farmer.species?.species_type === 'pig' ? 'pigs' : 'poultry';
    const feed = { feed_given_percent: 100, feed_consumed_percent: 90 };
    return new JsonResponse(req, res).jsonSuccess({
      demo: true,
      phone,
      transcript: [
        { speaker: 'agent', text: `Great! I found your profile, ${name}. I see you're raising ${species} in ${place}. How can I help you with your farm today?` },
        { speaker: 'farmer', text: 'I gave the full feed this morning and they ate about ninety percent.' },
        { speaker: 'agent', text: getActivityConversation('feed_check', feed) },
        { speaker: 'farmer', text: 'आज फुटबाथ भी साफ कर दिया है।' },
        { speaker: 'agent', text: getActivityConversationHindi('footbath_disinfection') }
      ]
    }, 'Demo call: no phone call was placed');
  }

  const digits = phone.replace(/\D/g, '');
  const result = await makeTherapyCall(digits.length === 10 ? `+91${digits}` : `+${digits}`, name);
  new JsonResponse(req, res).jsonSuccess({ demo: false, phone, status: result.status || 'queued' }, 'Your phone will ring shortly');
};

/**
 * Make a call using VAPI Squad (bilingual support for farmers)
 * Uses Twilio for phone integration with squad ID for collaborative agents
 */
exports.makeSquadCall = async function (req, res) {
  try {
    const { phoneNumber, name } = req.body || {};
    
    if (!phoneNumber) {
      res.locals.data = { isValid: false };
      res.locals.message = 'phoneNumber is required';
      return new JsonResponse(req, res).jsonError();
    }

    // Squad ID for bilingual farmer support (English + Hindi)
    const SQUAD_ID = process.env.VAPI_SQUAD_ID;
    
    console.log('=== [VAPI-SQUAD] makeSquadCall START ===');
    console.log('Phone:', phoneNumber, 'Name:', name || 'Not provided');
    console.log('Squad ID:', SQUAD_ID);

    const result = await makeSquadCall(phoneNumber, name || '', SQUAD_ID);
    
    console.log('✅ Squad call initiated successfully');
    console.log('Call ID:', result.callId || 'Not returned');
    
    const data = { ...result };
    const nameStr = name ? `for ${name}` : '';
    data.tts_message = `शानदार! मैं आपके लिए एक कॉल सेट अप कर रहा हूँ ${nameStr}। कृपया लाइन पर रहें जबकि मैं आपको अपने सपोर्ट टीम से जोड़ता हूँ। Thank you for calling, we're connecting you now.`;
    
    console.log('=== [VAPI-SQUAD] makeSquadCall SUCCESS ===');
    new JsonResponse(req, res).jsonSuccess(data, 'squad call initiated');
  } catch (error) {
    console.log('❌ [VAPI-SQUAD] makeSquadCall ERROR:', error.message);
    console.log('Stack trace:', error.stack);
    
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
    console.log('=== [VAPI] getUserByPhone START ===');
    console.log('Request body:', JSON.stringify(req.body, null, 2));
    
    const { phone } = req.body || {};
    console.log('Extracted phone:', phone);
    
    if (!phone) {
      console.log('❌ Validation failed: Phone number is required');
      res.locals.data = { isValid: false };
      res.locals.message = 'phone is required';
      return new JsonResponse(req, res).jsonError();
    }

    console.log('📱 Searching for farmer with phone:', phone);
    const farmerModel = new Farmer({});
    const doc = await farmerModel.findByPhone(phone);
    
    if (!doc) {
      console.log('❌ Farmer not found for phone:', phone);
      const data = { public: null };
      const ttsMessage = "I don't have your information on file. Would you like me to create a new profile for you so we can get started?";
      console.log('🔊 TTS Message for not found:', ttsMessage);
      console.log('=== [VAPI] getUserByPhone - NOT FOUND ===');
      return new JsonResponse(req, res).jsonSuccess(data, ttsMessage);
    }

    console.log('✅ Farmer found with ID:', doc._id);
    
    // Return only basic public fields from new schema
    const publicData = {
      farmer_id: doc._id,
      name: doc.personal_details?.name || '',
      phone: doc.personal_details?.phone || '',
      district: doc.location?.district || '',
      state: doc.location?.state || '',
      species_type: doc.species?.species_type || ''
    };
    
    console.log('📋 Public data extracted:', JSON.stringify(publicData, null, 2));

    // Conversational message for TTS
    const ttsMessage = `Great! I found your profile, ${publicData.name}. I see you're raising ${publicData.species_type} in ${publicData.district}, ${publicData.state}. How can I help you with your farm today?`;
    console.log('🔊 Generated TTS message:', ttsMessage);
    
    const wrapper = { public: publicData };
    console.log('=== [VAPI] getUserByPhone SUCCESS ===');
    new JsonResponse(req, res).jsonSuccess(wrapper, ttsMessage);
  } catch (error) {
    console.log('❌ [VAPI] getUserByPhone ERROR:', error.message);
    console.log('Stack trace:', error.stack);
    
    // Generate human-friendly error message
    let errorMessage = "I'm sorry, but I'm having trouble accessing your information right now. Please try again in a moment.";
    
    if (error.message.includes('phone')) {
      errorMessage = "I had trouble looking up your phone number. Could you please try again?";
    }
    
    res.locals.data = { isValid: false };
    res.locals.message = errorMessage;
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
    console.log('=== [VAPI] createLogRealtime START ===');
    console.log('Request body:', JSON.stringify(req.body, null, 2));
    
    let { activity_type, farmer_id, value } = req.body || {};
    console.log('Extracted params:', { activity_type, farmer_id, value });
    
    if (!farmer_id || !value) {
      console.log('❌ Validation failed: Missing farmer_id or value');
      res.locals.data = { isValid: false };
      res.locals.message = 'farmer_id and value are required';
      return new JsonResponse(req, res).jsonError();
    }

    // If activity_type missing, infer it from the value using the gemini helper
    if (!activity_type) {
      console.log('📝 Activity type not provided, inferring from text...');
      const { inferActivityFromText } = require('../helper/geminiHelper');
      try {
        activity_type = await inferActivityFromText(value);
        console.log('✅ Inferred activity type:', activity_type);
      } catch (e) {
        console.log('⚠️ Inference failed, defaulting to general_note:', e.message);
        activity_type = 'general_note';
      }
    } else {
      console.log('✅ Activity type provided:', activity_type);
    }

    // Optionally cast farmer_id to ObjectId if it's a valid hex
    let farmerIdCast = farmer_id;
    if (mongoose.Types.ObjectId.isValid(farmer_id)) {
      farmerIdCast = new mongoose.Types.ObjectId(farmer_id);
      console.log('✅ Farmer ID is valid ObjectId:', farmerIdCast);
    } else {
      console.log('⚠️ Farmer ID is not a valid ObjectId, keeping as string:', farmer_id);
    }

    // Call unified normalizeActivityData for structured activity data
    console.log('📊 Normalizing activity data for type:', activity_type);
    const normalized = await normalizeActivityData(activity_type, value);
    console.log('✅ Normalized data:', JSON.stringify(normalized, null, 2));

    // Extract entry/exit dates and times from the value text using AI
    console.log('⏰ Extracting entry/exit times from value...');
    const extractedTimes = await extractEntryExitTimes(value);
    console.log('✅ Extracted times:', JSON.stringify(extractedTimes, null, 2));

    // Use extracted times if available, otherwise use current date/time
    const entryDate = extractedTimes.entryDate 
      ? new Date(extractedTimes.entryDate) 
      : new Date();
    
    const entryTime = extractedTimes.entryTime || getCurrentTimeString();
    
    const exitDate = extractedTimes.exitDate 
      ? new Date(extractedTimes.exitDate) 
      : null;
    
    const exitTime = extractedTimes.exitTime || '';
    
    console.log('📅 Final dates/times:', { entryDate, entryTime, exitDate, exitTime });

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
    
    console.log('💾 Document to be saved:', JSON.stringify(doc, null, 2));

    const created = await ActivityLog.create(doc);
    console.log('✅ Activity successfully created with ID:', created._id);
    
    // Build a conversational spoken message for TTS agents
    const tts = getActivityConversation(created.activity_type, created.activity_json, created.description);
    console.log('🔊 Generated TTS message:', tts);
    
    // Minimal response: just status and human-friendly message
    const minimalResponse = {
      status: 'success'
    };
    console.log('=== [VAPI] createLogRealtime SUCCESS ===');
    new JsonResponse(req, res).jsonSuccess(minimalResponse, tts);
  } catch (error) {
    console.log('❌ [VAPI] createLogRealtime ERROR:', error.message);
    console.log('Stack trace:', error.stack);
    
    // Generate human-friendly error message for farmer
    let errorMessage = "I'm sorry, but I encountered an issue while logging your activity. Please try again in a moment, or contact our support team if the problem persists.";
    
    // Customize based on error type
    if (error.message.includes('farmer_id')) {
      errorMessage = "I wasn't able to find your farmer information. Could you please verify your details and try again?";
    } else if (error.message.includes('validation')) {
      errorMessage = "The information you provided doesn't seem quite right. Please review and try again.";
    } else if (error.message.includes('database') || error.message.includes('connection')) {
      errorMessage = "We're having trouble connecting to our system right now. Please try again in a few moments.";
    }
    
    res.locals.data = { isValid: false };
    res.locals.message = errorMessage;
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
    const weatherUrl = `https://api.weatherapi.com/v1/current.json?key=${getKey('weather')}&q=${encodeURIComponent(city)}`;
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

    // spoken summary for agents
    const topNews = news[0] ? news[0].title : '';
    const spoken = `Current weather in ${city} is ${weatherData.condition} with ${weatherData.temperature_c} degrees Celsius and ${weatherData.humidity}% humidity. Here's today's top news for you: ${topNews}. Is there anything else you'd like to know?`;

    return res.json({
      location: `${city}, ${state}`,
      weather: weatherData,
      news,
      tts_message: spoken
    });

  } catch (err) {
    console.error('weather-news failed:', err.message);
    return res.status(500).json({ msg: "Something went wrong" });
  }
};

// ==================== HINDI VERSIONS ====================

// Helper to generate conversational activity messages in Hindi
function getActivityConversationHindi(activityType, activityJson, description) {
  const conversations = {
    mortality: `धन्यवाद रिपोर्ट करने के लिए। मैंने दर्ज किया है कि ${activityJson?.count || 'कुछ'} पक्षी${activityJson?.count > 1 ? ' चल बसे हैं' : ' चल बसा है'}। कारण दर्ज किया गया है: ${activityJson?.cause || 'प्राकृतिक कारण'}। यह सुनकर खेद है। क्या मैं आपकी और मदद कर सकता हूँ?`,
    
    morbidity: `ठीक है, मैंने आपके द्वारा बताई गई स्वास्थ्य समस्या को दर्ज कर दिया है। लक्षण दर्ज किए गए हैं: ${description || 'आपके पशुओं में बीमारी'}। हम इस पर नज़र रखेंगे। क्या आप स्वास्थ्य सुझाव चाहते हैं?`,
    
    feed_check: `शानदार! मैंने आपकी चारा जांच को नोट कर दिया है। आपने ${activityJson?.feed_given_percent || ''}% चारा दिया और पशुओं ने लगभग ${activityJson?.feed_consumed_percent || ''}% खाया। यह स्वस्थ खिलाने का संकेत है। आपके पशुओं की देखभाल बहुत अच्छी है!`,
    
    egg_production: `शानदार! मैंने आपका आज का अंडा उत्पादन दर्ज कर दिया है। इतने विस्तृत रिकॉर्ड रखने के लिए धन्यवाद। इससे हमें आपके पशुओं की उत्पादकता को ट्रैक करने में मदद मिलती है। और कुछ बताना है?`,
    
    footbath_disinfection: `शानदार! मैंने नोट कर दिया है कि आपने कीटाणुशोधन प्रक्रिया पूरी कर दी है। उचित स्वच्छता आपके पशुओं के स्वास्थ्य के लिए महत्वपूर्ण है। बहुत अच्छा काम!`,
    
    general_note: `धन्यवाद इस जानकारी के लिए। मैंने इसे आपके फार्म रिकॉर्ड में दर्ज कर दिया है। और कुछ दर्ज करना है?`
  };
  
  return conversations[activityType] || conversations.general_note;
}

/**
 * Lookup user/farmer by phone number (Hindi Version)
 */
exports.getUserByPhoneHindi = async function (req, res) {
  try {
    console.log('=== [VAPI-HI] getUserByPhoneHindi START ===');
    console.log('Request body:', JSON.stringify(req.body, null, 2));
    
    const { phone } = req.body || {};
    console.log('Extracted phone:', phone);
    
    if (!phone) {
      console.log('❌ Validation failed: Phone number is required');
      res.locals.data = { isValid: false };
      res.locals.message = 'फोन नंबर आवश्यक है';
      return new JsonResponse(req, res).jsonError();
    }

    console.log('📱 Searching for farmer with phone:', phone);
    const farmerModel = new Farmer({});
    const doc = await farmerModel.findByPhone(phone);
    
    if (!doc) {
      console.log('❌ Farmer not found for phone:', phone);
      const data = { public: null };
      const ttsMessage = "मेरे पास आपकी जानकारी नहीं है। क्या आप एक नई प्रोफाइल बनाना चाहेंगे?";
      console.log('🔊 TTS Message for not found:', ttsMessage);
      console.log('=== [VAPI-HI] getUserByPhoneHindi - NOT FOUND ===');
      return new JsonResponse(req, res).jsonSuccess(data, ttsMessage);
    }

    console.log('✅ Farmer found with ID:', doc._id);
    
    // Return only basic public fields from new schema
    const publicData = {
      farmer_id: doc._id,
      name: doc.personal_details?.name || '',
      phone: doc.personal_details?.phone || '',
      district: doc.location?.district || '',
      state: doc.location?.state || '',
      species_type: doc.species?.species_type || ''
    };
    
    console.log('📋 Public data extracted:', JSON.stringify(publicData, null, 2));

    // Conversational message for TTS in Hindi
    const speciesHindi = publicData.species_type === 'poultry' ? 'मुर्गी पालन' : (publicData.species_type === 'pig' ? 'सुअर पालन' : 'पशु पालन');
    const ttsMessage = `शानदार! मैंने आपकी प्रोफाइल खोज दी है, ${publicData.name}। मैं देख रहा हूँ कि आप ${publicData.district}, ${publicData.state} में ${speciesHindi} कर रहे हैं। आपके फार्म में मैं आपकी कैसे मदद कर सकता हूँ?`;
    console.log('🔊 Generated TTS message:', ttsMessage);
    
    const wrapper = { public: publicData };
    console.log('=== [VAPI-HI] getUserByPhoneHindi SUCCESS ===');
    new JsonResponse(req, res).jsonSuccess(wrapper, ttsMessage);
  } catch (error) {
    console.log('❌ [VAPI-HI] getUserByPhoneHindi ERROR:', error.message);
    console.log('Stack trace:', error.stack);
    
    // Generate human-friendly error message in Hindi
    let errorMessage = "मुझे आपकी जानकारी को एक्सेस करने में परेशानी हो रही है। कृपया एक क्षण में फिर से कोशिश करें।";
    
    if (error.message.includes('phone')) {
      errorMessage = "आपके फोन नंबर को देखने में समस्या हुई। कृपया फिर से कोशिश करें।";
    }
    
    res.locals.data = { isValid: false };
    res.locals.message = errorMessage;
    new JsonResponse(req, res).jsonError();
  }
};

/**
 * Create an ActivityLog synchronously - Hindi Version
 * Minimal input required: activity_type, farmer_id, value
 */
exports.createLogRealtimeHindi = async function (req, res) {
  try {
    console.log('=== [VAPI-HI] createLogRealtimeHindi START ===');
    console.log('Request body:', JSON.stringify(req.body, null, 2));
    
    let { activity_type, farmer_id, value } = req.body || {};
    console.log('Extracted params:', { activity_type, farmer_id, value });
    
    if (!farmer_id || !value) {
      console.log('❌ Validation failed: Missing farmer_id or value');
      res.locals.data = { isValid: false };
      res.locals.message = 'किसान आईडी और विवरण आवश्यक हैं';
      return new JsonResponse(req, res).jsonError();
    }

    // If activity_type missing, infer it from the value using the gemini helper
    if (!activity_type) {
      console.log('📝 Activity type not provided, inferring from text...');
      const { inferActivityFromText } = require('../helper/geminiHelper');
      try {
        activity_type = await inferActivityFromText(value);
        console.log('✅ Inferred activity type:', activity_type);
      } catch (e) {
        console.log('⚠️ Inference failed, defaulting to general_note:', e.message);
        activity_type = 'general_note';
      }
    } else {
      console.log('✅ Activity type provided:', activity_type);
    }

    // Optionally cast farmer_id to ObjectId if it's a valid hex
    let farmerIdCast = farmer_id;
    if (mongoose.Types.ObjectId.isValid(farmer_id)) {
      farmerIdCast = new mongoose.Types.ObjectId(farmer_id);
      console.log('✅ Farmer ID is valid ObjectId:', farmerIdCast);
    } else {
      console.log('⚠️ Farmer ID is not a valid ObjectId, keeping as string:', farmer_id);
    }

    // Call unified normalizeActivityData for structured activity data
    console.log('📊 Normalizing activity data for type:', activity_type);
    const normalized = await normalizeActivityData(activity_type, value);
    console.log('✅ Normalized data:', JSON.stringify(normalized, null, 2));

    // Extract entry/exit dates and times from the value text using AI
    console.log('⏰ Extracting entry/exit times from value...');
    const extractedTimes = await extractEntryExitTimes(value);
    console.log('✅ Extracted times:', JSON.stringify(extractedTimes, null, 2));

    // Use extracted times if available, otherwise use current date/time
    const entryDate = extractedTimes.entryDate 
      ? new Date(extractedTimes.entryDate) 
      : new Date();
    
    const entryTime = extractedTimes.entryTime || getCurrentTimeString();
    
    const exitDate = extractedTimes.exitDate 
      ? new Date(extractedTimes.exitDate) 
      : null;
    
    const exitTime = extractedTimes.exitTime || '';
    
    console.log('📅 Final dates/times:', { entryDate, entryTime, exitDate, exitTime });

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
      meta: { source: 'vapi-realtime-hindi' }
    };
    
    console.log('💾 Document to be saved:', JSON.stringify(doc, null, 2));

    const created = await ActivityLog.create(doc);
    console.log('✅ Activity successfully created with ID:', created._id);
    
    // Build a conversational spoken message for TTS agents in Hindi
    const tts = getActivityConversationHindi(created.activity_type, created.activity_json, created.description);
    console.log('🔊 Generated TTS message:', tts);
    
    // Minimal response: just status and human-friendly message
    const minimalResponse = {
      status: 'success'
    };
    console.log('=== [VAPI-HI] createLogRealtimeHindi SUCCESS ===');
    new JsonResponse(req, res).jsonSuccess(minimalResponse, tts);
  } catch (error) {
    console.log('❌ [VAPI-HI] createLogRealtimeHindi ERROR:', error.message);
    console.log('Stack trace:', error.stack);
    
    // Generate human-friendly error message for farmer in Hindi
    let errorMessage = "मुझे खेद है, आपकी गतिविधि को दर्ज करने में कोई समस्या हुई है। कृपया कुछ क्षण में फिर से कोशिश करें।";
    
    // Customize based on error type
    if (error.message.includes('farmer_id')) {
      errorMessage = "मुझे आपकी किसान जानकारी नहीं मिल रही। कृपया अपना विवरण दोबारा जांचें और कोशिश करें।";
    } else if (error.message.includes('validation')) {
      errorMessage = "आपके द्वारा दी गई जानकारी सही नहीं लग रही है। कृपया दोबारा जांचें और कोशिश करें।";
    } else if (error.message.includes('database') || error.message.includes('connection')) {
      errorMessage = "हमारे सिस्टम से जुड़ने में समस्या हो रही है। कृपया कुछ क्षण में फिर से कोशिश करें।";
    }
    
    res.locals.data = { isValid: false };
    res.locals.message = errorMessage;
    new JsonResponse(req, res).jsonError();
  }
};