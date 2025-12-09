import { SchemesResponse, Scheme } from '../types/schemes';

const API_BASE_URL = 'http://localhost:8000';

export const schemesApi = {
  async getAllSchemes(): Promise<Scheme[]> {
    try {
      console.log('Fetching schemes from:', `${API_BASE_URL}/get_all_schemes`);
      const response = await fetch(`${API_BASE_URL}/get_all_schemes`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      console.log('Response status:', response.status);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch schemes: ${response.status} ${response.statusText}`);
      }
      
      const data: SchemesResponse = await response.json();
      console.log('API Response:', data);
      
      // Convert the object of schemes to an array
      const schemesArray = Object.values(data.data);
      console.log('Schemes count:', schemesArray.length);
      
      return schemesArray;
    } catch (error) {
      console.error('Error fetching schemes:', error);
      throw error;
    }
  },

  async getSchemeBySlug(slug: string): Promise<Scheme | null> {
    try {
      const schemes = await this.getAllSchemes();
      return schemes.find(scheme => scheme.slug === slug) || null;
    } catch (error) {
      console.error('Error fetching scheme:', error);
      throw error;
    }
  }
};
