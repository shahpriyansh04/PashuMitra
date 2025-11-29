import axios from 'axios';

// Create axios instance with base configuration
const api = axios.create({
  baseURL: 'http://localhost:3000',
  timeout: 10000,
});

// Add a request interceptor to include the token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add a response interceptor to handle errors
api.interceptors.response.use(
  (response) => {
    return response;
  },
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

export const authAPI = {
  login: async (phone: string, password: string) => {
    const response = await api.post('/farmer/login', { phone, password });
    return response.data;
  },

  register: async (formData: FormData) => {
    const response = await api.post('/farmer/register', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  uploadAadhar: async (file: File) => {
    const formData = new FormData();
    formData.append('aadhar', file);
    const response = await api.post('/farmer/onboard/upload-aadhar', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },
};

export default api;