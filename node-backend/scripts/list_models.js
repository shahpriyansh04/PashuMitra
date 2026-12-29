// Lists the Gemini models your key can use. Needs GEMINI_API_KEY in .env
require('dotenv').config();
const { GoogleGenAI } = require('@google/genai');

async function listModels() {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  for await (const model of await ai.models.list()) console.log(model.name);
}

listModels().catch((err) => {
  console.error('Error listing models:', err.message);
  process.exit(1);
});
