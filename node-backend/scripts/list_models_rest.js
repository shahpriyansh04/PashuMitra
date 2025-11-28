const axios = require('axios');

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.error('Please set GEMINI_API_KEY environment variable.');
  process.exit(1);
}

async function listModelsRest() {
  try {
    const url = `https://generativelanguage.googleapis.com/v1/models?key=${apiKey}`;
    const res = await axios.get(url, { timeout: 15000 });
    console.log('REST ListModels result:', JSON.stringify(res.data, null, 2));
  } catch (err) {
    if (err.response) {
      console.error('REST Error status:', err.response.status);
      console.error('REST Error data:', JSON.stringify(err.response.data, null, 2));
    } else {
      console.error('REST Request failed:', err.message);
    }
    process.exit(1);
  }
}

listModelsRest();
