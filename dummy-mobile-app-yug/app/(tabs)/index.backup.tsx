// import React, { useState } from 'react';
// import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions, Modal } from 'react-native';
// import { useAuth } from '@/context/AuthContext';
// import { useLanguage } from '@/context/LanguageContext';
// import { Card } from '@/components/Card';
// import { mockAnimals, mockSensorReadings, mockAlerts, mockVisitorLogs, mockDailyTasks, mockWeatherData } from '@/data/mockData';
// import { TriangleAlert as AlertTriangle, ThermometerSun, Droplets, CloudRain, Activity, CircleCheck as CheckCircle2, Circle, X } from 'lucide-react-native';

// const { width } = Dimensions.get('window');

// export default function DashboardScreen() {
//   const { user, farmDetails } = useAuth();
//   const { translations } = useLanguage();
//   const [selectedAnimalId, setSelectedAnimalId] = useState<string | null>(null);
//   const [showWeatherCharts, setShowWeatherCharts] = useState(false);
//   const [tasks, setTasks] = useState(mockDailyTasks);

//   const isFarmer = user?.role === 'farmer';
//   const isNonFarmer = user && ['vet', 'auditor', 'cleaner'].includes(user.role);

//   const totalAnimals = farmDetails?.poultryFlockSize || farmDetails?.pigHerdSize || 20;
//   const unreadAlerts = mockAlerts.filter((a) => !a.isRead);
//   const completedTasks = tasks.filter((t) => t.isCompleted).length;
//   const latestWeather = mockWeatherData[mockWeatherData.length - 1];

//   // Non-farmer dashboard
//   if (isNonFarmer) {
//     return (
//       <ScrollView style={styles.container} contentContainerStyle={styles.nonFarmerContent}>
//         <View style={styles.welcomeCard}>
//           <Text style={styles.welcomeTitle}>Welcome, {user?.name}!</Text>
//           <Text style={styles.welcomeSubtitle}>
//             You are logged in as {user?.role.charAt(0).toUpperCase() + user?.role.slice(1)}
//           </Text>
//         </View>

//         <View style={styles.infoCard}>
//           <Text style={styles.infoTitle}>Quick Actions</Text>
//           <Text style={styles.infoText}>
//             • Go to Profile tab to generate your QR code
//           </Text>
//           <Text style={styles.infoText}>
//             • Scan your QR code at the farm entrance
//           </Text>
//           <Text style={styles.infoText}>
//             • Your entry will be logged automatically
//           </Text>
//         </View>

//         <View style={styles.infoCard}>
//           <Text style={styles.infoTitle}>Your Information</Text>
//           <View style={styles.infoRow}>
//             <Text style={styles.infoLabel}>Role:</Text>
//             <Text style={styles.infoValue}>{user?.role.charAt(0).toUpperCase() + user?.role.slice(1)}</Text>
//           </View>
//           <View style={styles.infoRow}>
//             <Text style={styles.infoLabel}>Name:</Text>
//             <Text style={styles.infoValue}>{user?.name}</Text>
//           </View>
//           <View style={styles.infoRow}>
//             <Text style={styles.infoLabel}>User ID:</Text>
//             <Text style={styles.infoValue}>{user?.id}</Text>
//           </View>
//         </View>
//       </ScrollView>
//     );
//   }

//   // Translation mapping functions
//   const getTaskTitle = (taskTitle: string) => {
//     const taskMap: { [key: string]: string } = {
//       'Morning Health Inspection': translations.morningInspection,
//       'Water Quality Check': translations.waterQualityCheck,
//       'Feed Inventory Update': translations.feedInventoryUpdate,
//       'Equipment Sanitization': translations.equipmentSanitization,
//     };
//     return taskMap[taskTitle] || taskTitle;
//   };

//   const getTaskDescription = (taskDescription: string) => {
//     const descMap: { [key: string]: string } = {
//       'Check all birds for signs of illness or distress': translations.morningInspectionDesc,
//       'Test water pH and sanitizer levels': translations.waterQualityCheckDesc,
//       'Update feed stock levels and place order if needed': translations.feedInventoryUpdateDesc,
//       'Clean and disinfect feeders and waterers': translations.equipmentSanitizationDesc,
//     };
//     return descMap[taskDescription] || taskDescription;
//   };

//   const getVisitorPurpose = (purpose: string) => {
//     const purposeMap: { [key: string]: string } = {
//       'Feed Delivery': translations.deliveryPurpose,
//       'Veterinary Consultation': translations.vetVisitPurpose,
//       'Equipment Maintenance': translations.maintenancePurpose,
//       'Government Inspection': translations.inspectionPurpose,
//       'CCTV System Check': translations.cctvCheckPurpose,
//       'Routine Health Check': translations.routineHealthCheck,
//     };
//     return purposeMap[purpose] || purpose;
//   };

//   const getVisitorName = (name: string) => {
//     const nameMap: { [key: string]: string } = {
//       'Dr. Suresh (Veterinarian)': translations.drSuresh,
//       'Unknown': translations.unknown,
//     };
//     return nameMap[name] || name;
//   };

//   const getAlertTitle = (title: string) => {
//     const alertMap: { [key: string]: string } = {
//       'High Temperature Alert': translations.highTempAlert,
//       'Low Activity Alert': translations.activityAlert,
//       'Low Activity Detected': translations.lowActivityDetected,
//       'Health Monitoring Alert': translations.healthAlert,
//       'Vaccination Due': translations.vaccinationDue,
//     };
//     return alertMap[title] || title;
//   };

//   const getAlertMessage = (message: string) => {
//     const msgMap: { [key: string]: string } = {
//       'Body temperature elevated above normal range': translations.temperatureAlertMsg,
//       'Reduced movement detected for extended period': translations.activityAlertMsg,
//       'Irregular vital signs detected': translations.healthAlertMsg,
//       'Bird PT002 shows reduced motion. Recommend checking feed area for crowding.': translations.lowActivityMsg,
//       'Bird PT003 temperature at 42.8°C - significantly above normal. Immediate attention required.': translations.highTempMsg,
//       'Scheduled vaccination for batch B-102 is due today.': translations.vaccinationMsg,
//     };
//     return msgMap[message] || message;
//   };

//   const toggleTaskCompletion = (taskId: string) => {
//     setTasks(prevTasks => 
//       prevTasks.map(task => 
//         task.id === taskId 
//           ? { 
//               ...task, 
//               isCompleted: !task.isCompleted,
//               completedAt: !task.isCompleted ? new Date().toISOString() : undefined
//             }
//           : task
//       )
//     );
//   };

//   const getHealthStatusColor = (reading: typeof mockSensorReadings[0]) => {
//     if (reading.bodyTemperature > 42 || reading.bodyTemperature < 38) return '#ef4444';
//     if (reading.activityIndex === 'Inactive' || reading.activityIndex === 'Low') return '#f59e0b';
//     return '#10b981';
//   };

//   const getActivityIndexColor = (index: string) => {
//     switch (index) {
//       case 'High':
//         return '#10b981';
//       case 'Low':
//         return '#f59e0b';
//       case 'Restless':
//         return '#f97316';
//       case 'Inactive':
//         return '#ef4444';
//       default:
//         return '#6b7280';
//     }
//   };

//   return (
//     <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
//       <Card style={styles.summaryCard}>
//         <Text style={styles.welcomeText}>{translations.welcome}, {user?.name}</Text>
//         <Text style={styles.farmLocation}>{user?.pincode} • {farmDetails?.species.join(', ')}</Text>

//         <View style={styles.summaryGrid}>
//           <View style={styles.summaryItem}>
//             <Text style={styles.summaryValue}>{totalAnimals}</Text>
//             <Text style={styles.summaryLabel}>{translations.totalAnimals}</Text>
//           </View>
//           <View style={styles.summaryItem}>
//             <Text style={styles.summaryValue}>{mockAnimals.length}</Text>
//             <Text style={styles.summaryLabel}>{translations.monitored}</Text>
//           </View>
//           <View style={styles.summaryItem}>
//             <Text style={styles.summaryValue}>{unreadAlerts.length}</Text>
//             <Text style={styles.summaryLabel}>{translations.activeAlerts}</Text>
//           </View>
//         </View>
//       </Card>

//       <TouchableOpacity onPress={() => setShowWeatherCharts(true)}>
//         <Card style={styles.weatherCard}>
//           <Text style={styles.sectionTitle}>{translations.weatherConditions}</Text>
//           <View style={styles.weatherGrid}>
//             <View style={styles.weatherItem}>
//               <ThermometerSun size={32} color="#f59e0b" />
//               <Text style={styles.weatherValue}>{latestWeather.temperature}°C</Text>
//               <Text style={styles.weatherLabel}>{translations.temperature}</Text>
//             </View>
//             <View style={styles.weatherItem}>
//               <Droplets size={32} color="#3b82f6" />
//               <Text style={styles.weatherValue}>{latestWeather.humidity}%</Text>
//               <Text style={styles.weatherLabel}>{translations.humidity}</Text>
//             </View>
//             <View style={styles.weatherItem}>
//               <CloudRain size={32} color="#06b6d4" />
//               <Text style={styles.weatherValue}>{latestWeather.rainfall}mm</Text>
//               <Text style={styles.weatherLabel}>{translations.rainfall}</Text>
//             </View>
//           </View>
//         </Card>
//       </TouchableOpacity>

//       {unreadAlerts.length > 0 && (
//         <Card style={styles.alertsCard}>
//           <View style={styles.alertsHeader}>
//             <AlertTriangle size={24} color="#ef4444" />
//             <Text style={styles.sectionTitle}>{translations.activeAlerts} ({unreadAlerts.length})</Text>
//           </View>
//           {unreadAlerts.map((alert) => (
//             <View key={alert.id} style={[styles.alertItem, styles[`alert${alert.severity}`]]}>
//               <View style={styles.alertContent}>
//                 <Text style={styles.alertTitle}>{getAlertTitle(alert.title)}</Text>
//                 <Text style={styles.alertMessage}>{getAlertMessage(alert.message)}</Text>
//                 <Text style={styles.alertTime}>
//                   {new Date(alert.createdAt).toLocaleTimeString('en-US', {
//                     hour: '2-digit',
//                     minute: '2-digit',
//                   })}
//                 </Text>
//               </View>
//             </View>
//           ))}
//         </Card>
//       )}

//       <Card style={styles.animalsCard}>
//         <Text style={styles.sectionTitle}>{translations.healthMonitoring}</Text>
//         <Text style={styles.sectionSubtitle}>{translations.realTimeMonitoring}</Text>

//         {mockAnimals.map((animal) => {
//           const reading = mockSensorReadings.find((r) => r.animalId === animal.id);
//           if (!reading) return null;

//           const statusColor = getHealthStatusColor(reading);
//           const isExpanded = selectedAnimalId === animal.id;

//           return (
//             <TouchableOpacity
//               key={animal.id}
//               style={[styles.animalCard, { borderLeftColor: statusColor }]}
//               onPress={() => setSelectedAnimalId(isExpanded ? null : animal.id)}
//             >
//               <View style={styles.animalHeader}>
//                 <View>
//                   <Text style={styles.animalTag}>{translations.earTag}: {animal.earTagCode}</Text>
//                   <Text style={styles.animalInfo}>
//                     {animal.breed} • {animal.ageGroup}
//                   </Text>
//                 </View>
//                 <View style={[styles.statusIndicator, { backgroundColor: statusColor }]} />
//               </View>

//               {isExpanded && (
//                 <View style={styles.vitalsList}>
//                   <View style={styles.vitalItem}>
//                     <Text style={styles.vitalLabel}>{translations.bodyTemperature}</Text>
//                     <Text
//                       style={[
//                         styles.vitalValue,
//                         { color: reading.bodyTemperature > 42 || reading.bodyTemperature < 38 ? '#ef4444' : '#10b981' },
//                       ]}
//                     >
//                       {reading.bodyTemperature}°C
//                     </Text>
//                   </View>

//                   <View style={styles.vitalItem}>
//                     <Text style={styles.vitalLabel}>{translations.heartRate}</Text>
//                     <Text style={styles.vitalValue}>{reading.heartRate} BPM</Text>
//                   </View>

//                   <View style={styles.vitalItem}>
//                     <Text style={styles.vitalLabel}>{translations.activitySteps}</Text>
//                     <Text style={styles.vitalValue}>{reading.activitySteps}</Text>
//                   </View>

//                   <View style={styles.vitalItem}>
//                     <Text style={styles.vitalLabel}>{translations.restingDuration}</Text>
//                     <Text style={styles.vitalValue}>{reading.restingDuration} min</Text>
//                   </View>

//                   <View style={styles.vitalItem}>
//                     <Text style={styles.vitalLabel}>{translations.activityIndex}</Text>
//                     <View style={[styles.activityBadge, { backgroundColor: getActivityIndexColor(reading.activityIndex) }]}>
//                       <Text style={styles.activityText}>{reading.activityIndex}</Text>
//                     </View>
//                   </View>
//                 </View>
//               )}
//             </TouchableOpacity>
//           );
//         })}
//       </Card>

//       <Card style={styles.visitorsCard}>
//         <Text style={styles.sectionTitle}>{translations.visitorLogs}</Text>
//         <Text style={styles.sectionSubtitle}>{translations.recentFarmActivity}</Text>

//         {mockVisitorLogs.slice(0, 3).map((log) => (
//           <View key={log.id} style={styles.visitorItem}>
//             <View style={styles.visitorIcon}>
//               <Activity size={20} color="#2563eb" />
//             </View>
//             <View style={styles.visitorContent}>
//               <Text style={styles.visitorName}>
//                 {getVisitorName(log.visitorName || 'Unknown')} {log.vehicleNumber && `(${log.vehicleNumber})`}
//               </Text>
//               <Text style={styles.visitorPurpose}>{getVisitorPurpose(log.purpose || '')}</Text>
//               <Text style={styles.visitorTime}>
//                 {new Date(log.entryTime).toLocaleString('en-US', {
//                   month: 'short',
//                   day: 'numeric',
//                   hour: '2-digit',
//                   minute: '2-digit',
//                 })}
//               </Text>
//             </View>
//             {log.qrCodeScanned && (
//               <View style={styles.qrBadge}>
//                 <Text style={styles.qrText}>QR</Text>
//               </View>
//             )}
//           </View>
//         ))}
//       </Card>

//       <Card style={styles.tasksCard}>
//         <View style={styles.tasksHeader}>
//           <Text style={styles.sectionTitle}>{translations.dailyTasks}</Text>
//           <Text style={styles.tasksProgress}>
//             {completedTasks}/{tasks.length}
//           </Text>
//         </View>

//         {tasks.map((task) => (
//           <TouchableOpacity 
//             key={task.id} 
//             style={styles.taskItem}
//             onPress={() => toggleTaskCompletion(task.id)}
//           >
//             {task.isCompleted ? (
//               <CheckCircle2 size={24} color="#10b981" />
//             ) : (
//               <Circle size={24} color="#d1d5db" />
//             )}
//             <View style={styles.taskContent}>
//               <Text style={[styles.taskTitle, task.isCompleted && styles.taskTitleCompleted]}>
//                 {getTaskTitle(task.taskTitle)}
//               </Text>
//               {task.taskDescription && (
//                 <Text style={styles.taskDescription}>{getTaskDescription(task.taskDescription)}</Text>
//               )}
//             </View>
//           </TouchableOpacity>
//         ))}
//       </Card>

//       <Card style={styles.suggestionsCard}>
//         <Text style={styles.sectionTitle}>{translations.smartSuggestions}</Text>
//         <View style={styles.suggestionItem}>
//           <Text style={styles.suggestionText}>
//             {translations.suggestion1}
//           </Text>
//         </View>
//         <View style={styles.suggestionItem}>
//           <Text style={styles.suggestionText}>
//             {translations.suggestion2}
//           </Text>
//         </View>
//       </Card>

//       {/* Weather Charts Modal */}
//       <Modal
//         visible={showWeatherCharts}
//         animationType="slide"
//         presentationStyle="pageSheet"
//         onRequestClose={() => setShowWeatherCharts(false)}
//       >
//         <View style={styles.modalContainer}>
//           <View style={styles.modalHeader}>
//             <Text style={styles.modalTitle}>{translations.weatherDetails}</Text>
//             <TouchableOpacity 
//               style={styles.modalCloseButton}
//               onPress={() => setShowWeatherCharts(false)}
//             >
//               <X size={24} color="#666" />
//             </TouchableOpacity>
//           </View>

//           <ScrollView style={styles.modalContent}>
//             {/* Temperature Line Chart */}
//             <View style={styles.chartSection}>
//               <View style={styles.chartHeader}>
//                 <ThermometerSun size={24} color="#f59e0b" />
//                 <Text style={styles.chartTitle}>{translations.temperature}</Text>
//               </View>
//               <View style={styles.tempWeatherContainer}>
//                 {/* Current Temperature Display */}
//                 <View style={styles.currentTempDisplay}>
//                   <Text style={styles.currentTemp}>25°</Text>
//                   <Text style={styles.tempUnit}>C | °F</Text>
//                   <View style={styles.weatherDetails}>
//                     <Text style={styles.weatherDetailText}>{translations.precipitation}: 0%</Text>
//                     <Text style={styles.weatherDetailText}>{translations.humidity}: 90%</Text>
//                     <Text style={styles.weatherDetailText}>{translations.wind}: 5 km/h</Text>
//                   </View>
//                 </View>

//                 {/* Tab Selection */}
//                 <View style={styles.tempTabs}>
//                   <View style={[styles.tempTab, styles.activeTab]}>
//                     <Text style={[styles.tempTabText, styles.activeTabText]}>{translations.temperature}</Text>
//                   </View>
//                 </View>

//                 {/* Smooth Line Chart */}
//                 <View style={styles.smoothLineChart}>
//                   {/* Temperature values above the line */}
//                   <View style={styles.tempValuesRow}>
//                     {[25, 26, 28, 29, 28, 27, 26, 25].map((temp, index) => (
//                       <Text key={index} style={styles.tempValueLabel}>{temp}</Text>
//                     ))}
//                   </View>
                  
//                   {/* Smooth curve simulation with filled area */}
//                   <View style={styles.tempCurveContainer}>
//                     <View style={styles.tempCurve} />
//                     <View style={styles.tempFilledArea} />
//                   </View>
                  
//                   {/* Time labels */}
//                   <View style={styles.timeLabelsRow}>
//                     {['6 am', '9 am', '12 pm', '3 pm', '6 pm', '9 pm', '12 am', '3 am'].map((time, index) => (
//                       <Text key={index} style={styles.timeLabel}>{time}</Text>
//                     ))}
//                   </View>
//                 </View>

//                 {/* Weekly Forecast */}
//                 <ScrollView 
//                   horizontal 
//                   showsHorizontalScrollIndicator={false}
//                   style={styles.weeklyForecastScroll}
//                   contentContainerStyle={styles.weeklyForecast}
//                 >
//                   {[
//                     { day: 'Sun', icon: '🌧️', high: 29, low: 24 },
//                     { day: 'Mon', icon: '🌧️', high: 29, low: 24 },
//                     { day: 'Tue', icon: '🌧️', high: 29, low: 24 },
//                     { day: 'Wed', icon: '☀️', high: 29, low: 24 },
//                     { day: 'Thu', icon: '☀️', high: 30, low: 25 },
//                     { day: 'Fri', icon: '☀️', high: 31, low: 24 },
//                     { day: 'Sat', icon: '⛅', high: 31, low: 24 },
//                     { day: 'Sun', icon: '☀️', high: 31, low: 24 }
//                   ].map((forecast, index) => (
//                     <View key={index} style={styles.forecastDay}>
//                       <Text style={styles.forecastDayName}>{forecast.day}</Text>
//                       <Text style={styles.forecastIcon}>{forecast.icon}</Text>
//                       <Text style={styles.forecastTemp}>{forecast.high}° <Text style={styles.forecastLowTemp}>{forecast.low}°</Text></Text>
//                     </View>
//                   ))}
//                 </ScrollView>
//               </View>
//             </View>

//             {/* Humidity Area Chart */}
//             <View style={styles.chartSection}>
//               <View style={styles.chartHeader}>
//                 <Droplets size={24} color="#3b82f6" />
//                 <Text style={styles.chartTitle}>{translations.humidityLevels}</Text>
//               </View>
//               <View style={styles.areaChartContainer}>
//                 <View style={styles.areaChart}>
//                   {/* Hardcoded humidity data with natural variations */}
//                   {[65, 72, 68, 80, 75, 60, 55, 70, 85, 90, 78, 65, 72, 80].map((humidity, index) => (
//                     <View key={index} style={styles.areaChartBar}>
//                       <View 
//                         style={[
//                           styles.humidityArea,
//                           { 
//                             height: humidity * 1.2, // Scale humidity to fit chart
//                             backgroundColor: `rgba(59, 130, 246, ${humidity / 100})`
//                           }
//                         ]} 
//                       />
//                       <Text style={styles.areaChartValue}>{humidity}%</Text>
//                     </View>
//                   ))}
//                 </View>
//                 <View style={styles.chartLabelsRow}>
//                   {['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14'].map((day, index) => (
//                     <Text key={index} style={styles.chartAxisLabel}>{index % 2 === 0 ? day : ''}</Text>
//                   ))}
//                 </View>
//               </View>
//             </View>

//             {/* Rainfall Column Chart */}
//             <View style={styles.chartSection}>
//               <View style={styles.chartHeader}>
//                 <CloudRain size={24} color="#06b6d4" />
//                 <Text style={styles.chartTitle}>{translations.rainfallDistribution}</Text>
//               </View>
//               <View style={styles.columnChartContainer}>
//                 <View style={styles.columnChart}>
//                   {/* Hardcoded rainfall data with realistic patterns */}
//                   {[0, 5, 12, 25, 18, 2, 0, 8, 35, 42, 28, 10, 3, 15].map((rainfall, index) => (
//                     <View key={index} style={styles.columnChartBar}>
//                       <View 
//                         style={[
//                           styles.rainfallBar,
//                           { 
//                             height: Math.max(rainfall * 2.5, 8),
//                             backgroundColor: rainfall > 30 ? '#0891b2' : rainfall > 15 ? '#06b6d4' : rainfall > 5 ? '#67e8f9' : '#e0f7fa'
//                           }
//                         ]} 
//                       />
//                       <Text style={styles.columnChartValue}>{rainfall}</Text>
//                       <Text style={styles.columnChartLabel}>
//                         {index + 1}
//                       </Text>
//                     </View>
//                   ))}
//                 </View>
//                 <Text style={styles.chartSubtitle}>{translations.dailyRainfall}</Text>
//               </View>
//             </View>
//           </ScrollView>
//         </View>
//       </Modal>
//     </ScrollView>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: '#f3f4f6',
//   },
//   nonFarmerContent: {
//     padding: 20,
//     paddingTop: 20,
//   },
//   welcomeCard: {
//     backgroundColor: '#ffffff',
//     borderRadius: 16,
//     padding: 24,
//     marginBottom: 20,
//     alignItems: 'center',
//     shadowColor: '#000',
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.1,
//     shadowRadius: 8,
//     elevation: 3,
//   },
//   welcomeTitle: {
//     fontSize: 24,
//     fontWeight: '700',
//     color: '#111827',
//     marginBottom: 8,
//   },
//   welcomeSubtitle: {
//     fontSize: 16,
//     color: '#6b7280',
//     textAlign: 'center',
//   },
//   infoCard: {
//     backgroundColor: '#ffffff',
//     borderRadius: 16,
//     padding: 20,
//     marginBottom: 16,
//     shadowColor: '#000',
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.1,
//     shadowRadius: 8,
//     elevation: 3,
//   },
//   infoTitle: {
//     fontSize: 18,
//     fontWeight: '700',
//     color: '#111827',
//     marginBottom: 12,
//   },
//   infoText: {
//     fontSize: 14,
//     color: '#374151',
//     marginBottom: 8,
//     lineHeight: 20,
//   },
//   infoRow: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     paddingVertical: 8,
//     borderBottomWidth: 1,
//     borderBottomColor: '#e5e7eb',
//   },
//   infoLabel: {
//     fontSize: 14,
//     fontWeight: '600',
//     color: '#6b7280',
//   },
//   infoValue: {
//     fontSize: 14,
//     fontWeight: '500',
//     color: '#111827',
//   },
//   contentContainer: {
//     padding: 16,
//     paddingBottom: 40,
//   },
//   summaryCard: {
//     marginBottom: 16,
//   },
//   welcomeText: {
//     fontSize: 24,
//     fontWeight: '700',
//     color: '#111827',
//     marginBottom: 4,
//   },
//   farmLocation: {
//     fontSize: 14,
//     color: '#6b7280',
//     marginBottom: 16,
//   },
//   summaryGrid: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//   },
//   summaryItem: {
//     alignItems: 'center',
//   },
//   summaryValue: {
//     fontSize: 32,
//     fontWeight: '700',
//     color: '#2563eb',
//   },
//   summaryLabel: {
//     fontSize: 12,
//     color: '#6b7280',
//     marginTop: 4,
//   },
//   weatherCard: {
//     marginBottom: 16,
//   },
//   weatherGrid: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     marginTop: 12,
//   },
//   weatherItem: {
//     alignItems: 'center',
//     flex: 1,
//   },
//   weatherValue: {
//     fontSize: 20,
//     fontWeight: '700',
//     color: '#111827',
//     marginTop: 8,
//   },
//   weatherLabel: {
//     fontSize: 12,
//     color: '#6b7280',
//     marginTop: 4,
//   },
//   sectionTitle: {
//     fontSize: 18,
//     fontWeight: '700',
//     color: '#111827',
//   },
//   sectionSubtitle: {
//     fontSize: 14,
//     color: '#6b7280',
//     marginTop: 4,
//     marginBottom: 12,
//   },
//   alertsCard: {
//     marginBottom: 16,
//     backgroundColor: '#fef2f2',
//   },
//   alertsHeader: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 8,
//     marginBottom: 12,
//   },
//   alertItem: {
//     padding: 12,
//     borderRadius: 8,
//     borderLeftWidth: 4,
//     marginBottom: 8,
//   },
//   alertCritical: {
//     backgroundColor: '#fee2e2',
//     borderLeftColor: '#ef4444',
//   },
//   alertHigh: {
//     backgroundColor: '#fed7aa',
//     borderLeftColor: '#f59e0b',
//   },
//   alertMedium: {
//     backgroundColor: '#fef3c7',
//     borderLeftColor: '#eab308',
//   },
//   alertLow: {
//     backgroundColor: '#dbeafe',
//     borderLeftColor: '#3b82f6',
//   },
//   alertContent: {},
//   alertTitle: {
//     fontSize: 14,
//     fontWeight: '700',
//     color: '#111827',
//     marginBottom: 4,
//   },
//   alertMessage: {
//     fontSize: 13,
//     color: '#374151',
//     marginBottom: 4,
//   },
//   alertTime: {
//     fontSize: 11,
//     color: '#6b7280',
//   },
//   animalsCard: {
//     marginBottom: 16,
//   },
//   animalCard: {
//     backgroundColor: '#f9fafb',
//     padding: 12,
//     borderRadius: 8,
//     marginBottom: 8,
//     borderLeftWidth: 4,
//   },
//   animalHeader: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//   },
//   animalTag: {
//     fontSize: 16,
//     fontWeight: '700',
//     color: '#111827',
//   },
//   animalInfo: {
//     fontSize: 13,
//     color: '#6b7280',
//     marginTop: 2,
//   },
//   statusIndicator: {
//     width: 16,
//     height: 16,
//     borderRadius: 8,
//   },
//   vitalsList: {
//     marginTop: 12,
//     paddingTop: 12,
//     borderTopWidth: 1,
//     borderTopColor: '#e5e7eb',
//   },
//   vitalItem: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     marginBottom: 8,
//   },
//   vitalLabel: {
//     fontSize: 14,
//     color: '#6b7280',
//   },
//   vitalValue: {
//     fontSize: 14,
//     fontWeight: '700',
//     color: '#111827',
//   },
//   activityBadge: {
//     paddingHorizontal: 12,
//     paddingVertical: 4,
//     borderRadius: 12,
//   },
//   activityText: {
//     fontSize: 12,
//     fontWeight: '700',
//     color: '#ffffff',
//   },
//   visitorsCard: {
//     marginBottom: 16,
//   },
//   visitorItem: {
//     flexDirection: 'row',
//     alignItems: 'flex-start',
//     padding: 12,
//     backgroundColor: '#f9fafb',
//     borderRadius: 8,
//     marginBottom: 8,
//   },
//   visitorIcon: {
//     width: 40,
//     height: 40,
//     borderRadius: 20,
//     backgroundColor: '#dbeafe',
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginRight: 12,
//   },
//   visitorContent: {
//     flex: 1,
//   },
//   visitorName: {
//     fontSize: 14,
//     fontWeight: '600',
//     color: '#111827',
//   },
//   visitorPurpose: {
//     fontSize: 13,
//     color: '#6b7280',
//     marginTop: 2,
//   },
//   visitorTime: {
//     fontSize: 12,
//     color: '#9ca3af',
//     marginTop: 4,
//   },
//   qrBadge: {
//     backgroundColor: '#10b981',
//     paddingHorizontal: 8,
//     paddingVertical: 4,
//     borderRadius: 4,
//   },
//   qrText: {
//     fontSize: 10,
//     fontWeight: '700',
//     color: '#ffffff',
//   },
//   tasksCard: {
//     marginBottom: 16,
//   },
//   tasksHeader: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     marginBottom: 12,
//   },
//   tasksProgress: {
//     fontSize: 16,
//     fontWeight: '700',
//     color: '#10b981',
//   },
//   taskItem: {
//     flexDirection: 'row',
//     alignItems: 'flex-start',
//     padding: 12,
//     backgroundColor: '#f9fafb',
//     borderRadius: 8,
//     marginBottom: 8,
//   },
//   taskContent: {
//     flex: 1,
//     marginLeft: 12,
//   },
//   taskTitle: {
//     fontSize: 14,
//     fontWeight: '600',
//     color: '#111827',
//   },
//   taskTitleCompleted: {
//     textDecorationLine: 'line-through',
//     color: '#9ca3af',
//   },
//   taskDescription: {
//     fontSize: 13,
//     color: '#6b7280',
//     marginTop: 2,
//   },
//   suggestionsCard: {
//     marginBottom: 16,
//     backgroundColor: '#eff6ff',
//   },
//   suggestionItem: {
//     padding: 12,
//     backgroundColor: '#dbeafe',
//     borderRadius: 8,
//     marginBottom: 8,
//   },
//   suggestionText: {
//     fontSize: 13,
//     color: '#1e40af',
//     lineHeight: 18,
//   },
//   // Weather Modal Styles
//   modalContainer: {
//     flex: 1,
//     backgroundColor: '#ffffff',
//   },
//   modalHeader: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     paddingHorizontal: 20,
//     paddingVertical: 16,
//     borderBottomWidth: 1,
//     borderBottomColor: '#e5e7eb',
//   },
//   modalTitle: {
//     fontSize: 20,
//     fontWeight: 'bold',
//     color: '#111827',
//   },
//   modalCloseButton: {
//     padding: 8,
//     borderRadius: 20,
//     backgroundColor: '#f3f4f6',
//   },
//   modalContent: {
//     flex: 1,
//     padding: 20,
//   },
//   chartSection: {
//     marginBottom: 32,
//   },
//   chartHeader: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     marginBottom: 16,
//   },
//   chartTitle: {
//     fontSize: 18,
//     fontWeight: '600',
//     color: '#111827',
//     marginLeft: 8,
//   },
//   chartContainer: {
//     flexDirection: 'row',
//     justifyContent: 'space-around',
//     alignItems: 'flex-end',
//     height: 150,
//     backgroundColor: '#f9fafb',
//     borderRadius: 12,
//     padding: 16,
//   },
//   chartBar: {
//     alignItems: 'center',
//     flex: 1,
//   },
//   tempBar: {
//     width: 24,
//     backgroundColor: '#f59e0b',
//     borderRadius: 4,
//     marginBottom: 8,
//   },
//   humidityBar: {
//     width: 24,
//     backgroundColor: '#3b82f6',
//     borderRadius: 4,
//     marginBottom: 8,
//   },
//   chartLabel: {
//     fontSize: 12,
//     fontWeight: '600',
//     color: '#374151',
//     marginBottom: 4,
//   },
//   chartDate: {
//     fontSize: 10,
//     color: '#6b7280',
//   },
//   chartLabelsRow: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     marginTop: 12,
//   },
//   chartAxisLabel: {
//     fontSize: 10,
//     color: '#6b7280',
//     textAlign: 'center',
//   },
//   // Area Chart Styles
//   areaChartContainer: {
//     height: 200,
//     backgroundColor: '#f0f9ff',
//     borderRadius: 12,
//     padding: 16,
//     marginVertical: 8,
//   },
//   areaChart: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'flex-end',
//     height: 140,
//   },
//   areaChartBar: {
//     alignItems: 'center',
//     flex: 1,
//     marginHorizontal: 1,
//   },
//   humidityArea: {
//     width: '100%',
//     borderTopLeftRadius: 4,
//     borderTopRightRadius: 4,
//     minHeight: 5,
//   },
//   areaChartValue: {
//     fontSize: 8,
//     color: '#1e40af',
//     fontWeight: '600',
//     marginTop: 4,
//   },
//   // Column Chart Styles
//   columnChartContainer: {
//     backgroundColor: '#f0fdfa',
//     borderRadius: 12,
//     padding: 16,
//     marginVertical: 8,
//   },
//   columnChart: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'flex-end',
//     height: 140,
//     marginBottom: 8,
//     paddingHorizontal: 4,
//   },
//   columnChartBar: {
//     alignItems: 'center',
//     justifyContent: 'flex-end',
//     width: 18,
//     marginHorizontal: 2,
//   },
//   rainfallBar: {
//     width: 16,
//     borderRadius: 3,
//     marginBottom: 6,
//     minHeight: 8,
//   },
//   columnChartValue: {
//     fontSize: 9,
//     color: '#0891b2',
//     fontWeight: '600',
//     marginBottom: 4,
//     textAlign: 'center',
//   },
//   columnChartLabel: {
//     fontSize: 8,
//     color: '#6b7280',
//     textAlign: 'center',
//   },
//   chartSubtitle: {
//     fontSize: 12,
//     color: '#6b7280',
//     textAlign: 'center',
//     fontStyle: 'italic',
//   },
//   // Weather-style Temperature Chart
//   tempWeatherContainer: {
//     backgroundColor: '#f8fafc',
//     borderRadius: 12,
//     padding: 16,
//     marginVertical: 8,
//   },
//   currentTempDisplay: {
//     flexDirection: 'row',
//     alignItems: 'flex-start',
//     marginBottom: 16,
//   },
//   currentTemp: {
//     fontSize: 48,
//     fontWeight: '300',
//     color: '#111827',
//     marginRight: 8,
//   },
//   tempUnit: {
//     fontSize: 14,
//     color: '#6b7280',
//     marginTop: 8,
//   },
//   weatherDetails: {
//     marginLeft: 16,
//     flex: 1,
//   },
//   weatherDetailText: {
//     fontSize: 12,
//     color: '#6b7280',
//     marginBottom: 2,
//   },
//   tempTabs: {
//     flexDirection: 'row',
//     backgroundColor: '#e5e7eb',
//     borderRadius: 8,
//     padding: 4,
//     marginBottom: 16,
//     alignSelf: 'flex-start',
//   },
//   tempTab: {
//     paddingVertical: 6,
//     paddingHorizontal: 16,
//     borderRadius: 6,
//     alignItems: 'center',
//   },
//   activeTab: {
//     backgroundColor: '#f59e0b',
//   },
//   tempTabText: {
//     fontSize: 12,
//     color: '#6b7280',
//     fontWeight: '500',
//   },
//   activeTabText: {
//     color: '#fff',
//   },
//   smoothLineChart: {
//     height: 120,
//     marginBottom: 16,
//     position: 'relative',
//   },
//   tempValuesRow: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     marginBottom: 8,
//   },
//   tempValueLabel: {
//     fontSize: 12,
//     color: '#374151',
//     fontWeight: '500',
//   },
//   tempCurveContainer: {
//     height: 60,
//     position: 'relative',
//     marginVertical: 8,
//   },
//   tempCurve: {
//     position: 'absolute',
//     top: 20,
//     left: 0,
//     right: 0,
//     height: 3,
//     backgroundColor: '#f59e0b',
//     borderRadius: 2,
//     transform: [{ scaleY: 2 }],
//   },
//   tempFilledArea: {
//     position: 'absolute',
//     top: 23,
//     left: 0,
//     right: 0,
//     bottom: 0,
//     backgroundColor: 'rgba(245, 158, 11, 0.1)',
//     borderRadius: 2,
//   },
//   timeLabelsRow: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     marginTop: 8,
//   },
//   timeLabel: {
//     fontSize: 10,
//     color: '#6b7280',
//   },
//   weeklyForecastScroll: {
//     paddingTop: 16,
//     borderTopWidth: 1,
//     borderTopColor: '#e5e7eb',
//   },
//   weeklyForecast: {
//     flexDirection: 'row',
//     paddingHorizontal: 8,
//   },
//   forecastDay: {
//     alignItems: 'center',
//     marginHorizontal: 12,
//     minWidth: 50,
//   },
//   forecastDayName: {
//     fontSize: 12,
//     color: '#6b7280',
//     marginBottom: 4,
//   },
//   forecastIcon: {
//     fontSize: 16,
//     marginBottom: 4,
//   },
//   forecastTemp: {
//     fontSize: 12,
//     color: '#111827',
//     fontWeight: '500',
//   },
//   forecastLowTemp: {
//     fontSize: 12,
//     color: '#6b7280',
//     fontWeight: '400',
//   },
// });
