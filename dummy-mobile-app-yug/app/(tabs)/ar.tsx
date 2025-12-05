// import React, { useState, useEffect } from 'react';
// import {
//   View,
//   Text,
//   StyleSheet,
//   TouchableOpacity,
//   ScrollView,
//   Dimensions,
//   StatusBar,
//   Platform,
//   Pressable,
//   Image, // Required for blur effects
// } from 'react-native';
// import { LinearGradient } from 'expo-linear-gradient';
// import { Camera, AlertCircle, Shield, ChevronRight, Activity, Zap } from 'lucide-react-native';
// import { BlurView } from 'expo-blur';
// import Animated, { 
//   FadeInDown, 
//   FadeInUp, 
//   useAnimatedStyle, 
//   useSharedValue, 
//   withSpring, 
//   withRepeat, 
//   withSequence,
//   withTiming,
//   Easing
// } from 'react-native-reanimated';
// import * as Haptics from 'expo-haptics';

// const { width: SCREEN_WIDTH } = Dimensions.get('window');
// const CARD_MARGIN = 20;

// // Reusable Glass Card Component
// const GlassCard = ({ children, style, intensity = 20, tint = 'dark' }: any) => (
//   <View style={[styles.glassContainer, style]}>
//     <BlurView intensity={intensity} tint={tint} style={StyleSheet.absoluteFill} />
//     <View style={styles.glassBorder} />
//     {children}
//   </View>
// );

// // Bouncy Button Component
// const BouncyButton = ({ onPress, children, style }: any) => {
//   const scale = useSharedValue(1);

//   const animatedStyle = useAnimatedStyle(() => ({
//     transform: [{ scale: scale.value }],
//   }));

//   const handlePressIn = () => {
//     scale.value = withSpring(0.96);
//   };

//   const handlePressOut = () => {
//     scale.value = withSpring(1);
//   };

//   return (
//     <Animated.View style={[style, animatedStyle]}>
//       <Pressable
//         onPress={() => {
//           Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
//           onPress();
//         }}
//         onPressIn={handlePressIn}
//         onPressOut={handlePressOut}
//       >
//         {children}
//       </Pressable>
//     </Animated.View>
//   );
// };

// export default function ARScreen() {
//   const [diseaseStatus, setDiseaseStatus] = useState('Safe');
//   const [issuesFound, setIssuesFound] = useState(2);
//   const [bioSecurityBreached, setBioSecurityBreached] = useState(true);

//   // Pulse Animation
//   const pulseOpacity = useSharedValue(0.4);
  
//   useEffect(() => {
//     pulseOpacity.value = withRepeat(
//       withSequence(
//         withTiming(1, { duration: 1000, easing: Easing.inOut(Easing.ease) }),
//         withTiming(0.4, { duration: 1000, easing: Easing.inOut(Easing.ease) })
//       ),
//       -1,
//       true
//     );
//   }, []);

//   const animatedPulseStyle = useAnimatedStyle(() => ({
//     opacity: pulseOpacity.value,
//   }));

//   const [roadmapSteps] = useState([
//     { day: 'MON', date: '9', task: 'Health Check', desc: 'Morning inspection', priority: 'high', time: '06:00 AM' },
//     { day: 'TUE', date: '10', task: 'Vaccination', desc: 'Seasonal vaccine schedule', priority: 'high', time: '08:00 AM' },
//     { day: 'WED', date: '11', task: 'Biosecurity', desc: 'Facility audit', priority: 'medium', time: '10:00 AM' },
//     { day: 'THU', date: '12', task: 'Feed Quality', desc: 'Quality test', priority: 'low', time: '07:00 AM' },
//     { day: 'FRI', date: '13', task: 'Report', desc: 'Compile data', priority: 'low', time: '04:00 PM' },
//   ]);

//   return (
//     <View style={styles.container}>
//       <StatusBar barStyle="light-content" />
      
//       {/* Deep Background Gradient */}
//       <LinearGradient
//         colors={['#020617', '#0f172a', '#1e1b4b']}
//         start={{ x: 0, y: 0 }}
//         end={{ x: 1, y: 1 }}
//         style={styles.gradientBackground}
//       />

//       {/* Ambient Glows (Using Image for proper BlurRadius support) */}
//       <Image 
//         source={{ uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f6/White-circle.svg/2048px-White-circle.svg.png' }}
//         style={styles.glowOrbTop}
//         blurRadius={100}
//       />
//       <Image 
//         source={{ uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f6/White-circle.svg/2048px-White-circle.svg.png' }}
//         style={styles.glowOrbBottom}
//         blurRadius={80}
//       />

//       <ScrollView 
//         style={styles.scrollView}
//         showsVerticalScrollIndicator={false}
//         contentContainerStyle={styles.scrollContent}
//       >
//         {/* Header */}
//         <Animated.View 
//           entering={FadeInDown.delay(100).springify()}
//           style={styles.header}
//         >
//           <View>
//             <Text style={styles.headerGreeting}>FARM MONITOR</Text>
//             <Text style={styles.headerTitle}>Overview</Text>
//           </View>
//           <GlassCard style={styles.headerBadge} intensity={40}>
//             <Animated.View style={[styles.liveDot, diseaseStatus === 'Safe' ? styles.liveDotGreen : styles.liveDotRed, animatedPulseStyle]} />
//             <Text style={styles.headerBadgeText}>SYSTEM LIVE</Text>
//           </GlassCard>
//         </Animated.View>

//         {/* Hero Card */}
//         <Animated.View entering={FadeInDown.delay(200).springify()}>
//           <BouncyButton onPress={() => {}}>
//             <LinearGradient
//               colors={diseaseStatus === 'Safe' ? ['#059669', '#047857'] : ['#dc2626', '#b91c1c']}
//               start={{ x: 0, y: 0 }}
//               end={{ x: 1, y: 1 }}
//               style={styles.heroCard}
//             >
//               <View style={styles.noiseTexture} />
              
//               <View style={styles.heroHeader}>
//                 <View style={styles.heroIconContainer}>
//                   {diseaseStatus === 'Safe' ? <Shield color="#fff" size={24} /> : <AlertCircle color="#fff" size={24} />}
//                 </View>
//                 <View style={styles.pulseContainer}>
//                   <Text style={styles.heroDate}>Dec 5, 2024</Text>
//                 </View>
//               </View>

//               <View style={styles.heroContent}>
//                 <Text style={styles.heroLabel}>CURRENT STATUS</Text>
//                 <Text style={styles.heroStatus}>{diseaseStatus === 'Safe' ? 'Optimal Health' : 'Critical Risk'}</Text>
//                 <Text style={styles.heroSubtext}>AI Analysis confirms flock stability.</Text>
//               </View>

//               <View style={styles.heroFooter}>
//                 <View style={styles.statPill}>
//                   <Activity size={14} color="rgba(255,255,255,0.8)" />
//                   <Text style={styles.statText}>98% Accuracy</Text>
//                 </View>
//                 <View style={styles.statPill}>
//                   <Zap size={14} color="rgba(255,255,255,0.8)" />
//                   <Text style={styles.statText}>Real-time</Text>
//                 </View>
//               </View>
//             </LinearGradient>
//           </BouncyButton>
//         </Animated.View>

//         {/* Stats Grid */}
//         <View style={styles.gridContainer}>
//           <Animated.View entering={FadeInDown.delay(300).springify()} style={{flex: 1}}>
//             <GlassCard style={styles.statCard}>
//               <View style={[styles.iconCircle, { backgroundColor: 'rgba(245, 158, 11, 0.15)' }]}>
//                 <AlertCircle size={22} color="#fbbf24" />
//               </View>
//               <Text style={styles.statValue}>{issuesFound}</Text>
//               <Text style={styles.statLabel}>Active Alerts</Text>
//             </GlassCard>
//           </Animated.View>

//           <View style={{width: 12}} />

//           <Animated.View entering={FadeInDown.delay(400).springify()} style={{flex: 1}}>
//             <GlassCard style={styles.statCard}>
//               <View style={[styles.iconCircle, { backgroundColor: bioSecurityBreached ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)' }]}>
//                 <Shield size={22} color={bioSecurityBreached ? '#ef4444' : '#10b981'} />
//               </View>
//               <Text style={[styles.statValue, { color: bioSecurityBreached ? '#ef4444' : '#fff' }]}>
//                 {bioSecurityBreached ? 'Breach' : 'Secure'}
//               </Text>
//               <Text style={styles.statLabel}>Bio-Security</Text>
//             </GlassCard>
//           </Animated.View>
//         </View>

//         {/* Main Action Button */}
//         <Animated.View entering={FadeInUp.delay(500).springify()} style={styles.actionContainer}>
//           <BouncyButton onPress={() => console.log("Scan")} style={styles.scanButton}>
//             <LinearGradient
//               colors={['#3b82f6', '#2563eb']}
//               start={{ x: 0, y: 0 }}
//               end={{ x: 1, y: 0 }}
//               style={styles.scanGradient}
//             >
//               <View style={styles.scanContent}>
//                 <View style={styles.scanIconBox}>
//                   <Camera size={28} color="#fff" />
//                 </View>
//                 <View style={styles.scanTexts}>
//                   <Text style={styles.scanTitle}>Start AI Scan</Text>
//                   <Text style={styles.scanSubtitle}>Detect diseases instantly</Text>
//                 </View>
//                 <View style={styles.arrowCircle}>
//                   <ChevronRight size={20} color="#3b82f6" />
//                 </View>
//               </View>
//             </LinearGradient>
//           </BouncyButton>
//         </Animated.View>

//         {/* Roadmap */}
//         <View style={styles.sectionHeader}>
//           <Text style={styles.sectionTitle}>Upcoming Schedule</Text>
//           <TouchableOpacity>
//             <Text style={styles.seeAll}>View Calendar</Text>
//           </TouchableOpacity>
//         </View>

//         <View style={styles.roadmapList}>
//           {roadmapSteps.map((step, index) => (
//             <Animated.View 
//               key={index} 
//               entering={FadeInDown.delay(600 + (index * 100)).springify()}
//             >
//               <GlassCard style={styles.roadmapItem} intensity={10}>
//                 <View style={styles.dateBox}>
//                   <Text style={styles.dateDay}>{step.day}</Text>
//                   <Text style={styles.dateNum}>{step.date}</Text>
//                 </View>
                
//                 <View style={styles.taskContent}>
//                   <View style={styles.taskTop}>
//                     <Text style={styles.taskName}>{step.task}</Text>
//                     <View style={[styles.priorityTag, 
//                       { backgroundColor: step.priority === 'high' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(59, 130, 246, 0.2)' }
//                     ]}>
//                       <Text style={[styles.priorityText,
//                         { color: step.priority === 'high' ? '#fca5a5' : '#93c5fd' }
//                       ]}>{step.time}</Text>
//                     </View>
//                   </View>
//                   <Text style={styles.taskDesc}>{step.desc}</Text>
//                 </View>
                
//                 <View style={[styles.statusLine, { 
//                   backgroundColor: step.priority === 'high' ? '#ef4444' : step.priority === 'medium' ? '#f59e0b' : '#10b981' 
//                 }]} />
//               </GlassCard>
//             </Animated.View>
//           ))}
//         </View>

//       </ScrollView>
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: '#020617',
//   },
//   gradientBackground: {
//     ...StyleSheet.absoluteFillObject,
//   },
//   glowOrbTop: {
//     position: 'absolute',
//     top: -100,
//     left: -50,
//     width: 300,
//     height: 300,
//     zIndex: 0,
//     tintColor: 'rgba(59, 130, 246, 0.4)', // Applied via Image prop
//   },
//   glowOrbBottom: {
//     position: 'absolute',
//     bottom: -50,
//     right: -50,
//     width: 350,
//     height: 350,
//     zIndex: 0,
//     tintColor: 'rgba(16, 185, 129, 0.3)', // Applied via Image prop
//   },
//   scrollView: {
//     flex: 1,
//   },
//   scrollContent: {
//     paddingBottom: 40,
//     paddingTop: Platform.OS === 'ios' ? 60 : 40,
//   },
  
//   // Header
//   header: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     paddingHorizontal: CARD_MARGIN,
//     marginBottom: 24,
//   },
//   headerGreeting: {
//     fontSize: 12,
//     color: '#94a3b8',
//     fontWeight: '700',
//     letterSpacing: 1.5,
//     textTransform: 'uppercase',
//     marginBottom: 4,
//   },
//   headerTitle: {
//     fontSize: 32,
//     color: '#f8fafc',
//     fontWeight: '800',
//     letterSpacing: -0.5,
//   },
//   headerBadge: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     paddingHorizontal: 12,
//     paddingVertical: 8,
//     borderRadius: 30,
//     backgroundColor: 'rgba(255,255,255,0.05)',
//   },
//   liveDot: {
//     width: 6,
//     height: 6,
//     borderRadius: 3,
//     marginRight: 8,
//   },
//   liveDotGreen: { backgroundColor: '#4ade80', shadowColor: '#4ade80', shadowOpacity: 1, shadowRadius: 6 },
//   liveDotRed: { backgroundColor: '#ef4444', shadowColor: '#ef4444', shadowOpacity: 1, shadowRadius: 6 },
//   headerBadgeText: {
//     color: '#fff',
//     fontSize: 10,
//     fontWeight: '700',
//     letterSpacing: 0.5,
//   },

//   // Glass Component
//   glassContainer: {
//     overflow: 'hidden',
//     position: 'relative',
//   },
//   glassBorder: {
//     ...StyleSheet.absoluteFillObject,
//     borderWidth: 1,
//     borderColor: 'rgba(255,255,255,0.1)',
//     borderRadius: 24,
//   },

//   // Hero Card
//   heroCard: {
//     marginHorizontal: CARD_MARGIN,
//     borderRadius: 24,
//     padding: 24,
//     marginBottom: 20,
//     borderWidth: 1,
//     borderColor: 'rgba(255,255,255,0.2)',
//     shadowColor: '#000',
//     shadowOffset: { width: 0, height: 10 },
//     shadowOpacity: 0.3,
//     shadowRadius: 20,
//     elevation: 10,
//     overflow: 'hidden',
//   },
//   noiseTexture: {
//     ...StyleSheet.absoluteFillObject,
//     backgroundColor: 'rgba(255,255,255,0.02)',
//     zIndex: 0,
//   },
//   heroHeader: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     marginBottom: 20,
//   },
//   heroIconContainer: {
//     width: 44,
//     height: 44,
//     borderRadius: 14,
//     backgroundColor: 'rgba(255,255,255,0.2)',
//     justifyContent: 'center',
//     alignItems: 'center',
//     borderWidth: 1,
//     borderColor: 'rgba(255,255,255,0.2)',
//   },
//   pulseContainer: {
//     backgroundColor: 'rgba(255,255,255,0.1)',
//     paddingHorizontal: 12,
//     paddingVertical: 6,
//     borderRadius: 20,
//     borderWidth: 1,
//     borderColor: 'rgba(255,255,255,0.1)',
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   heroDate: {
//     color: 'rgba(255,255,255,0.8)',
//     fontSize: 12,
//     fontWeight: '600',
//   },
//   heroContent: {
//     marginBottom: 24,
//   },
//   heroLabel: {
//     color: 'rgba(255,255,255,0.7)',
//     fontSize: 11,
//     fontWeight: '700',
//     letterSpacing: 1,
//     marginBottom: 6,
//   },
//   heroStatus: {
//     color: '#fff',
//     fontSize: 28,
//     fontWeight: '800',
//     letterSpacing: -0.5,
//     marginBottom: 4,
//   },
//   heroSubtext: {
//     color: 'rgba(255,255,255,0.8)',
//     fontSize: 14,
//   },
//   heroFooter: {
//     flexDirection: 'row',
//     gap: 10,
//   },
//   statPill: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: 'rgba(0,0,0,0.2)',
//     paddingHorizontal: 12,
//     paddingVertical: 6,
//     borderRadius: 20,
//     gap: 6,
//   },
//   statText: {
//     color: '#fff',
//     fontSize: 12,
//     fontWeight: '600',
//   },

//   // Grid
//   gridContainer: {
//     flexDirection: 'row',
//     marginHorizontal: CARD_MARGIN,
//     marginBottom: 24,
//   },
//   statCard: {
//     padding: 16,
//     borderRadius: 24,
//     backgroundColor: 'rgba(30, 41, 59, 0.4)',
//     height: 140,
//     justifyContent: 'space-between',
//   },
//   iconCircle: {
//     width: 40,
//     height: 40,
//     borderRadius: 12,
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   statValue: {
//     fontSize: 28,
//     fontWeight: '800',
//     color: '#fff',
//     marginTop: 12,
//   },
//   statLabel: {
//     fontSize: 13,
//     color: '#94a3b8',
//     fontWeight: '500',
//   },

//   // Scan Button
//   actionContainer: {
//     marginHorizontal: CARD_MARGIN,
//     marginBottom: 32,
//   },
//   scanButton: {
//     shadowColor: '#3b82f6',
//     shadowOffset: { width: 0, height: 8 },
//     shadowOpacity: 0.4,
//     shadowRadius: 16,
//     elevation: 8,
//   },
//   scanGradient: {
//     borderRadius: 20,
//     padding: 4,
//   },
//   scanContent: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: 'rgba(255,255,255,0.1)',
//     borderRadius: 18,
//     padding: 16,
//   },
//   scanIconBox: {
//     width: 48,
//     height: 48,
//     borderRadius: 14,
//     backgroundColor: '#fff',
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginRight: 16,
//     shadowColor: '#000',
//     shadowOpacity: 0.2,
//     shadowRadius: 8,
//   },
//   scanTexts: {
//     flex: 1,
//   },
//   scanTitle: {
//     color: '#fff',
//     fontSize: 18,
//     fontWeight: '700',
//   },
//   scanSubtitle: {
//     color: 'rgba(255,255,255,0.8)',
//     fontSize: 13,
//   },
//   arrowCircle: {
//     width: 32,
//     height: 32,
//     borderRadius: 16,
//     backgroundColor: '#fff',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },

//   // Roadmap Section
//   sectionHeader: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     marginHorizontal: CARD_MARGIN,
//     marginBottom: 16,
//   },
//   sectionTitle: {
//     color: '#fff',
//     fontSize: 18,
//     fontWeight: '700',
//   },
//   seeAll: {
//     color: '#3b82f6',
//     fontSize: 14,
//     fontWeight: '600',
//   },
//   roadmapList: {
//     paddingHorizontal: CARD_MARGIN,
//     gap: 12,
//   },
//   roadmapItem: {
//     flexDirection: 'row',
//     backgroundColor: 'rgba(30, 41, 59, 0.3)',
//     borderRadius: 16,
//     padding: 16,
//     alignItems: 'center',
//   },
//   dateBox: {
//     alignItems: 'center',
//     backgroundColor: 'rgba(255,255,255,0.05)',
//     padding: 10,
//     borderRadius: 12,
//     minWidth: 50,
//   },
//   dateDay: {
//     color: '#94a3b8',
//     fontSize: 10,
//     fontWeight: '700',
//     textTransform: 'uppercase',
//   },
//   dateNum: {
//     color: '#fff',
//     fontSize: 18,
//     fontWeight: '700',
//   },
//   taskContent: {
//     flex: 1,
//     marginLeft: 16,
//   },
//   taskTop: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     marginBottom: 4,
//   },
//   taskName: {
//     color: '#fff',
//     fontSize: 16,
//     fontWeight: '600',
//   },
//   priorityTag: {
//     paddingHorizontal: 8,
//     paddingVertical: 2,
//     borderRadius: 6,
//   },
//   priorityText: {
//     fontSize: 10,
//     fontWeight: '700',
//   },
//   taskDesc: {
//     color: '#94a3b8',
//     fontSize: 13,
//   },
//   statusLine: {
//     width: 4,
//     height: 24,
//     borderRadius: 2,
//     marginLeft: 16,
//   },
// });