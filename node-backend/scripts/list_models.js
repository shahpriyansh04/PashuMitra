const { ai } = require('../config/gemini');

async function listModels() {
  try {
    if (!ai || !ai.models || !ai.models.list) {
      console.error('ai client does not expose models.list(). Check your SDK version and config.');
      process.exit(1);
    }

    const res = await ai.models.list();
    console.log('ListModels result:', JSON.stringify(res, null, 2));
  } catch (err) {
    console.error('Error listing models:', err && err.message ? err.message : err);
    if (err && err.response && err.response.data) console.error('Response data:', JSON.stringify(err.response.data, null, 2));
    process.exit(1);
  }
}

listModels();