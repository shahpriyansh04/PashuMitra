export interface Farmer {
  id: string;
  name: string;
  phoneNumber: string;
  aadharNumber: string;
  pincode: string;
  farmLocation?: {
    coordinates: Array<{ lat: number; lng: number }>;
  };
  createdAt: string;
}

export interface FarmDetails {
  id: string;
  farmerId: string;
  species: ('Poultry' | 'Pig')[];
  poultryProductionType?: 'Broilers' | 'Layers';
  poultryFlockSize?: number;
  poultryHousingType?: 'Open' | 'Closed';
  poultryAgeGroups?: ('Young' | 'Grower' | 'Adult')[];
  poultryBatchingSystem?: 'All-in All-out' | 'Continuous';
  pigHerdSize?: number;
  pigHousingType?: 'Open' | 'Closed';
  pigAgeGroups?: ('Young' | 'Grower' | 'Adult')[];
  pigBatchingSystem?: 'All-in All-out' | 'Continuous';
  sensorsAvailable: ('Ear Tag' | 'NFC' | 'Other')[];
  cctvInstalled: boolean;
  microphonesInstalled: boolean;
}

export interface Animal {
  id: string;
  farmerId: string;
  earTagCode: string;
  species: 'Poultry' | 'Pig';
  breed: string;
  ageGroup: 'Young' | 'Grower' | 'Adult';
  createdAt: string;
}

export interface SensorReading {
  id: string;
  animalId: string;
  bodyTemperature: number;
  heartRate: number;
  activitySteps: number;
  restingDuration: number;
  activityIndex: 'High' | 'Low' | 'Restless' | 'Inactive';
  recordedAt: string;
}

export interface Alert {
  id: string;
  farmerId: string;
  animalId?: string;
  alertType: 'Health' | 'Biosecurity' | 'Task' | 'System';
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface VisitorLog {
  id: string;
  farmerId: string;
  entryType: 'Vehicle' | 'Person' | 'QR Code';
  visitorName?: string;
  vehicleNumber?: string;
  purpose?: string;
  entryTime: string;
  exitTime?: string;
  qrCodeScanned: boolean;
}

export interface ActivityLog {
  id: string;
  farmerId: string;
  logType: 'Voice' | 'Photo' | 'Handwritten' | 'Picklist' | 'Manual';
  activityType: string;
  description?: string;
  mediaUrl?: string;
  metadata?: any;
  logTimestamp: string;
  createdAt: string;
}

export interface DailyTask {
  id: string;
  farmerId: string;
  taskTitle: string;
  taskDescription?: string;
  dueDate: string;
  isCompleted: boolean;
  completedAt?: string;
}

export interface CommunityPost {
  id: string;
  farmerId: string;
  farmerName: string;
  farmerLocation: string;
  content: string;
  imageUrl?: string;
  likesCount: number;
  commentsCount: number;
  createdAt: string;
}

export interface GovernmentScheme {
  id: string;
  schemeName: string;
  description: string;
  eligibilityCriteria: string;
  officialWebsite?: string;
  schemeType: string;
}

export interface SchemeApplication {
  id: string;
  farmerId: string;
  schemeId: string;
  applicationStatus: 'Submitted' | 'In Progress' | 'Approved' | 'Rejected';
  appliedAt: string;
  updatedAt: string;
}

export interface WeatherData {
  temperature: number;
  humidity: number;
  rainfall: number;
  date: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface EducationModule {
  id: string;
  title: string;
  description: string;
  youtubePlaylistUrl?: string;
  articles?: string[];
}

export interface Quiz {
  id: string;
  moduleId: string;
  title: string;
  questions: QuizQuestion[];
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
}

export interface BiosecurityFlashCard {
  id: string;
  question: string;
  answer: string;
  image?: string;
  type?: 'question' | 'image-question';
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

export interface CaseStudy {
  id: string;
  title: string;
  category: 'Success' | 'Learning' | 'Best Practice';
  farmType: 'Poultry' | 'Pig' | 'Both';
  summary: string;
  fullDescription: string;
  impact: string;
  tags: string[];
  imageUrl?: string;
  author: string;
  date: string;
}

export interface Article {
  id: string;
  title: string;
  category: 'Biosecurity' | 'Health' | 'Nutrition' | 'Management' | 'Technology';
  summary: string;
  content: string;
  readTime: number;
  source?: string;
  tags: string[];
  imageUrl?: string;
  articleUrl?: string;
  date: string;
}

export interface VideoPlaylist {
  id: string;
  title: string;
  description: string;
  category: 'Biosecurity' | 'Poultry' | 'Pig' | 'General';
  language: 'English' | 'Hindi';
  thumbnailEmoji: string;
  videoCount: number;
  playlistUrl: string;
  duration: string;
}

export interface Reel {
  id: string;
  title: string;
  description: string;
  category: 'Biosecurity' | 'Health' | 'Nutrition' | 'Management' | 'Tips';
  duration: number;
  likes: number;
  views: number;
  videoUrl: string;
  thumbnailEmoji: string;
  creator?: string;
  date: string;
}

