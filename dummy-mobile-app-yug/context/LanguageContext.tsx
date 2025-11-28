import React, { createContext, useContext, useState, ReactNode } from 'react';

export type Language = 'English' | 'Hindi' | 'Marathi' | 'Punjabi' | 'Malayalam' | 'Bengali';

interface LanguageContextType {
  currentLanguage: Language;
  setLanguage: (language: Language) => void;
  translations: any;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

// Dashboard translations
const dashboardTranslations = {
  English: {
    welcome: 'Welcome',
    totalAnimals: 'Total Animals',
    monitored: 'Monitored',
    activeAlerts: 'Active Alerts',
    weatherConditions: 'Weather Conditions',
    temperature: 'Temperature',
    humidity: 'Humidity',
    rainfall: 'Rainfall',
    healthMonitoring: 'Health Monitoring',
    dailyTasks: 'Daily Tasks',
    recentAlerts: 'Recent Alerts',
    visitorLogs: 'Recent Visitor Logs',
    viewAll: 'View All',
    completed: 'Completed',
    pending: 'Pending',
    bodyTemperature: 'Body Temperature',
    heartRate: 'Heart Rate',
    activityIndex: 'Activity Index',
    lastUpdated: 'Last Updated',
    // Additional translations for complete dashboard
    earTag: 'Ear Tag',
    realTimeMonitoring: 'Real-time animal health monitoring',
    recentFarmActivity: 'Recent farm activity',
    tasksForToday: 'Tasks for Today',
    smartSuggestions: 'Smart Suggestions',
    weatherDetails: 'Weather Details',
    activitySteps: 'Activity Steps',
    restingDuration: 'Resting Duration',
    // Alert types
    temperatureAlert: 'High Temperature Alert',
    temperatureAlertMsg: 'Body temperature elevated above normal range',
    activityAlert: 'Low Activity Alert', 
    activityAlertMsg: 'Reduced movement detected for extended period',
    healthAlert: 'Health Monitoring Alert',
    healthAlertMsg: 'Irregular vital signs detected',
    lowActivityDetected: 'Low Activity Detected',
    lowActivityMsg: 'Bird PT002 shows reduced motion. Recommend checking feed area for crowding.',
    highTempAlert: 'High Temperature Alert',
    highTempMsg: 'Bird PT003 temperature at 42.8°C - significantly above normal. Immediate attention required.',
    vaccinationDue: 'Vaccination Due',
    vaccinationMsg: 'Scheduled vaccination for batch B-102 is due today.',
    // Task contents
    morningInspection: 'Morning Health Inspection',
    morningInspectionDesc: 'Check all birds for signs of illness or distress',
    waterQualityCheck: 'Water Quality Check',
    waterQualityCheckDesc: 'Test water pH and sanitizer levels',
    feedInventoryUpdate: 'Feed Inventory Update',
    feedInventoryUpdateDesc: 'Update feed stock levels and place order if needed',
    equipmentSanitization: 'Equipment Sanitization',
    equipmentSanitizationDesc: 'Clean and disinfect feeders and waterers',
    // Smart suggestions
    suggestion1: 'Two birds show reduced motion. Recommend checking feed area for crowding.',
    suggestion2: 'Temperature rising above 28°C. Consider activating cooling systems in sheds.',
    // Visitor purposes and details
    deliveryPurpose: 'Feed Delivery',
    vetVisitPurpose: 'Veterinary Consultation',
    maintenancePurpose: 'Equipment Maintenance',
    inspectionPurpose: 'Government Inspection',
    cctvCheckPurpose: 'CCTV System Check',
    feedSupplier: 'Feed Supplier',
    veterinarian: 'Veterinarian',
    equipmentMaintenance: 'Equipment Maintenance',
    routineHealthCheck: 'Routine Health Check',
    cctvSystemCheck: 'CCTV System Check',
    // Visitor names and details
    drSuresh: 'Dr. Suresh (Veterinarian)',
    unknown: 'Unknown',
    // Animal breeds and types
    layer: 'Layer',
    broiler: 'Broiler',
    adult: 'Adult',
    young: 'Young',
    grower: 'Grower',
    // Activity levels
    high: 'High',
    low: 'Low',
    inactive: 'Inactive',
    restless: 'Restless',
    // Weather elements
    precipitation: 'Precipitation',
    wind: 'Wind',
    humidityLevels: 'Humidity Levels (14 Days)',
    rainfallDistribution: 'Rainfall Distribution (14 Days)',
    dailyRainfall: 'Daily Rainfall (mm) - October 2025'
  },
  Hindi: {
    welcome: 'स्वागत है',
    totalAnimals: 'कुल पशु',
    monitored: 'निगरानी में',
    activeAlerts: 'सक्रिय अलर्ट',
    weatherConditions: 'मौसम की स्थिति',
    temperature: 'तापमान',
    humidity: 'नमी',
    rainfall: 'वर्षा',
    healthMonitoring: 'स्वास्थ्य निगरानी',
    dailyTasks: 'दैनिक कार्य',
    recentAlerts: 'हाल की अलर्ट',
    visitorLogs: 'हाल के आगंतुक लॉग',
    viewAll: 'सभी देखें',
    completed: 'पूर्ण',
    pending: 'लंबित',
    bodyTemperature: 'शरीर का तापमान',
    heartRate: 'हृदय गति',
    activityIndex: 'गतिविधि सूचकांक',
    lastUpdated: 'अंतिम अपडेट',
    // Additional translations
    earTag: 'ईयर टैग',
    realTimeMonitoring: 'वास्तविक समय पशु स्वास्थ्य निगरानी',
    recentFarmActivity: 'हाल की फार्म गतिविधि',
    tasksForToday: 'आज के कार्य',
    smartSuggestions: 'स्मार्ट सुझाव',
    weatherDetails: 'मौसम विवरण',
    activitySteps: 'गतिविधि चरण',
    restingDuration: 'आराम की अवधि',
    // Alert types
    temperatureAlert: 'उच्च तापमान अलर्ट',
    temperatureAlertMsg: 'शरीर का तापमान सामान्य सीमा से ऊपर है',
    activityAlert: 'कम गतिविधि अलर्ट',
    activityAlertMsg: 'लंबे समय तक कम हरकत का पता चला',
    healthAlert: 'स्वास्थ्य निगरानी अलर्ट',
    healthAlertMsg: 'अनियमित महत्वपूर्ण संकेत मिले',
    lowActivityDetected: 'कम गतिविधि का पता चला',
    lowActivityMsg: 'पक्षी PT002 कम हरकत दिखा रहा है। फ़ीड क्षेत्र में भीड़ की जांच करने की सिफारिश।',
    highTempAlert: 'उच्च तापमान अलर्ट',
    highTempMsg: 'पक्षी PT003 का तापमान 42.8°C है - सामान्य से काफी ऊपर। तत्काल ध्यान आवश्यक।',
    vaccinationDue: 'टीकाकरण देय',
    vaccinationMsg: 'बैच B-102 के लिए निर्धारित टीकाकरण आज देय है।',
    // Task contents
    morningInspection: 'सुबह स्वास्थ्य निरीक्षण',
    morningInspectionDesc: 'बीमारी या परेशानी के लक्षणों के लिए सभी पक्षियों की जांच करें',
    waterQualityCheck: 'पानी की गुणवत्ता जांच',
    waterQualityCheckDesc: 'पानी का pH और सैनिटाइज़र स्तर जांचें',
    feedInventoryUpdate: 'फ़ीड इन्वेंटरी अपडेट',
    feedInventoryUpdateDesc: 'फ़ीड स्टॉक का स्तर अपडेट करें और आवश्यकता होने पर ऑर्डर दें',
    equipmentSanitization: 'उपकरण सैनिटेशन',
    equipmentSanitizationDesc: 'फीडर और पानी के बर्तन साफ और कीटाणुरहित करें',
    // Smart suggestions
    suggestion1: 'दो पक्षी कम हरकत दिखा रहे हैं। फ़ीड क्षेत्र में भीड़ की जांच करने की सिफारिश।',
    suggestion2: 'तापमान 28°C से ऊपर बढ़ रहा है। शेड में कूलिंग सिस्टम सक्रिय करने पर विचार करें।',
    // Visitor purposes and details
    deliveryPurpose: 'फ़ीड डिलीवरी',
    vetVisitPurpose: 'पशु चिकित्सा परामर्श',
    maintenancePurpose: 'उपकरण रखरखाव',
    inspectionPurpose: 'सरकारी निरीक्षण',
    cctvCheckPurpose: 'CCTV सिस्टम जांच',
    feedSupplier: 'फ़ीड आपूर्तिकर्ता',
    veterinarian: 'पशु चिकित्सक',
    equipmentMaintenance: 'उपकरण रखरखाव',
    routineHealthCheck: 'नियमित स्वास्थ्य जांच',
    cctvSystemCheck: 'CCTV सिस्टम जांच',
    // Visitor names and details
    drSuresh: 'डॉ. सुरेश (पशु चिकित्सक)',
    unknown: 'अज्ञात',
    // Animal breeds and types
    layer: 'लेयर',
    broiler: 'ब्रॉयलर',
    adult: 'वयस्क',
    young: 'युवा',
    grower: 'ग्रोअर',
    // Activity levels
    high: 'उच्च',
    low: 'कम',
    inactive: 'निष्क्रिय',
    restless: 'बेचैन',
    // Weather elements
    precipitation: 'वर्षा',
    wind: 'हवा',
    humidityLevels: 'नमी का स्तर (14 दिन)',
    rainfallDistribution: 'वर्षा वितरण (14 दिन)',
    dailyRainfall: 'दैनिक वर्षा (मिमी) - अक्टूबर 2025'
  },
  Marathi: {
    welcome: 'स्वागत',
    totalAnimals: 'एकूण प्राणी',
    monitored: 'निरीक्षणाधीन',
    activeAlerts: 'सक्रिय सूचना',
    weatherConditions: 'हवामान परिस्थिती',
    temperature: 'तापमान',
    humidity: 'आर्द्रता',
    rainfall: 'पाऊस',
    healthMonitoring: 'आरोग्य निरीक्षण',
    dailyTasks: 'दैनंदिन कामे',
    recentAlerts: 'अलीकडील सूचना',
    visitorLogs: 'अलीकडील भेटकरू नोंदी',
    viewAll: 'सर्व पहा',
    completed: 'पूर्ण',
    pending: 'प्रलंबित',
    bodyTemperature: 'शरीराचे तापमान',
    heartRate: 'हृदयाची गती',
    activityIndex: 'क्रियाकलाप निर्देशांक',
    lastUpdated: 'शेवटचे अपडेट',
    // Additional translations
    earTag: 'कान टॅग',
    realTimeMonitoring: 'रिअल-टाइम प्राणी आरोग्य निरीक्षण',
    recentFarmActivity: 'अलीकडील शेती क्रियाकलाप',
    tasksForToday: 'आजची कामे',
    smartSuggestions: 'स्मार्ट सूचना',
    weatherDetails: 'हवामान तपशील',
    activitySteps: 'क्रियाकलाप पावले',
    restingDuration: 'विश्रांती कालावधी',
    // Alert types
    temperatureAlert: 'उच्च तापमान सूचना',
    temperatureAlertMsg: 'शरीराचे तापमान सामान्य मर्यादेपेक्षा जास्त',
    activityAlert: 'कमी क्रियाकलाप सूचना',
    activityAlertMsg: 'दीर्घकाळ कमी हालचाल आढळली',
    healthAlert: 'आरोग्य निरीक्षण सूचना',
    healthAlertMsg: 'अनियमित महत्वाची चिन्हे आढळली',
    // Task contents
    morningInspection: 'सकाळची आरोग्य तपासणी',
    morningInspectionDesc: 'आजार किंवा त्रासाच्या लक्षणांसाठी सर्व पक्ष्यांची तपासणी करा',
    waterQualityCheck: 'पाण्याची गुणवत्ता तपासणी',
    waterQualityCheckDesc: 'पाण्याचे pH आणि सॅनिटायझर पातळी तपासा',
    feedInventoryUpdate: 'खाद्य यादी अपडेट',
    feedInventoryUpdateDesc: 'खाद्य साठ्याची पातळी अपडेट करा आणि गरज भासल्यास ऑर्डर द्या',
    equipmentSanitization: 'उपकरणे स्वच्छता',
    equipmentSanitizationDesc: 'फीडर आणि पाण्याची भांडी स्वच्छ आणि निर्जंतुक करा',
    // Smart suggestions
    suggestion1: 'दोन पक्षी कमी हालचाल दाखवत आहेत. खाद्य क्षेत्रात गर्दी तपासण्याची शिफारस.',
    suggestion2: 'तापमान २८°C च्या वर वाढत आहे. शेडमध्ये कूलिंग सिस्टम सक्रिय करण्याचा विचार करा.',
    // Additional translations for comprehensive coverage
    lowActivityDetected: 'कम क्रियाकलाप आढळला',
    lowActivityMsg: 'पक्षी PT002 कम हालचाल दर्शवत आहे. फीड क्षेत्रातील गर्दीची तपासणी करण्याची शिफारस.',
    highTempAlert: 'उच्च तापमान अलर्ट',
    highTempMsg: 'पक्षी PT003 चे तापमान 42.8°C आहे - सामान्यपेक्षा खूप जास्त. तत्काळ लक्ष आवश्यक.',
    vaccinationDue: 'लसीकरण देय',
    vaccinationMsg: 'बॅच B-102 साठी निर्धारित लसीकरण आज देय आहे.',
    // Visitor purposes and details
    deliveryPurpose: 'फीड डिलिव्हरी',
    vetVisitPurpose: 'पशुवैद्यक सल्लामसलत',
    maintenancePurpose: 'उपकरणे देखभाल',
    inspectionPurpose: 'सरकारी तपासणी',
    cctvCheckPurpose: 'CCTV सिस्टम तपासणी',
    feedSupplier: 'फीड पुरवठादार',
    veterinarian: 'पशुवैद्य',
    equipmentMaintenance: 'उपकरणे देखभाल',
    routineHealthCheck: 'नियमित आरोग्य तपासणी',
    cctvSystemCheck: 'CCTV सिस्टम तपासणी',
    // Visitor names and details
    drSuresh: 'डॉ. सुरेश (पशुवैद्य)',
    unknown: 'अज्ञात',
    // Animal breeds and types
    layer: 'लेयर',
    broiler: 'ब्रॉयलर',
    adult: 'प्रौढ',
    young: 'तरुण',
    grower: 'ग्रोअर',
    // Activity levels
    high: 'उच्च',
    low: 'कम',
    inactive: 'निष्क्रिय',
    restless: 'अस्वस्थ',
    // Weather elements
    precipitation: 'पर्जन्यमान',
    wind: 'वारा',
    humidityLevels: 'आर्द्रता पातळी (14 दिवस)',
    rainfallDistribution: 'पर्जन्यमान वितरण (14 दिवस)',
    dailyRainfall: 'दैनिक पर्जन्यमान (मिमी) - ऑक्टोबर 2025'
  },
  Punjabi: {
    welcome: 'ਸੁਆਗਤ ਹੈ',
    totalAnimals: 'ਕੁੱਲ ਜਾਨਵਰ',
    monitored: 'ਨਿਗਰਾਨੀ ਵਿੱਚ',
    activeAlerts: 'ਸਰਗਰਮ ਚੇਤਾਵਨੀਆਂ',
    weatherConditions: 'ਮੌਸਮੀ ਸਥਿਤੀਆਂ',
    temperature: 'ਤਾਪਮਾਨ',
    humidity: 'ਨਮੀ',
    rainfall: 'ਬਾਰਿਸ਼',
    healthMonitoring: 'ਸਿਹਤ ਨਿਗਰਾਨੀ',
    dailyTasks: 'ਰੋਜ਼ਾਨਾ ਕੰਮ',
    recentAlerts: 'ਹਾਲ ਦੀਆਂ ਚੇਤਾਵਨੀਆਂ',
    visitorLogs: 'ਹਾਲ ਦੇ ਮਿਲਣ ਵਾਲੇ ਲੌਗ',
    viewAll: 'ਸਭ ਵੇਖੋ',
    completed: 'ਪੂਰਾ',
    pending: 'ਬਾਕੀ',
    bodyTemperature: 'ਸਰੀਰ ਦਾ ਤਾਪਮਾਨ',
    heartRate: 'ਦਿਲ ਦੀ ਧੜਕਣ',
    activityIndex: 'ਗਤੀਵਿਧੀ ਸੂਚਕਾਂਕ',
    lastUpdated: 'ਆਖਰੀ ਅਪਡੇਟ',
    // Additional translations
    earTag: 'ਕੰਨ ਟੈਗ',
    realTimeMonitoring: 'ਰੀਅਲ-ਟਾਈਮ ਜਾਨਵਰ ਸਿਹਤ ਨਿਗਰਾਨੀ',
    recentFarmActivity: 'ਹਾਲ ਦੀ ਫਾਰਮ ਗਤੀਵਿਧੀ',
    tasksForToday: 'ਅੱਜ ਦੇ ਕੰਮ',
    smartSuggestions: 'ਸਮਾਰਟ ਸੁਝਾਅ',
    weatherDetails: 'ਮੌਸਮ ਵੇਰਵੇ',
    activitySteps: 'ਗਤੀਵਿਧੀ ਕਦਮ',
    restingDuration: 'ਆਰਾਮ ਦੀ ਮਿਆਦ',
    // Alert types
    temperatureAlert: 'ਉਚ ਤਾਪਮਾਨ ਚੇਤਾਵਨੀ',
    temperatureAlertMsg: 'ਸਰੀਰ ਦਾ ਤਾਪਮਾਨ ਆਮ ਸੀਮਾ ਤੋਂ ਉੱਪਰ',
    activityAlert: 'ਘੱਟ ਗਤੀਵਿਧੀ ਚੇਤਾਵਨੀ',
    activityAlertMsg: 'ਲੰਬੇ ਸਮੇਂ ਲਈ ਘੱਟ ਹਿਲਜੁਲ ਮਿਲੀ',
    healthAlert: 'ਸਿਹਤ ਨਿਗਰਾਨੀ ਚੇਤਾਵਨੀ',
    healthAlertMsg: 'ਅਨਿਯਮਿਤ ਜ਼ਰੂਰੀ ਨਿਸ਼ਾਨ ਮਿਲੇ',
    // Task contents
    morningInspection: 'ਸਵੇਰ ਦੀ ਸਿਹਤ ਜਾਂਚ',
    morningInspectionDesc: 'ਬਿਮਾਰੀ ਜਾਂ ਮੁਸ਼ਕਿਲ ਦੇ ਲੱਛਣਾਂ ਲਈ ਸਾਰੇ ਪੰਛੀਆਂ ਦੀ ਜਾਂਚ ਕਰੋ',
    waterQualityCheck: 'ਪਾਣੀ ਦੀ ਗੁਣਵੱਤਾ ਜਾਂਚ',
    waterQualityCheckDesc: 'ਪਾਣੀ ਦਾ pH ਅਤੇ ਸੈਨਿਟਾਈਜ਼ਰ ਪੱਧਰ ਜਾਂਚੋ',
    feedInventoryUpdate: 'ਫੀਡ ਸੂਚੀ ਅਪਡੇਟ',
    feedInventoryUpdateDesc: 'ਫੀਡ ਸਟਾਕ ਪੱਧਰ ਅਪਡੇਟ ਕਰੋ ਅਤੇ ਲੋੜ ਪੈਣ ਤੇ ਆਰਡਰ ਦਿਓ',
    equipmentSanitization: 'ਸਾਜ਼ੋ-ਸਾਮਾਨ ਸਫਾਈ',
    equipmentSanitizationDesc: 'ਫੀਡਰ ਅਤੇ ਪਾਣੀ ਦੇ ਬਰਤਨ ਸਾਫ਼ ਅਤੇ ਰੋਗਾਣੂ-ਮੁਕਤ ਕਰੋ',
    // Smart suggestions
    suggestion1: 'ਦੋ ਪੰਛੀ ਘੱਟ ਹਿਲਜੁਲ ਦਿਖਾ ਰਹੇ ਹਨ। ਫੀਡ ਖੇਤਰ ਵਿੱਚ ਭੀੜ ਦੀ ਜਾਂਚ ਦੀ ਸਿਫਾਰਸ਼।',
    suggestion2: 'ਤਾਪਮਾਨ 28°C ਤੋਂ ਉੱਪਰ ਵਧ ਰਿਹਾ ਹੈ। ਸ਼ੈੱਡਾਂ ਵਿੱਚ ਕੂਲਿੰਗ ਸਿਸਟਮ ਸਰਗਰਮ ਕਰਨ ਬਾਰੇ ਸੋਚੋ।',
    // Visitor purposes
    deliveryPurpose: 'ਫੀਡ ਡਿਲੀਵਰੀ',
    vetVisitPurpose: 'ਪਸ਼ੂ ਚਿਕਿਤਸਾ ਸਲਾਹ',
    maintenancePurpose: 'ਸਾਜ਼ੋ-ਸਾਮਾਨ ਦੇਖਭਾਲ',
    inspectionPurpose: 'ਸਰਕਾਰੀ ਨਿਰੀਖਣ',
    cctvCheckPurpose: 'CCTV ਸਿਸਟਮ ਜਾਂਚ'
  },
  Malayalam: {
    welcome: 'സ്വാഗതം',
    totalAnimals: 'മൊത്തം മൃഗങ്ങൾ',
    monitored: 'നിരീക്ഷണത്തിൽ',
    activeAlerts: 'സജീവ അലേർട്ടുകൾ',
    weatherConditions: 'കാലാവസ്ഥാ സാഹചര്യങ്ങൾ',
    temperature: 'താപനില',
    humidity: 'ആർദ്രത',
    rainfall: 'മഴ',
    healthMonitoring: 'ആരോഗ്യ നിരീക്ഷണം',
    dailyTasks: 'ദൈനംദിന ജോലികൾ',
    recentAlerts: 'സമീപകാല അലേർട്ടുകൾ',
    visitorLogs: 'സമീപകാല സന്ദർശക ലോഗുകൾ',
    viewAll: 'എല്ലാം കാണുക',
    completed: 'പൂർത്തിയായി',
    pending: 'ബാക്കിയുള്ളത്',
    bodyTemperature: 'ശരീര താപനില',
    heartRate: 'ഹൃദയമിടിപ്പ്',
    activityIndex: 'പ്രവർത്തന സൂചിക',
    lastUpdated: 'അവസാനം അപ്ഡേറ്റ് ചെയ്തത്',
    // Additional translations
    earTag: 'കാതിൽ ടാഗ്',
    realTimeMonitoring: 'തത്സമയ മൃഗങ്ങളുടെ ആരോഗ്യ നിരീക്ഷണം',
    recentFarmActivity: 'സമീപകാല കാർഷിക പ്രവർത്തനം',
    tasksForToday: 'ഇന്നത്തെ ജോലികൾ',
    smartSuggestions: 'സ്മാർട്ട് നിർദ്ദേശങ്ങൾ',
    weatherDetails: 'കാലാവസ്ഥാ വിവരങ്ങൾ',
    activitySteps: 'പ്രവർത്തന പടികൾ',
    restingDuration: 'വിശ്രമ സമയം',
    // Alert types
    temperatureAlert: 'ഉയർന്ന താപനില അലേർട്ട്',
    temperatureAlertMsg: 'ശരീര താപനില സാധാരണ പരിധിയേക്കാൾ ഉയർന്നത്',
    activityAlert: 'കുറഞ്ഞ പ്രവർത്തന അലേർട്ട്',
    activityAlertMsg: 'നീണ്ട സമയത്തേക്ക് കുറഞ്ഞ ചലനം കണ്ടെത്തി',
    healthAlert: 'ആരോഗ്യ നിരീക്ഷണ അലേർട്ട്',
    healthAlertMsg: 'അസ്ഥിരമായ സുപ്രധാന അടയാളങ്ങൾ കണ്ടെത്തി',
    // Task contents
    morningInspection: 'രാവിലെ ആരോഗ്യ പരിശോധന',
    morningInspectionDesc: 'രോഗത്തിന്റെയോ ബുദ്ധിമുട്ടിന്റെയോ ലക്ഷണങ്ങൾക്കായി എല്ലാ പക്ഷികളെയും പരിശോധിക്കുക',
    waterQualityCheck: 'ജല ഗുണനിലവാര പരിശോധന',
    waterQualityCheckDesc: 'ജലത്തിന്റെ pH, സാനിറ്റൈസർ അളവ് പരിശോധിക്കുക',
    feedInventoryUpdate: 'തീറ്റ ഇൻവെന്ററി അപ്ഡേറ്റ്',
    feedInventoryUpdateDesc: 'തീറ്റ സ്റ്റോക്ക് അളവ് അപ്ഡേറ്റ് ചെയ്യുകയും ആവശ്യമെങ്കിൽ ഓർഡർ ചെയ്യുകയും ചെയ്യുക',
    equipmentSanitization: 'ഉപകരണ ശുചിത്വം',
    equipmentSanitizationDesc: 'ഫീഡറുകളും ജല പാത്രങ്ങളും വൃത്തിയാക്കി അണുവിമുക്തമാക്കുക',
    // Smart suggestions
    suggestion1: 'രണ്ട് പക്ഷികൾ കുറഞ്ഞ ചലനം കാണിക്കുന്നു. തീറ്റ മേഖലയിൽ തിരക്ക് പരിശോധിക്കാൻ ശുപാർശ ചെയ്യുന്നു.',
    suggestion2: 'താപനില 28°C കവിഞ്ഞ് ഉയരുന്നു. ഷെഡുകളിൽ കൂളിംഗ് സംവിധാനങ്ങൾ സജീവമാക്കുന്നത് പരിഗണിക്കുക.',
    // Visitor purposes
    deliveryPurpose: 'തീറ്റ വിതരണം',
    vetVisitPurpose: 'മൃഗചികിത്സ കൺസൾട്ടേഷൻ',
    maintenancePurpose: 'ഉപകരണ അറ്റകുറ്റപ്പണി',
    inspectionPurpose: 'ഗവൺമെന്റ് പരിശോധന',
    cctvCheckPurpose: 'CCTV സിസ്റ്റം പരിശോധന'
  },
  Bengali: {
    welcome: 'স্বাগতম',
    totalAnimals: 'মোট পশু',
    monitored: 'নিরীক্ষণাধীন',
    activeAlerts: 'সক্রিয় সতর্কতা',
    weatherConditions: 'আবহাওয়ার অবস্থা',
    temperature: 'তাপমাত্রা',
    humidity: 'আর্দ্রতা',
    rainfall: 'বৃষ্টিপাত',
    healthMonitoring: 'স্বাস্থ্য নিরীক্ষণ',
    dailyTasks: 'দৈনন্দিন কাজ',
    recentAlerts: 'সাম্প্রতিক সতর্কতা',
    visitorLogs: 'সাম্প্রতিক দর্শনার্থী লগ',
    viewAll: 'সব দেখুন',
    completed: 'সম্পন্ন',
    pending: 'অপেক্ষমাণ',
    bodyTemperature: 'শরীরের তাপমাত্রা',
    heartRate: 'হৃদস্পন্দন',
    activityIndex: 'কার্যকলাপ সূচক',
    lastUpdated: 'সর্বশেষ আপডেট',
    // Additional translations
    earTag: 'কানের ট্যাগ',
    realTimeMonitoring: 'রিয়েল-টাইম পশু স্বাস্থ্য নিরীক্ষণ',
    recentFarmActivity: 'সাম্প্রতিক খামার কার্যকলাপ',
    tasksForToday: 'আজকের কাজ',
    smartSuggestions: 'স্মার্ট পরামর্শ',
    weatherDetails: 'আবহাওয়ার বিবরণ',
    activitySteps: 'কার্যকলাপ ধাপ',
    restingDuration: 'বিশ্রামের সময়কাল',
    // Alert types
    temperatureAlert: 'উচ্চ তাপমাত্রা সতর্কতা',
    temperatureAlertMsg: 'শরীরের তাপমাত্রা স্বাভাবিক সীমার উপরে',
    activityAlert: 'কম কার্যকলাপ সতর্কতা',
    activityAlertMsg: 'দীর্ঘ সময়ের জন্য কম নড়াচড়া শনাক্ত করা হয়েছে',
    healthAlert: 'স্বাস্থ্য নিরীক্ষণ সতর্কতা',
    healthAlertMsg: 'অনিয়মিত গুরুত্বপূর্ণ লক্ষণ শনাক্ত করা হয়েছে',
    // Task contents
    morningInspection: 'সকালের স্বাস্থ্য পরিদর্শন',
    morningInspectionDesc: 'অসুস্থতা বা কষ্টের লক্ষণের জন্য সমস্ত পাখি পরীক্ষা করুন',
    waterQualityCheck: 'পানির গুণমান পরীক্ষা',
    waterQualityCheckDesc: 'পানির pH এবং স্যানিটাইজার মাত্রা পরীক্ষা করুন',
    feedInventoryUpdate: 'খাদ্য তালিকা আপডেট',
    feedInventoryUpdateDesc: 'খাদ্য স্টক মাত্রা আপডেট করুন এবং প্রয়োজনে অর্ডার দিন',
    equipmentSanitization: 'সরঞ্জাম স্যানিটেশন',
    equipmentSanitizationDesc: 'ফিডার এবং পানির পাত্র পরিষ্কার ও জীবাণুমুক্ত করুন',
    // Smart suggestions
    suggestion1: 'দুটি পাখি কম নড়াচড়া দেখাচ্ছে। খাদ্য এলাকায় ভিড় পরীক্ষা করার সুপারিশ।',
    suggestion2: 'তাপমাত্রা ২৮°সে এর উপরে বৃদ্ধি পাচ্ছে। শেডগুলিতে কুলিং সিস্টেম সক্রিয় করার কথা বিবেচনা করুন।',
    // Visitor purposes
    deliveryPurpose: 'খাদ্য সরবরাহ',
    vetVisitPurpose: 'পশু চিকিৎসা পরামর্শ',
    maintenancePurpose: 'সরঞ্জাম রক্ষণাবেক্ষণ',
    inspectionPurpose: 'সরকারি পরিদর্শন',
    cctvCheckPurpose: 'CCTV সিস্টেম পরীক্ষা'
  }
};

interface LanguageProviderProps {
  children: ReactNode;
}

export function LanguageProvider({ children }: LanguageProviderProps) {
  const [currentLanguage, setCurrentLanguage] = useState<Language>('English');

  const setLanguage = (language: Language) => {
    setCurrentLanguage(language);
  };

  const translations = dashboardTranslations[currentLanguage];

  return (
    <LanguageContext.Provider value={{ currentLanguage, setLanguage, translations }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}