// import React, { useState } from 'react';
// import {
//   View,
//   Text,
//   StyleSheet,
//   ScrollView,
//   TouchableOpacity,
//   Image,
//   TextInput,
//   Alert,
// } from 'react-native';
// import { Card } from '@/components/Card';
// import { Button } from '@/components/Button';
// import { mockCommunityPosts } from '@/data/mockData';
// import {
//   ThumbsUp,
//   MessageCircle,
//   Share2,
//   MapPin,
//   Phone,
//   MessageSquare,
//   FileText,
//   TrendingUp,
// } from 'lucide-react-native';

// type Tab = 'feed' | 'chat' | 'vet' | 'schemes';

// export default function CommunityScreen() {
//   const [activeTab, setActiveTab] = useState<Tab>('feed');
//   const [newPostText, setNewPostText] = useState('');
//   const [showNewPost, setShowNewPost] = useState(false);

//   const handleLike = (postId: string) => {
//     Alert.alert('Liked', 'Post liked successfully');
//   };

//   const handleComment = (postId: string) => {
//     Alert.alert('Comment', 'Comment feature will be added');
//   };

//   const handleShare = (postId: string) => {
//     Alert.alert('Share', 'Post shared to your connections');
//   };

//   const handleCreatePost = () => {
//     if (!newPostText.trim()) {
//       Alert.alert('Error', 'Please enter some text');
//       return;
//     }

//     Alert.alert('Success', 'Post created successfully!');
//     setNewPostText('');
//     setShowNewPost(false);
//   };

//   const renderFeed = () => {
//     return (
//       <View>
//         {!showNewPost ? (
//           <Button
//             title="Create New Post"
//             onPress={() => setShowNewPost(true)}
//             variant="secondary"
//             style={styles.createButton}
//           />
//         ) : (
//           <Card style={styles.newPostCard}>
//             <Text style={styles.newPostTitle}>Share with Community</Text>
//             <TextInput
//               style={styles.newPostInput}
//               value={newPostText}
//               onChangeText={setNewPostText}
//               placeholder="Share your experience, ask questions, or offer advice..."
//               placeholderTextColor="#9ca3af"
//               multiline
//               numberOfLines={4}
//             />
//             <View style={styles.newPostActions}>
//               <Button
//                 title="Cancel"
//                 onPress={() => {
//                   setShowNewPost(false);
//                   setNewPostText('');
//                 }}
//                 variant="outline"
//                 size="small"
//                 style={{ flex: 1 }}
//               />
//               <Button
//                 title="Post"
//                 onPress={handleCreatePost}
//                 size="small"
//                 style={{ flex: 1 }}
//               />
//             </View>
//           </Card>
//         )}

//         <Card style={styles.crowdWisdomCard}>
//           <View style={styles.crowdHeader}>
//             <TrendingUp size={24} color="#10b981" />
//             <Text style={styles.crowdTitle}>Crowd Wisdom</Text>
//           </View>
//           <Text style={styles.crowdSubtitle}>Trending insights from your region</Text>

//           <View style={styles.wisdomItem}>
//             <Text style={styles.wisdomText}>
//               70% of poultry farmers in Kerala have adopted automated temperature monitoring this month
//             </Text>
//           </View>

//           <View style={styles.wisdomItem}>
//             <Text style={styles.wisdomText}>
//               Best Performing Breed: Large White Yorkshire pigs showing 20% faster weight gain
//             </Text>
//           </View>
//         </Card>

//         {mockCommunityPosts.map((post) => (
//           <Card key={post.id} style={styles.postCard}>
//             <View style={styles.postHeader}>
//               <View style={styles.postAuthor}>
//                 <View style={styles.avatar}>
//                   <Text style={styles.avatarText}>{post.farmerName.charAt(0)}</Text>
//                 </View>
//                 <View>
//                   <Text style={styles.authorName}>{post.farmerName}</Text>
//                   <View style={styles.locationRow}>
//                     <MapPin size={14} color="#6b7280" />
//                     <Text style={styles.authorLocation}>{post.farmerLocation}</Text>
//                   </View>
//                   <Text style={styles.postTime}>
//                     {new Date(post.createdAt).toLocaleDateString('en-US', {
//                       month: 'short',
//                       day: 'numeric',
//                       hour: '2-digit',
//                       minute: '2-digit',
//                     })}
//                   </Text>
//                 </View>
//               </View>
//             </View>

//             <Text style={styles.postContent}>{post.content}</Text>

//             {post.imageUrl && (
//               <Image source={{ uri: post.imageUrl }} style={styles.postImage} />
//             )}

//             <View style={styles.postActions}>
//               <TouchableOpacity
//                 style={styles.actionButton}
//                 onPress={() => handleLike(post.id)}
//               >
//                 <ThumbsUp size={20} color="#6b7280" />
//                 <Text style={styles.actionText}>{post.likesCount}</Text>
//               </TouchableOpacity>

//               <TouchableOpacity
//                 style={styles.actionButton}
//                 onPress={() => handleComment(post.id)}
//               >
//                 <MessageCircle size={20} color="#6b7280" />
//                 <Text style={styles.actionText}>{post.commentsCount}</Text>
//               </TouchableOpacity>

//               <TouchableOpacity
//                 style={styles.actionButton}
//                 onPress={() => handleShare(post.id)}
//               >
//                 <Share2 size={20} color="#6b7280" />
//                 <Text style={styles.actionText}>Share</Text>
//               </TouchableOpacity>
//             </View>
//           </Card>
//         ))}
//       </View>
//     );
//   };

//   const renderChat = () => {
//     return (
//       <View>
//         <Card style={styles.infoCard}>
//           <Text style={styles.infoTitle}>Farmer Chat</Text>
//           <Text style={styles.infoText}>
//             Connect with fellow farmers in your region. Share experiences, ask questions, and learn from each other.
//           </Text>
//           <Button
//             title="Start Chatting"
//             onPress={() => Alert.alert('Chat', 'Farmer chat will open in a new screen')}
//             variant="secondary"
//             style={{ marginTop: 12 }}
//           />
//         </Card>

//         <Text style={styles.sectionTitle}>Nearby Farmers</Text>
//         {['Rajesh Kumar - 2.3 km', 'Priya Nair - 5.1 km', 'Suresh Babu - 8.7 km'].map((farmer, index) => (
//           <Card key={index} style={styles.farmerCard}>
//             <View style={styles.farmerInfo}>
//               <View style={styles.avatar}>
//                 <Text style={styles.avatarText}>{farmer.charAt(0)}</Text>
//               </View>
//               <View style={styles.farmerDetails}>
//                 <Text style={styles.farmerName}>{farmer.split(' - ')[0]}</Text>
//                 <Text style={styles.farmerDistance}>{farmer.split(' - ')[1]} away</Text>
//               </View>
//             </View>
//             <TouchableOpacity style={styles.chatIcon}>
//               <MessageSquare size={24} color="#2563eb" />
//             </TouchableOpacity>
//           </Card>
//         ))}
//       </View>
//     );
//   };

//   const renderVet = () => {
//     const vets = [
//       {
//         name: 'Dr. Suresh Kumar',
//         specialty: 'Poultry & Livestock',
//         distance: '3.2 km',
//         phone: '+91 98765 43210',
//         available: true,
//       },
//       {
//         name: 'Dr. Meera Nair',
//         specialty: 'Large Animals',
//         distance: '7.5 km',
//         phone: '+91 98765 43211',
//         available: true,
//       },
//       {
//         name: 'Dr. Arun Sharma',
//         specialty: 'Poultry Specialist',
//         distance: '12.1 km',
//         phone: '+91 98765 43212',
//         available: false,
//       },
//     ];

//     return (
//       <View>
//         <Card style={styles.infoCard}>
//           <Text style={styles.infoTitle}>Vet & Expert Consultation</Text>
//           <Text style={styles.infoText}>
//             Connect with veterinarians and livestock experts in your area for immediate consultation.
//           </Text>
//         </Card>

//         <Text style={styles.sectionTitle}>Nearby Veterinarians</Text>

//         {vets.map((vet, index) => (
//           <Card key={index} style={styles.vetCard}>
//             <View style={styles.vetHeader}>
//               <View>
//                 <Text style={styles.vetName}>{vet.name}</Text>
//                 <Text style={styles.vetSpecialty}>{vet.specialty}</Text>
//                 <View style={styles.locationRow}>
//                   <MapPin size={14} color="#6b7280" />
//                   <Text style={styles.vetDistance}>{vet.distance} away</Text>
//                 </View>
//               </View>
//               <View style={[styles.statusBadge, vet.available ? styles.statusAvailable : styles.statusBusy]}>
//                 <Text style={styles.statusText}>{vet.available ? 'Available' : 'Busy'}</Text>
//               </View>
//             </View>

//             <View style={styles.vetActions}>
//               <TouchableOpacity
//                 style={[styles.vetButton, styles.callButton]}
//                 onPress={() => Alert.alert('Call', `Calling ${vet.name}...`)}
//               >
//                 <Phone size={20} color="#ffffff" />
//                 <Text style={styles.vetButtonText}>Call</Text>
//               </TouchableOpacity>

//               <TouchableOpacity
//                 style={[styles.vetButton, styles.messageButton]}
//                 onPress={() => Alert.alert('Chat', `Opening chat with ${vet.name}...`)}
//               >
//                 <MessageSquare size={20} color="#ffffff" />
//                 <Text style={styles.vetButtonText}>Chat</Text>
//               </TouchableOpacity>
//             </View>
//           </Card>
//         ))}
//       </View>
//     );
//   };

//   const renderSchemes = () => {
//     const schemes = [
//       {
//         title: 'National Livestock Health Program',
//         description: 'Free vaccination and health check-ups for registered farmers',
//         deadline: 'Apply by: Dec 31, 2025',
//       },
//       {
//         title: 'Poultry Equipment Subsidy',
//         description: '50% subsidy on poultry housing and equipment upgrades',
//         deadline: 'Rolling applications',
//       },
//       {
//         title: 'Livestock Insurance Scheme',
//         description: 'Subsidized insurance coverage for disease and natural disasters',
//         deadline: 'Open enrollment',
//       },
//     ];

//     return (
//       <View>
//         <Card style={styles.infoCard}>
//           <Text style={styles.infoTitle}>Government Schemes & Subsidies</Text>
//           <Text style={styles.infoText}>
//             Personalized government support programs available for your farm profile.
//           </Text>
//           <Button
//             title="View All Schemes"
//             onPress={() => Alert.alert('Info', 'Full schemes list in the Schemes tab')}
//             variant="secondary"
//             style={{ marginTop: 12 }}
//           />
//         </Card>

//         <Text style={styles.sectionTitle}>Recommended for You</Text>

//         {schemes.map((scheme, index) => (
//           <Card key={index} style={styles.schemeCard}>
//             <View style={styles.schemeIcon}>
//               <FileText size={24} color="#2563eb" />
//             </View>
//             <View style={styles.schemeContent}>
//               <Text style={styles.schemeTitle}>{scheme.title}</Text>
//               <Text style={styles.schemeDescription}>{scheme.description}</Text>
//               <Text style={styles.schemeDeadline}>{scheme.deadline}</Text>
//             </View>
//           </Card>
//         ))}
//       </View>
//     );
//   };

//   return (
//     <View style={styles.container}>
//       <View style={styles.tabBar}>
//         <TouchableOpacity
//           style={[styles.tab, activeTab === 'feed' && styles.tabActive]}
//           onPress={() => setActiveTab('feed')}
//         >
//           <Text style={[styles.tabText, activeTab === 'feed' && styles.tabTextActive]}>Feed</Text>
//         </TouchableOpacity>

//         <TouchableOpacity
//           style={[styles.tab, activeTab === 'chat' && styles.tabActive]}
//           onPress={() => setActiveTab('chat')}
//         >
//           <Text style={[styles.tabText, activeTab === 'chat' && styles.tabTextActive]}>Chat</Text>
//         </TouchableOpacity>

//         <TouchableOpacity
//           style={[styles.tab, activeTab === 'vet' && styles.tabActive]}
//           onPress={() => setActiveTab('vet')}
//         >
//           <Text style={[styles.tabText, activeTab === 'vet' && styles.tabTextActive]}>Vet</Text>
//         </TouchableOpacity>

//         <TouchableOpacity
//           style={[styles.tab, activeTab === 'schemes' && styles.tabActive]}
//           onPress={() => setActiveTab('schemes')}
//         >
//           <Text style={[styles.tabText, activeTab === 'schemes' && styles.tabTextActive]}>Schemes</Text>
//         </TouchableOpacity>
//       </View>

//       <ScrollView contentContainerStyle={styles.scrollContent}>
//         {activeTab === 'feed' && renderFeed()}
//         {activeTab === 'chat' && renderChat()}
//         {activeTab === 'vet' && renderVet()}
//         {activeTab === 'schemes' && renderSchemes()}
//       </ScrollView>
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: '#f3f4f6',
//   },
//   tabBar: {
//     flexDirection: 'row',
//     backgroundColor: '#ffffff',
//     borderBottomWidth: 1,
//     borderBottomColor: '#e5e7eb',
//   },
//   tab: {
//     flex: 1,
//     paddingVertical: 16,
//     alignItems: 'center',
//     borderBottomWidth: 2,
//     borderBottomColor: 'transparent',
//   },
//   tabActive: {
//     borderBottomColor: '#2563eb',
//   },
//   tabText: {
//     fontSize: 14,
//     fontWeight: '600',
//     color: '#6b7280',
//   },
//   tabTextActive: {
//     color: '#2563eb',
//   },
//   scrollContent: {
//     padding: 16,
//     paddingBottom: 40,
//   },
//   createButton: {
//     marginBottom: 16,
//   },
//   newPostCard: {
//     marginBottom: 16,
//   },
//   newPostTitle: {
//     fontSize: 18,
//     fontWeight: '700',
//     color: '#111827',
//     marginBottom: 12,
//   },
//   newPostInput: {
//     borderWidth: 1,
//     borderColor: '#d1d5db',
//     borderRadius: 8,
//     padding: 12,
//     fontSize: 15,
//     color: '#111827',
//     minHeight: 100,
//     textAlignVertical: 'top',
//     marginBottom: 12,
//   },
//   newPostActions: {
//     flexDirection: 'row',
//     gap: 12,
//   },
//   crowdWisdomCard: {
//     marginBottom: 16,
//     backgroundColor: '#f0fdf4',
//   },
//   crowdHeader: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 12,
//     marginBottom: 8,
//   },
//   crowdTitle: {
//     fontSize: 18,
//     fontWeight: '700',
//     color: '#111827',
//   },
//   crowdSubtitle: {
//     fontSize: 14,
//     color: '#6b7280',
//     marginBottom: 12,
//   },
//   wisdomItem: {
//     padding: 12,
//     backgroundColor: '#dcfce7',
//     borderRadius: 8,
//     marginBottom: 8,
//   },
//   wisdomText: {
//     fontSize: 13,
//     color: '#166534',
//     lineHeight: 18,
//   },
//   postCard: {
//     marginBottom: 16,
//   },
//   postHeader: {
//     marginBottom: 12,
//   },
//   postAuthor: {
//     flexDirection: 'row',
//     alignItems: 'flex-start',
//     gap: 12,
//   },
//   avatar: {
//     width: 48,
//     height: 48,
//     borderRadius: 24,
//     backgroundColor: '#2563eb',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   avatarText: {
//     fontSize: 20,
//     fontWeight: '700',
//     color: '#ffffff',
//   },
//   authorName: {
//     fontSize: 16,
//     fontWeight: '700',
//     color: '#111827',
//   },
//   locationRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 4,
//     marginTop: 2,
//   },
//   authorLocation: {
//     fontSize: 13,
//     color: '#6b7280',
//   },
//   postTime: {
//     fontSize: 12,
//     color: '#9ca3af',
//     marginTop: 2,
//   },
//   postContent: {
//     fontSize: 15,
//     color: '#374151',
//     lineHeight: 22,
//     marginBottom: 12,
//   },
//   postImage: {
//     width: '100%',
//     height: 200,
//     borderRadius: 8,
//     marginBottom: 12,
//   },
//   postActions: {
//     flexDirection: 'row',
//     gap: 24,
//     paddingTop: 12,
//     borderTopWidth: 1,
//     borderTopColor: '#e5e7eb',
//   },
//   actionButton: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 6,
//   },
//   actionText: {
//     fontSize: 14,
//     color: '#6b7280',
//     fontWeight: '600',
//   },
//   infoCard: {
//     marginBottom: 16,
//     backgroundColor: '#eff6ff',
//   },
//   infoTitle: {
//     fontSize: 18,
//     fontWeight: '700',
//     color: '#111827',
//     marginBottom: 8,
//   },
//   infoText: {
//     fontSize: 14,
//     color: '#6b7280',
//     lineHeight: 20,
//   },
//   sectionTitle: {
//     fontSize: 16,
//     fontWeight: '700',
//     color: '#111827',
//     marginBottom: 12,
//   },
//   farmerCard: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     marginBottom: 12,
//   },
//   farmerInfo: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 12,
//   },
//   farmerDetails: {},
//   farmerName: {
//     fontSize: 16,
//     fontWeight: '600',
//     color: '#111827',
//   },
//   farmerDistance: {
//     fontSize: 13,
//     color: '#6b7280',
//     marginTop: 2,
//   },
//   chatIcon: {},
//   vetCard: {
//     marginBottom: 12,
//   },
//   vetHeader: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'flex-start',
//     marginBottom: 12,
//   },
//   vetName: {
//     fontSize: 16,
//     fontWeight: '700',
//     color: '#111827',
//   },
//   vetSpecialty: {
//     fontSize: 14,
//     color: '#6b7280',
//     marginTop: 2,
//   },
//   vetDistance: {
//     fontSize: 13,
//     color: '#6b7280',
//   },
//   statusBadge: {
//     paddingHorizontal: 12,
//     paddingVertical: 6,
//     borderRadius: 12,
//   },
//   statusAvailable: {
//     backgroundColor: '#dcfce7',
//   },
//   statusBusy: {
//     backgroundColor: '#fee2e2',
//   },
//   statusText: {
//     fontSize: 12,
//     fontWeight: '700',
//     color: '#111827',
//   },
//   vetActions: {
//     flexDirection: 'row',
//     gap: 12,
//   },
//   vetButton: {
//     flex: 1,
//     flexDirection: 'row',
//     justifyContent: 'center',
//     alignItems: 'center',
//     gap: 8,
//     paddingVertical: 12,
//     borderRadius: 8,
//   },
//   callButton: {
//     backgroundColor: '#10b981',
//   },
//   messageButton: {
//     backgroundColor: '#2563eb',
//   },
//   vetButtonText: {
//     fontSize: 14,
//     fontWeight: '700',
//     color: '#ffffff',
//   },
//   schemeCard: {
//     flexDirection: 'row',
//     alignItems: 'flex-start',
//     gap: 12,
//     marginBottom: 12,
//   },
//   schemeIcon: {
//     width: 48,
//     height: 48,
//     borderRadius: 24,
//     backgroundColor: '#dbeafe',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   schemeContent: {
//     flex: 1,
//   },
//   schemeTitle: {
//     fontSize: 15,
//     fontWeight: '700',
//     color: '#111827',
//     marginBottom: 4,
//   },
//   schemeDescription: {
//     fontSize: 13,
//     color: '#6b7280',
//     lineHeight: 18,
//     marginBottom: 4,
//   },
//   schemeDeadline: {
//     fontSize: 12,
//     color: '#f59e0b',
//     fontWeight: '600',
//   },
// });
