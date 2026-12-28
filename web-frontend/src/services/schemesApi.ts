import { RecommendedScheme, Scheme, SchemesResponse } from '../types/schemes';
import { aiApi, currentFarmerId } from './api';

export const schemesApi = {
  async getAllSchemes(): Promise<Scheme[]> {
    const { data } = await aiApi.get<SchemesResponse>('/get_all_schemes');
    return Object.values(data.data);
  },

  async getSchemeBySlug(slug: string): Promise<Scheme | null> {
    const schemes = await this.getAllSchemes();
    return schemes.find((scheme) => scheme.slug === slug) || null;
  },

  /** Best matches for the signed-in farmer, scored by fixed rules */
  async getRecommendedSchemes(): Promise<RecommendedScheme[]> {
    const { data } = await aiApi.get('/recommend_schemes', { params: { farmer_id: currentFarmerId() } });
    return data.data;
  },
};
