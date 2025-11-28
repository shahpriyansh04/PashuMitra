import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

const complianceService = {
  // Download compliance report as PDF
  downloadComplianceReport: async (farmId: string, period: string = 'monthly'): Promise<Blob> => {
    const response = await axios.get(`${API_BASE_URL}/compliance/pdf/${farmId}`, {
      params: { period },
      responseType: 'blob' // Critical for binary data
    });
    return response.data;
  },
  
  // Get farm data (optional - for preview)
  getFarmData: async (farmId: string): Promise<any> => {
    const response = await axios.get(`${API_BASE_URL}/compliance/farms/${farmId}`);
    return response.data;
  }
};

export default complianceService;