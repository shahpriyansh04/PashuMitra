import axios, { AxiosInstance } from 'axios';
import { AI_AGENTS_URL, API_URL, ML_API_URL } from '../lib/config';
import { keyHeaders, ProviderId } from '../lib/providerKeys';

// Hosted free services sleep when idle and need up to a minute to wake up
const TIMEOUT_MS = 70000;

function createClient(baseURL: string, providers: ProviderId[], sendToken: boolean): AxiosInstance {
  const client = axios.create({ baseURL, timeout: TIMEOUT_MS });
  client.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (sendToken && token) config.headers.Authorization = `Bearer ${token}`;
    Object.entries(keyHeaders(providers)).forEach(([name, value]) => config.headers.set(name, value));
    return config;
  });
  return client;
}

/** Node backend: farmers, logs, alerts, chat */
const api = createClient(API_URL, ['gemini', 'weather', 'heygen'], true);
/** AI service: assistant, forecast, vaccine plan, schemes */
export const aiApi = createClient(AI_AGENTS_URL, ['openai', 'openweather'], false);
/** Photo diagnosis */
export const mlApi = createClient(ML_API_URL, [], false);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token is invalid or expired, clear localStorage and redirect to login
      localStorage.removeItem('token');
      localStorage.removeItem('farmer');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

/** The reason a request failed, in words for the user. */
export function errorMessage(error: any, fallback = 'Something went wrong. Please try again.'): string {
  const data = error?.response?.data;
  const detail = data?.message || (typeof data?.detail === 'string' ? data.detail : '');
  if (detail) return detail;
  if (error?.code === 'ECONNABORTED') return 'The server took too long to answer. Please try again.';
  if (error?.code === 'ERR_NETWORK') return 'The server cannot be reached. Check your connection and try again.';
  return fallback;
}

/** Id of the signed-in farmer, or null */
export function currentFarmerId(): string | null {
  try {
    return JSON.parse(localStorage.getItem('farmer') || 'null')?.id || null;
  } catch {
    return null;
  }
}

export const questionnaireAPI = {
  create: async (data: {
    text: string;
    documentRef: string;
    weight: number;
    userChoice: string;
  }) => {
    const response = await api.post('/questionnaire/create', data);
    return response.data;
  },
};

export const authAPI = {
  login: async (phone: string, password: string) => {
    const response = await api.post('/farmer/login', { phone, password });
    return response.data;
  },

  register: async (formData: FormData) => {
    const response = await api.post('/farmer/register', formData);
    return response.data;
  },

  uploadAadhar: async (file: File) => {
    const formData = new FormData();
    formData.append('aadhar', file);
    const response = await api.post('/farmer/onboard/upload-aadhar', formData);
    return response.data;
  },

  sendOtp: async (phone: string) => {
    const response = await api.post('/farmer/send-otp/', { phone });
    return response.data;
  },

  verifyOtpAndRegister: async (registrationData: Record<string, unknown>) => {
    const response = await api.post('/farmer/verify-otp-and-register/', registrationData);
    return response.data;
  },
};

export default api;
