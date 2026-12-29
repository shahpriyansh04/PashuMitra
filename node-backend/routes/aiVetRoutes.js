const express = require('express');
const axios = require('axios');
const router = express.Router();
const AuthHelper = require('../helper/JWTAuthHelper');
const TryCatch = require('../helper/TryCatch');
const JsonResponse = require('../helper/JsonResponse');
const { getKey } = require('../helper/requestKeys');

const HEYGEN_URL = process.env.HEYGEN_BASE_URL || 'https://api.heygen.com';

/** Exchange the HeyGen key for a short-lived session token, so the key never reaches the avatar SDK. */
async function createToken(req, res) {
  const apiKey = getKey('heygen');
  if (!apiKey) return new JsonResponse(req, res).jsonSuccess({ demo: true }, 'Demo consultation (no HeyGen key)');
  try {
    const { data } = await axios.post(`${HEYGEN_URL}/v1/streaming.create_token`, {}, { headers: { 'x-api-key': apiKey }, timeout: 15000 });
    new JsonResponse(req, res).jsonSuccess({ demo: false, token: data.data.token }, 'Session created');
  } catch (error) {
    const reason = error.response?.data?.message || error.response?.statusText || error.message;
    throw new Error(`HeyGen rejected the request: ${reason}`);
  }
}

router.post('/token', AuthHelper.verifyToken, new TryCatch(createToken).tryCatchGlobe());

module.exports = router;
