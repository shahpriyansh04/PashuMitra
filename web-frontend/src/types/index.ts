export interface Farmer {
  id: string;
  name: string;
  phone: string;
  aadharNumber?: string;
  email?: string;
  pincode: string;
  farmLocation: {
    lat: number;
    lng: number;
    polygon?: Array<{ lat: number; lng: number }>;
  };
  farmBoundary?: Array<[number, number]>;
  calculatedArea?: number;
  species: 'poultry' | 'pig' | 'both';
  poultryDetails?: {
    productionType: 'broilers' | 'layers';
    flockSize: number;
    housingType: 'open' | 'closed';
    ageGroups: Array<'young' | 'grower' | 'adult'>;
    batchingSystem: 'all-in-all-out' | 'continuous';
  };
  pigDetails?: {
    herdSize: number;
    housingType: 'open' | 'closed';
    ageGroups: Array<'young' | 'grower' | 'adult'>;
    batchingSystem: 'all-in-all-out' | 'continuous';
  };
  sensors: {
    earTag: boolean;
    nfc: boolean;
    other: boolean;
  };
  monitoring: {
    cctv: boolean;
    microphones: boolean;
  };
  biosecurity_score?: number;
  biosecurity_compliance_level?: string;
  createdAt: string;
}

export interface Animal {
  id: string;
  earTagCode: string;
  farmerId: string;
  species: 'poultry' | 'pig';
  breed: string;
  ageGroup: 'young' | 'grower' | 'adult';
  healthStatus: 'healthy' | 'warning' | 'critical';
  vitals: {
    bodyTemperature: number;
    heartRate: number;
    activityLevel: 'high' | 'normal' | 'low' | 'restless' | 'inactive';
    stepsTaken: number;
    restingDuration: number;
  };
  lastUpdated: string;
}

export interface SensorReading {
  id: string;
  animalId: string;
  timestamp: string;
  temperature: number;
  heartRate: number;
  activityIndex: number;
  motion: number;
}

export interface Shed {
  id: string;
  shedCode: string;
  farmerId: string;
  location: string;
  status: 'healthy' | 'warning' | 'critical';
  sensorData: {
    temperature: number; // in Celsius
    humidity: number; // in percentage
    waterIntake: number; // in liters
  };
  lastUpdated: string;
}

export interface WeatherData {
  temperature: number;
  humidity: number;
  rainfall: number;
  date: string;
}

export interface Alert {
  id: string;
  type: 'health' | 'visitor' | 'task' | 'biosecurity';
  severity: 'info' | 'warning' | 'critical';
  message: string;
  animalId?: string;
  timestamp: string;
  read: boolean;
}

export interface Visitor {
  id: string;
  name: string;
  purpose: string;
  vehicleNumber?: string;
  entryTime: string;
  exitTime?: string;
  qrScanned: boolean;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  category: 'vaccination' | 'cleaning' | 'inspection' | 'feeding' | 'other';
  dueDate: string;
  completed: boolean;
  priority: 'high' | 'medium' | 'low';
  taskType?: 'mortality' | 'morbidity' | 'footbath_disinfection' | 'feed_intake' | 'egg_production';
}

export interface MortalityFormData {
  date: string;
  count: number;
  disposal_method: string;
  mortality_rate: number;
  checklist: boolean[];
}

export interface MorbidityFormData {
  morbidity_reported: string[];
}

export interface FootbathDisinfectionFormData {
  location: string;
  status: 'yes' | 'no';
  date: string;
  time: string;
}

export interface FeedIntakeFormData {
  date: string;
  time: string;
  percentage: number;
}

export interface EggProductionFormData {
  count_status: 'low' | 'medium' | 'high';
  defect_noticed: 'yes' | 'no';
}

export interface DiseaseRisk {
  id: string;
  status: 'safe' | 'at_risk';
  diseaseName?: string;
  score?: number;
  issues: string[];
  biosecurityBreaches: string[];
  lastUpdated: string;
}

export interface ActivityLog {
  id: string;
  farmerId: string;
  type: 'vehicle_entry' | 'visitor_entry' | 'vaccination' | 'vet_visit' | 'cleaning' | 'feeding' | 'health' | 'other';
  description: string;
  timestamp: string;
  metadata?: {
    vehicleNumber?: string;
    visitorName?: string;
    notes?: string;
    photoUrl?: string;
    status?: string;
    purpose?: string;
    location?: string;
    sick?: string;
    mortality?: string;
    area?: string;
    task?: string;
    type?: string;
  };
}

export interface ComplianceReport {
  period: string;
  overallScore: number;
  missedTasks: string[];
  riskAlerts: string[];
  improvements: string[];
  trend: 'improving' | 'stagnant' | 'declining';
}

export interface CommunityPost {
  id: string;
  author: {
    name: string;
    location: string;
  };
  content: string;
  imageUrl?: string;
  timestamp: string;
  likes: number;
  comments: number;
  shares: number;
}

export interface GovernmentScheme {
  id: string;
  name: string;
  description: string;
  eligibility: string[];
  benefits: string;
  applicationLink: string;
  category: 'health' | 'insurance' | 'subsidy' | 'modernization' | 'feed' | 'breed';
  isEligible: boolean;
  isPopular: boolean;
}

export interface SchemeApplication {
  id: string;
  schemeId: string;
  schemeName: string;
  submittedDate: string;
  status: 'submitted' | 'in_progress' | 'approved' | 'rejected';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  agentType?: 'weather' | 'health' | 'news' | 'compliance' | 'context' | 'digital_twin';
  timestamp: string;
}

export interface EducationModule {
  id: string;
  title: string;
  description: string;
  category: 'health' | 'vaccination' | 'nutrition' | 'biosecurity' | 'records';
  youtubePlaylist?: string;
  articles?: Array<{ title: string; url: string }>;
  completed: boolean;
}

export interface Quiz {
  id: string;
  moduleId: string;
  title: string;
  questions: Array<{
    id: string;
    question: string;
    options: string[];
    correctAnswer: number;
  }>;
}

export interface QuizResult {
  quizId: string;
  score: number;
  total: number;
  areasForImprovement: string[];
  completedAt: string;
}

export interface BiosecurityFlashCard {
  id: string;
  question: string;
  answer: string;
  type: 'question' | 'image-question';
}

export interface AudioCapsule {
  id: string;
  title: string;
  titleHindi: string;
  content: string;
  contentHindi: string;
  duration: number;
  audioUrl: string;
}

export interface Article {
  id: string;
  title: string;
  category: string;
  summary: string;
  content: string;
  readTime: number;
  source: string;
  articleUrl: string;
  tags: string[];
  date: string;
}

export interface VideoPlaylist {
  id: string;
  title: string;
  description: string;
  category: string;
  language: string;
  thumbnailEmoji: string;
  videoCount: number;
  playlistUrl: string;
  duration: string;
}
