/**
 * The user's own provider keys. They stay in this browser's localStorage and are
 * sent to our backend with each request that needs them, never stored there.
 */
export type ProviderId = 'gemini' | 'openai' | 'openweather' | 'weather' | 'heygen' | 'googlemaps';

export interface Provider {
  id: ProviderId;
  name: string;
  usedFor: string;
  /** Request header, or null when only the browser uses the key */
  header: string | null;
  keyPage: string;
  /** Used instead of the build-time key from .env */
  buildKey?: string;
}

export const PROVIDERS: Provider[] = [
  { id: 'gemini', name: 'Google Gemini', usedFor: 'Reads voice logs, handwritten notes and Aadhaar cards, and explains disease results', header: 'x-gemini-key', keyPage: 'https://aistudio.google.com/apikey' },
  { id: 'openai', name: 'OpenAI', usedFor: 'AI assistant answers and the vaccine plan', header: 'x-openai-key', keyPage: 'https://platform.openai.com/api-keys' },
  { id: 'openweather', name: 'OpenWeather', usedFor: 'Weather questions in the AI assistant', header: 'x-openweather-key', keyPage: 'https://home.openweathermap.org/api_keys' },
  { id: 'weather', name: 'WeatherAPI', usedFor: 'Weather on the dashboard', header: 'x-weatherapi-key', keyPage: 'https://www.weatherapi.com/my/' },
  { id: 'heygen', name: 'HeyGen', usedFor: 'Talking AI vet', header: 'x-heygen-key', keyPage: 'https://app.heygen.com/settings' },
  { id: 'googlemaps', name: 'Google Maps', usedFor: 'Satellite view when drawing the farm boundary', header: null, keyPage: 'https://console.cloud.google.com/google/maps-apis', buildKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '' },
];

const STORAGE_KEY = 'providerKeys';
export const KEYS_CHANGED = 'providerKeysChanged';

function readAll(): Partial<Record<ProviderId, string>> {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
  } catch {
    return {};
  }
}

export function getUserKey(id: ProviderId): string {
  return readAll()[id] || '';
}

/** Save a key, or clear it with an empty string. */
export function setUserKey(id: ProviderId, value: string) {
  const keys = readAll();
  if (value.trim()) keys[id] = value.trim();
  else delete keys[id];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(keys));
  clearResultCaches();
  window.dispatchEvent(new Event(KEYS_CHANGED));
}

/** Headers with the keys the user has saved, limited to the given providers. */
export function keyHeaders(ids: ProviderId[]): Record<string, string> {
  const keys = readAll();
  return Object.fromEntries(
    PROVIDERS.filter((p) => p.header && ids.includes(p.id) && keys[p.id]).map((p) => [p.header as string, keys[p.id] as string])
  );
}

export function getGoogleMapsKey(): string {
  return getUserKey('googlemaps') || PROVIDERS.find((p) => p.id === 'googlemaps')?.buildKey || '';
}

/** Saved results belong to one farmer and one set of keys. */
export function clearResultCaches() {
  ['expertSystemData', 'forecastData', 'nearbyAlertsData'].forEach((key) => localStorage.removeItem(key));
}
