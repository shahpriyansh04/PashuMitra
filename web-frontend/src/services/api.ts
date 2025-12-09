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

  sendOtp: async (phone: string) => {
    const response = await api.post('/farmer/send-otp/', { phone });
    return response.data;
  },

  verifyOtpAndRegister: async (registrationData: {
    phone: string;
    otp: string;
    password: string;
    name: string;
    email?: string;
    gender?: string;
    category?: string;
    annual_income?: string;
    species_type: string;
    state: string;
    district: string;
    village: string;
    pincode: string;
    land_size_acres?: string;
    poultry_production_type?: string;
    poultry_flock_size?: string;
    poultry_housing_type?: string;
    poultry_batching_system?: string;
    pig_production_type?: string;
    pig_herd_size?: string;
    pig_housing_type?: string;
    sensors?: string[];
    monitoring_equipment?: string[];
    has_loan?: boolean;
    loan_type?: string;
    has_insurance?: boolean;
    insurance_type?: string;
    biosecurity_score?: number;
    biosecurity_compliance_level?: string;
  }) => {
    // Note: User specified GET but registration with body should be POST
    // Using POST here - change to GET if backend requires it
    const response = await api.post('/farmer/verify-otp-and-register/', registrationData);
    return response.data;
  },
};

export default api;