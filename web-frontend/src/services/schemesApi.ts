import { SchemesResponse, Scheme } from '../types/schemes';

const API_BASE_URL = 'http://localhost:8000';

export const schemesApi = {
  async getAllSchemes(): Promise<Scheme[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/get_all_schemes`);
      if (!response.ok) {
        throw new Error('Failed to fetch schemes');
      }
      const data: SchemesResponse = await response.json();
      
      // Convert the object of schemes to an array
      return Object.values(data.data);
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
