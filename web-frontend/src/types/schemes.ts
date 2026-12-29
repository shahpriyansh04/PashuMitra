export interface SchemeReference {
  title: string;
  url: string;
}

export interface Scheme {
  _id: string;
  slug: string;
  tags: string[];
  schemeName: string;
  implementingAgency: string;
  references: SchemeReference[];
  detailedDescription: string;
  benefits: string;
  briefDescription: string;
  benefitsDetailed: string;
  eligibilityDescription: string;
  applicationProcess: string;
  documentsRequired: string;
  documentsRequiredDetailed: string;
}

export interface SchemesResponse {
  success: boolean;
  message: string;
  total_schemes: number;
  data: Record<string, Scheme>;
}

export interface RecommendedScheme extends Pick<Scheme, '_id' | 'slug' | 'tags' | 'schemeName' | 'briefDescription'> {
  score: number;
  matching_criteria: string[];
  missing_criteria: string[];
}
