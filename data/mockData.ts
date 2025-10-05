import {
  Animal,
  SensorReading,
  Alert,
  VisitorLog,
  ActivityLog,
  DailyTask,
  CommunityPost,
  GovernmentScheme,
  WeatherData,
  EducationModule,
  Quiz,
} from '@/types';

export const mockAnimals: Animal[] = [
  {
    id: '1',
    farmerId: '1',
    earTagCode: 'PT001',
    species: 'Poultry',
    breed: 'Broiler',
    ageGroup: 'Young',
    createdAt: '2025-09-15T10:00:00Z',
  },
  {
    id: '2',
    farmerId: '1',
    earTagCode: 'PT002',
    species: 'Poultry',
    breed: 'Broiler',
    ageGroup: 'Grower',
    createdAt: '2025-09-10T10:00:00Z',
  },
  {
    id: '3',
    farmerId: '1',
    earTagCode: 'PT003',
    species: 'Poultry',
    breed: 'Layer',
    ageGroup: 'Adult',
    createdAt: '2025-08-20T10:00:00Z',
  },
];

export const mockSensorReadings: SensorReading[] = [
  {
    id: '1',
    animalId: '1',
    bodyTemperature: 41.2,
    heartRate: 280,
    activitySteps: 1200,
    restingDuration: 180,
    activityIndex: 'High',
    recordedAt: '2025-10-04T14:30:00Z',
  },
  {
    id: '2',
    animalId: '2',
    bodyTemperature: 38.5,
    heartRate: 210,
    activitySteps: 450,
    restingDuration: 420,
    activityIndex: 'Low',
    recordedAt: '2025-10-04T14:30:00Z',
  },
  {
    id: '3',
    animalId: '3',
    bodyTemperature: 42.8,
    heartRate: 320,
    activitySteps: 120,
    restingDuration: 540,
    activityIndex: 'Inactive',
    recordedAt: '2025-10-04T14:30:00Z',
  },
];

export const mockAlerts: Alert[] = [
  {
    id: '1',
    farmerId: '1',
    animalId: '2',
    alertType: 'Health',
    severity: 'High',
    title: 'Low Activity Detected',
    message: 'Bird PT002 shows reduced motion. Recommend checking feed area for crowding.',
    isRead: false,
    createdAt: '2025-10-04T12:15:00Z',
  },
  {
    id: '2',
    farmerId: '1',
    animalId: '3',
    alertType: 'Health',
    severity: 'Critical',
    title: 'High Temperature Alert',
    message: 'Bird PT003 temperature at 42.8°C - significantly above normal. Immediate attention required.',
    isRead: false,
    createdAt: '2025-10-04T11:45:00Z',
  },
  {
    id: '3',
    farmerId: '1',
    alertType: 'Biosecurity',
    severity: 'Medium',
    title: 'Vaccination Due',
    message: 'Scheduled vaccination for batch B-102 is due today.',
    isRead: false,
    createdAt: '2025-10-04T08:00:00Z',
  },
];

export const mockVisitorLogs: VisitorLog[] = [
  {
    id: '1',
    farmerId: '1',
    entryType: 'Vehicle',
    visitorName: 'Feed Supplier',
    vehicleNumber: 'KL-10-AB-1234',
    purpose: 'Feed Delivery',
    entryTime: '2025-10-04T10:32:00Z',
    qrCodeScanned: false,
  },
  {
    id: '2',
    farmerId: '1',
    entryType: 'Person',
    visitorName: 'Dr. Suresh (Veterinarian)',
    purpose: 'Routine Health Check',
    entryTime: '2025-10-03T14:15:00Z',
    exitTime: '2025-10-03T16:30:00Z',
    qrCodeScanned: true,
  },
  {
    id: '3',
    farmerId: '1',
    entryType: 'Vehicle',
    visitorName: 'Equipment Maintenance',
    vehicleNumber: 'KL-07-CD-5678',
    purpose: 'CCTV System Check',
    entryTime: '2025-10-02T09:00:00Z',
    exitTime: '2025-10-02T11:45:00Z',
    qrCodeScanned: false,
  },
];

export const mockActivityLogs: ActivityLog[] = [
  {
    id: '1',
    farmerId: '1',
    logType: 'Picklist',
    activityType: 'Vaccination',
    description: 'ND vaccine administered to batch B-102',
    logTimestamp: '2025-10-03T08:30:00Z',
    createdAt: '2025-10-03T08:35:00Z',
  },
  {
    id: '2',
    farmerId: '1',
    logType: 'Manual',
    activityType: 'Cleaning',
    description: 'Complete disinfection of poultry shed A',
    logTimestamp: '2025-10-02T15:00:00Z',
    createdAt: '2025-10-02T15:20:00Z',
  },
];

export const mockDailyTasks: DailyTask[] = [
  {
    id: '1',
    farmerId: '1',
    taskTitle: 'Morning Health Inspection',
    taskDescription: 'Check all birds for signs of illness or distress',
    dueDate: '2025-10-04',
    isCompleted: true,
    completedAt: '2025-10-04T07:30:00Z',
  },
  {
    id: '2',
    farmerId: '1',
    taskTitle: 'Water Quality Check',
    taskDescription: 'Test water pH and sanitizer levels',
    dueDate: '2025-10-04',
    isCompleted: false,
  },
  {
    id: '3',
    farmerId: '1',
    taskTitle: 'Feed Inventory Update',
    taskDescription: 'Update feed stock levels and place order if needed',
    dueDate: '2025-10-04',
    isCompleted: false,
  },
  {
    id: '4',
    farmerId: '1',
    taskTitle: 'Equipment Sanitization',
    taskDescription: 'Clean and disinfect feeders and waterers',
    dueDate: '2025-10-04',
    isCompleted: false,
  },
];

export const mockCommunityPosts: CommunityPost[] = [
  {
    id: '1',
    farmerId: '2',
    farmerName: 'Ramesh Kumar',
    farmerLocation: 'Wayanad',
    content:
      "My pig herd's health has improved drastically after following the AI vaccination reminders — zero infections this season!",
    likesCount: 45,
    commentsCount: 12,
    createdAt: '2025-10-04T12:00:00Z',
  },
  {
    id: '2',
    farmerId: '3',
    farmerName: 'Priya Nair',
    farmerLocation: 'Thrissur',
    content:
      'Just installed automated temperature monitoring in my poultry shed. The alerts are really helpful in preventing heat stress.',
    imageUrl: 'https://images.pexels.com/photos/2255459/pexels-photo-2255459.jpeg',
    likesCount: 32,
    commentsCount: 8,
    createdAt: '2025-10-03T18:30:00Z',
  },
  {
    id: '3',
    farmerId: '4',
    farmerName: 'Suresh Babu',
    farmerLocation: 'Palakkad',
    content: 'Looking for advice on best practices for broiler feed during monsoon season. Any suggestions?',
    likesCount: 18,
    commentsCount: 15,
    createdAt: '2025-10-03T10:15:00Z',
  },
];

export const mockGovernmentSchemes: GovernmentScheme[] = [
  {
    id: '1',
    schemeName: 'National Livestock Health & Disease Control Program (NLHDCP)',
    description:
      'Central scheme providing support for vaccination, disease surveillance, and veterinary care. Targets smallholder livestock and poultry farmers.',
    eligibilityCriteria: 'Small and marginal farmers with registered livestock',
    officialWebsite: 'https://nddb.coop',
    schemeType: 'Vaccination & Health',
  },
  {
    id: '2',
    schemeName: 'Poultry Development Scheme',
    description:
      'Provides financial and technical assistance for setting up or upgrading poultry farms. Includes subsidies for poultry equipment, feed, and vaccination.',
    eligibilityCriteria: 'Small and marginal farmers in rural areas',
    officialWebsite: 'https://animalhusbandry.kerala.gov.in',
    schemeType: 'Infrastructure & Equipment',
  },
  {
    id: '3',
    schemeName: 'Livestock Insurance Scheme',
    description:
      'Offers insurance coverage for poultry and livestock against disease, death, or natural disasters. Government subsidizes majority of premium.',
    eligibilityCriteria: 'All registered farmers with valid farm documentation',
    officialWebsite: 'https://nlm.nic.in',
    schemeType: 'Insurance',
  },
  {
    id: '4',
    schemeName: 'Rashtriya Gokul Mission (RGM)',
    description:
      'Focuses on development and conservation of indigenous cattle breeds. Provides financial assistance for breed improvement and health care.',
    eligibilityCriteria: 'Small and marginal farmers keeping indigenous cattle',
    officialWebsite: 'https://rgm.nic.in',
    schemeType: 'Breed Development',
  },
  {
    id: '5',
    schemeName: 'National Livestock Mission - Fodder & Feed Support',
    description:
      'Provides subsidies for quality feed, fodder seeds, and feed preparation equipment. Aims to improve livestock nutrition and productivity.',
    eligibilityCriteria: 'All smallholder farmers',
    officialWebsite: 'https://nlm.nic.in',
    schemeType: 'Feed & Nutrition',
  },
];

export const mockWeatherData: WeatherData[] = [
  { temperature: 28, humidity: 75, rainfall: 2.5, date: '2025-09-30' },
  { temperature: 29, humidity: 72, rainfall: 0, date: '2025-10-01' },
  { temperature: 27, humidity: 78, rainfall: 5.2, date: '2025-10-02' },
  { temperature: 26, humidity: 82, rainfall: 8.1, date: '2025-10-03' },
  { temperature: 28, humidity: 76, rainfall: 1.3, date: '2025-10-04' },
];

export const mockEducationModules: EducationModule[] = [
  {
    id: '1',
    title: 'Chicken Farming Guide',
    description: 'Complete guide to chicken farming from basics to advanced techniques',
    youtubePlaylistUrl: 'https://youtube.com/playlist?list=PLixRg2CDCcQaAG0YaG2E6_8O1edXZC4og&si=PkxEXkCfbScBAILE',
  },
  {
    id: '2',
    title: 'Vaccination Schedules',
    description: 'Complete guide to vaccination protocols for poultry and pigs',
    youtubePlaylistUrl: 'https://www.youtube.com/playlist?list=PLExample2',
  },
  {
    id: '3',
    title: 'Feed and Nutrition',
    description: 'Optimal feeding practices for different growth stages',
    youtubePlaylistUrl: 'https://www.youtube.com/playlist?list=PLExample3',
  },
  {
    id: '4',
    title: 'Biosecurity Practices',
    description: 'Essential biosecurity measures to prevent disease outbreaks',
    youtubePlaylistUrl: 'https://www.youtube.com/playlist?list=PLExample4',
  },
  {
    id: '5',
    title: 'Farm Record Keeping',
    description: 'Maintaining accurate records for compliance and management',
    youtubePlaylistUrl: 'https://www.youtube.com/playlist?list=PLExample5',
  },
];

export const mockQuiz: Quiz = {
  id: '1',
  moduleId: '4',
  title: 'Biosecurity Practices Quiz',
  questions: [
    {
      id: '1',
      question: 'What is the primary purpose of biosecurity in livestock farming?',
      options: [
        'To increase profits',
        'To prevent disease introduction and spread',
        'To reduce feed costs',
        'To improve animal appearance',
      ],
      correctAnswer: 1,
    },
    {
      id: '2',
      question: 'How often should farm vehicles be disinfected?',
      options: ['Once a month', 'Once a week', 'Before every entry to farm', 'Only when visibly dirty'],
      correctAnswer: 2,
    },
    {
      id: '3',
      question: 'What is the recommended quarantine period for new animals?',
      options: ['3-5 days', '7-10 days', '14-21 days', '30 days'],
      correctAnswer: 2,
    },
    {
      id: '4',
      question: 'Which of the following is NOT a good biosecurity practice?',
      options: [
        'Restricting visitor access',
        'Sharing equipment with neighboring farms',
        'Regular health monitoring',
        'Proper waste disposal',
      ],
      correctAnswer: 1,
    },
    {
      id: '5',
      question: 'What should be done with dead animals immediately?',
      options: [
        'Leave them in the shed',
        'Bury them far from water sources',
        'Feed to other animals',
        'Throw in nearby river',
      ],
      correctAnswer: 1,
    },
  ],
};
