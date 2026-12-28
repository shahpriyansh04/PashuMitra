const { AsyncLocalStorage } = require('async_hooks');

/**
 * Per-request provider keys ("bring your own key").
 *
 * A key sent by the browser in a header is only kept in this request's async
 * context: it is never written to process.env, stored or logged.
 * Order: user's header key -> server env key -> none (demo mode).
 */
const PROVIDERS = {
  gemini: { header: 'x-gemini-key', env: 'GEMINI_API_KEY' },
  weather: { header: 'x-weatherapi-key', env: 'WEATHER_API_KEY' },
  heygen: { header: 'x-heygen-key', env: 'HEYGEN_API_KEY' }
};

const storage = new AsyncLocalStorage();

function runWithRequestKeys(req, fn) {
  const keys = {};
  for (const [name, { header }] of Object.entries(PROVIDERS)) {
    const value = req.headers[header];
    if (typeof value === 'string' && value.trim()) keys[name] = value.trim();
  }
  return storage.run(keys, fn);
}

function getKey(provider) {
  const userKey = storage.getStore()?.[provider];
  return userKey || process.env[PROVIDERS[provider].env] || '';
}

function serverKeyStatus() {
  return Object.fromEntries(
    Object.entries(PROVIDERS).map(([name, { env }]) => [name, Boolean(process.env[env])])
  );
}

module.exports = {
  runWithRequestKeys,
  getKey,
  serverKeyStatus,
  KEY_HEADERS: Object.values(PROVIDERS).map((p) => p.header)
};
