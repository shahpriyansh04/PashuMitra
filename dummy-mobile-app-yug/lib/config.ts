// Backend API Configuration
// Change this URL to point to your server location
export const API_BASE_URL = 'http://172.16.211.174:3000';

// Web Frontend URL (for QR code scanning)
// Change this to match your web app URL
export const WEB_APP_URL = 'http://172.16.211.174:5173';

// API Endpoints
export const API_ENDPOINTS = {
  farmer: {
    login: `${API_BASE_URL}/farmer/login`,
    getAll: `${API_BASE_URL}/farmer/get-all`,
  },
  vet: {
    login: `${API_BASE_URL}/vet/login`,
    getAll: `${API_BASE_URL}/vet/get-all`,
  },
  auditor: {
    login: `${API_BASE_URL}/auditor/login`,
  },
  cleaner: {
    login: `${API_BASE_URL}/cleaner/login`,
  },
  chat: {
    getChat: (userId: string, chatContactId: string) => `${API_BASE_URL}/chat/get-my-chat/${userId}/${chatContactId}`,
    sendChat: `${API_BASE_URL}/chat/send-chat`,
  },
  sosDiseaseAlerts: {
    create: `${API_BASE_URL}/sosdiseasealerts/create`,
    getAlertsRealTime: `${API_BASE_URL}/sosdiseasealerts/get-alerts-real-time`,
    getAlerts30d: `${API_BASE_URL}/sosdiseasealerts/get-alerts-30d`,
  },
  cctvAlerts: {
    getRealTime: `${API_BASE_URL}/cctvalert/get-all-real-time`,
  },
  diseaseConcern: {
    create: `${API_BASE_URL}/diseaseconcern/create`,
    getDiseaseConcernRealTime: `${API_BASE_URL}/diseaseconcern/get-disease-concern-real-time`,
  },
  compliance: {
    getAnalysis: `${API_BASE_URL}/activity/saved-analysis`,
  },
  activity: {
    getToday: `${API_BASE_URL}/activity/today`,
  },
};

