const axios = require('axios');

async function makeTherapyCall(phoneNumber, name) {
  if (!process.env.VAPI_API_KEY) {
    throw new Error('VAPI_API_KEY is not set in environment');
  }
  if (!process.env.VAPI_ASSISTANT_ID) {
    throw new Error('VAPI_ASSISTANT_ID is not set in environment');
  }
  const payload = {
    assistantId: process.env.VAPI_ASSISTANT_ID,
    customer: { number: phoneNumber, name },
    phoneNumber: {
      twilioAuthToken: process.env.TWILIO_AUTH_TOKEN,
      twilioAccountSid: process.env.TWILIO_ACCOUNT_SID,
      twilioPhoneNumber: process.env.TWILIO_PHONE_NUMBER
    }
  };

  try {
    const response = await axios.post('https://api.vapi.ai/call/phone', payload, {
      headers: { Authorization: `Bearer ${process.env.VAPI_API_KEY}`, 'Content-Type': 'application/json' }
    });
    return response.data;
  } catch (err) {
    // surface more useful message for controller
    if (err.response) {
      const status = err.response.status;
      const body = err.response.data;
      const message = `VAPI error ${status}: ${JSON.stringify(body)}`;
      const e = new Error(message);
      e.status = status;
      e.body = body;
      throw e;
    }
    throw new Error(`VAPI request failed: ${err.message}`);
  }
}

/**
 * Make a call using VAPI Squad instead of Assistant
 * Uses Twilio for phone integration
 */
async function makeSquadCall(phoneNumber, name, squadId) {
  if (!process.env.VAPI_API_KEY) {
    throw new Error('VAPI_API_KEY is not set in environment');
  }
  if (!squadId) {
    throw new Error('squadId is required for squad calls');
  }
  
  const payload = {
    squadId: squadId,
    customer: { number: phoneNumber, name },
    phoneNumber: {
      twilioAuthToken: process.env.TWILIO_AUTH_TOKEN,
      twilioAccountSid: process.env.TWILIO_ACCOUNT_SID,
      twilioPhoneNumber: process.env.TWILIO_PHONE_NUMBER
    }
  };

  try {
    const response = await axios.post('https://api.vapi.ai/call/phone', payload, {
      headers: { Authorization: `Bearer ${process.env.VAPI_API_KEY}`, 'Content-Type': 'application/json' }
    });
    return response.data;
  } catch (err) {
    // surface more useful message for controller
    if (err.response) {
      const status = err.response.status;
      const body = err.response.data;
      const message = `VAPI error ${status}: ${JSON.stringify(body)}`;
      const e = new Error(message);
      e.status = status;
      e.body = body;
      throw e;
    }
    throw new Error(`VAPI request failed: ${err.message}`);
  }
}

const isPhoneAgentConfigured = () =>
  ['VAPI_API_KEY', 'VAPI_ASSISTANT_ID', 'TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN', 'TWILIO_PHONE_NUMBER']
    .every((name) => process.env[name]);

module.exports = { makeTherapyCall, makeSquadCall, isPhoneAgentConfigured };
