import api, { mlApi } from './api';

export type Animal = 'chicken' | 'pig';

export interface Diagnosis {
  animal: Animal;
  pred_label: string;
  confidence: number;
  demo: boolean;
}

export async function diagnosePhoto(animal: Animal, photo: Blob): Promise<Diagnosis> {
  const form = new FormData();
  form.append('file', photo, 'photo.jpg');
  const { data } = await mlApi.post(`/predict/${animal}`, form);
  return { animal, ...data };
}

/** What each class of the two models looks like */
const SIGNS: Record<string, string[]> = {
  Coccidiosis: ['Bloody or reddish droppings', 'Weak, huddled birds'],
  Salmonella: ['White, watery droppings', 'Soiled feathers around the vent'],
  'New Castle Disease': ['Greenish, watery droppings', 'Breathing trouble or a twisted neck'],
  Infected_Bacterial_Erysipelas: ['Raised, diamond-shaped red patches'],
  Infected_Bacterial_Greasy_Pig_Disease: ['Dark, greasy crusts on the skin'],
  Infected_Environmental_Dermatitis: ['Red, irritated skin where it touches wet or rough floors'],
  Infected_Environmental_Sunburn: ['Red, tender skin on the back and ears'],
  Infected_Fungal_Pityriasis_Rosea: ['Ring-shaped red patches on the belly'],
  Infected_Fungal_Ringworm: ['Round, scaly patches that spread outwards'],
  Infected_Parasitic_Mange: ['Thick crusts, often in the ears', 'Constant scratching'],
  Infected_Viral_Foot_and_Mouth_Disease: ['Blisters on the snout and feet', 'Lameness'],
  Infected_Viral_Swinepox: ['Small round spots that turn into scabs'],
};

export function describeDiagnosis(diagnosis: Diagnosis) {
  const healthy = diagnosis.pred_label === 'Healthy';
  const animals = diagnosis.animal === 'pig' ? 'pigs' : 'birds';
  return {
    disease: healthy ? 'Healthy' : `${diagnosis.pred_label.replace(/^Infected_[A-Za-z]+?_/, '').replace(/_/g, ' ')} (Suspected)`,
    confidence: Math.round(diagnosis.confidence * 100),
    demo: diagnosis.demo,
    symptoms: healthy ? ['No signs of the known diseases'] : SIGNS[diagnosis.pred_label] || [],
    recommendations: healthy
      ? ['Keep up the daily checks']
      : [
        `Separate the affected ${animals}`,
        'Consult a veterinarian for confirmation and treatment',
        'Clean and disinfect the pen, feeders and drinkers',
        'Log the symptoms every day',
      ],
  };
}

export async function reportDiagnosis(diagnosis: Diagnosis) {
  const { disease, confidence } = describeDiagnosis(diagnosis);
  await api.post('/diseaseconcern/create', {
    category: disease,
    severity: 'Medium',
    notes: `From a photo of ${diagnosis.animal === 'pig' ? 'pig skin' : 'chicken droppings'} (${confidence}% confidence). Not confirmed by a vet.`,
    riskImpactScore: 5,
  });
}
