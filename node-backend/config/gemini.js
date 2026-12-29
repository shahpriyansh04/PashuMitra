const { GoogleGenAI } = require('@google/genai');
const { getKey } = require('../helper/requestKeys');

const MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash';

/** Error raised when Gemini rejects a request. Never hidden behind demo output. */
class ProviderError extends Error {
  constructor(message) {
    super(message);
    this.provider = 'gemini';
  }
}

function describe(error) {
  let detail = error.message || 'unknown error';
  try {
    detail = JSON.parse(detail).error.message || detail;
  } catch (e) { /* plain text message */ }
  return detail.slice(0, 200);
}

/** Same call shape as the SDK's `models.generateContent`, with the key of the current request. */
async function generateContent(params) {
  const apiKey = getKey('gemini');
  if (!apiKey) throw new ProviderError('No Gemini API key is configured');
  const options = { apiKey };
  if (process.env.GEMINI_BASE_URL) options.httpOptions = { baseUrl: process.env.GEMINI_BASE_URL };
  try {
    return await new GoogleGenAI(options).models.generateContent({ ...params, model: MODEL });
  } catch (error) {
    throw new ProviderError(`Gemini request failed: ${describe(error)}`);
  }
}

const isAvailable = () => Boolean(getKey('gemini'));

module.exports = { generateContent, isAvailable, ProviderError, MODEL };
