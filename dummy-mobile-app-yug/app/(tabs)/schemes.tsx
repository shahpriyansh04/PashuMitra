import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Linking,
  ActivityIndicator,
  Modal,
  Platform,
  SafeAreaView
} from 'react-native';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { useAuth } from '@/context/AuthContext'; // Assuming this exists based on your code
import { 
  FileText, 
  CircleCheck as CheckCircle2, 
  Clock, 
  Circle as XCircle, 
  ExternalLink, 
  X, 
  ChevronRight,
  Tag
} from 'lucide-react-native';

// --- Types ---
type Tab = 'view' | 'applied' | 'active';
type FilterType = 'all' | 'eligible' | 'popular';

interface SchemeData {
  _id: string;
  schemeName: string;
  briefDescription: string;
  detailedDescription: string;
  benefits: string;
  eligibilityDescription: string;
  applicationProcess: string;
  documentsRequiredDetailed: string;
  officialWebsite?: string;
  tags: string[];
  references?: { title: string; url: string }[];
}

// --- Utility to clean API text ---
const cleanText = (text: string) => {
  if (!text) return '';
  return text
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/\*\*/g, '') // Remove bold markdown
    .replace(/<br>/g, '\n')
    .trim();
};

export default function SchemesScreen() {
  const { user, farmDetails } = useAuth();
  
  // State
  const [activeTab, setActiveTab] = useState<Tab>('view');
  const [filter, setFilter] = useState<FilterType>('all');
  const [schemes, setSchemes] = useState<SchemeData[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedScheme, setSelectedScheme] = useState<SchemeData | null>(null);

  // --- API Integration ---
  useEffect(() => {
    fetchSchemes();
  }, []);

  const fetchSchemes = async () => {
    try {
      // NOTE: For Android Emulator use '10.0.2.2', for iOS use 'localhost', for physical device use your Machine IP (e.g., 192.168.1.X)
      // const baseUrl = Platform.OS === 'android' ? 'http://10.0.2.2:8000' : 'http://localhost:8000';
      const baseUrl = 'http://172.16.211.2:8000';
      const response = await fetch(`${baseUrl}/get_all_schemes`);
      const json = await response.json();

      if (json.success && json.data) {
        // The API returns an object with slugs as keys. Convert to Array.
        const schemesArray = Object.values(json.data) as SchemeData[];
        setSchemes(schemesArray);
      }
    } catch (error) {
      console.error("Failed to fetch schemes:", error);
      Alert.alert("Error", "Could not fetch schemes. Please check your connection.");
    } finally {
      setLoading(false);
    }
  };

  // --- Mock Data for other tabs ---
  const appliedSchemes = [
    {
      id: '1',
      schemeName: 'National Livestock Health & Disease Control',
      status: 'In Progress' as const,
      appliedDate: '2025-09-15',
      updatedDate: '2025-10-01',
    },
    {
      id: '2',
      schemeName: 'Poultry Development Scheme',
      status: 'Submitted' as const,
      appliedDate: '2025-09-28',
      updatedDate: '2025-09-28',
    },
  ];

  const activeSchemes = [
    {
      id: '1',
      schemeName: 'Livestock Insurance Scheme',
      enrolledDate: '2025-06-01',
      expiryDate: '2026-05-31',
      benefits: 'Insurance coverage up to ₹50,000 per animal',
    },
  ];

  // --- Handlers ---
  const handleAutoFill = (schemeName: string) => {
    Alert.alert(
      'Auto-Fill Application',
      `Auto-filling form for ${schemeName} with your registered details:\n\n` +
      `Name: ${user?.name || 'John Doe'}\n` +
      `Phone: ${user?.phoneNumber || '9876543210'}\n` +
      `Location: ${user?.pincode || '462001'}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Continue',
          onPress: () => Alert.alert('Success', 'Application form submitted!'),
        },
      ]
    );
  };

  const handleOpenWebsite = (url?: string) => {
    if (url) Linking.openURL(url).catch(() => Alert.alert("Error", "Cannot open URL"));
    else Alert.alert('Info', 'Website link not available');
  };

  // --- Render Helpers ---
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Approved': return '#10b981';
      case 'In Progress': return '#f59e0b';
      case 'Submitted': return '#3b82f6';
      case 'Rejected': return '#ef4444';
      default: return '#6b7280';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'Approved': return <CheckCircle2 size={20} color="#10b981" />;
      case 'In Progress': return <Clock size={20} color="#f59e0b" />;
      case 'Submitted': return <Clock size={20} color="#3b82f6" />;
      case 'Rejected': return <XCircle size={20} color="#ef4444" />;
      default: return <FileText size={20} color="#6b7280" />;
    }
  };

  // --- Tab: View Schemes (Integrated API) ---
  const renderViewSchemes = () => {
    if (loading) {
      return (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#2563eb" />
          <Text style={styles.loadingText}>Fetching latest schemes...</Text>
        </View>
      );
    }

    return (
      <View>
        {/* Filters */}
        <View style={styles.filterBar}>
          {['all', 'eligible', 'popular'].map((f) => (
            <TouchableOpacity
              key={f}
              style={[styles.filterButton, filter === f && styles.filterButtonActive]}
              onPress={() => setFilter(f as FilterType)}
            >
              <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>
                {f === 'all' ? 'All Schemes' : f === 'eligible' ? 'Eligible' : 'Popular'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Schemes List */}
        {schemes.map((scheme) => (
          <Card key={scheme._id} style={styles.schemeCard}>
            <View style={styles.schemeHeader}>
              <View style={styles.schemeIcon}>
                <FileText size={28} color="#2563eb" />
              </View>
              <View style={styles.schemeInfo}>
                <Text style={styles.schemeName}>{cleanText(scheme.schemeName)}</Text>
                
                {/* Tags */}
                <View style={styles.tagsContainer}>
                  {scheme.tags && scheme.tags.slice(0, 2).map((tag, index) => (
                    <View key={index} style={styles.tagBadge}>
                      <Text style={styles.tagText}>{tag}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </View>

            <Text style={styles.schemeDescription} numberOfLines={3}>
              {cleanText(scheme.briefDescription || scheme.detailedDescription)}
            </Text>

            <View style={styles.actionRow}>
               <TouchableOpacity 
                  style={styles.detailsLink} 
                  onPress={() => setSelectedScheme(scheme)}
                >
                  <Text style={styles.detailsLinkText}>View Full Details</Text>
                  <ChevronRight size={16} color="#2563eb" />
               </TouchableOpacity>
            </View>


          </Card>
        ))}
      </View>
    );
  };

  // --- Tab: Applied (Static) ---
  const renderAppliedSchemes = () => (
    <View>
      <Text style={styles.sectionTitle}>Your Applications</Text>
      <Text style={styles.sectionSubtitle}>Track your status</Text>
      {appliedSchemes.map((scheme) => (
        <Card key={scheme.id} style={styles.applicationCard}>
          <View style={styles.applicationHeader}>
            <Text style={styles.applicationName}>{scheme.schemeName}</Text>
            <View style={[styles.statusBadge, { backgroundColor: `${getStatusColor(scheme.status)}20` }]}>
              {getStatusIcon(scheme.status)}
              <Text style={[styles.statusText, { color: getStatusColor(scheme.status) }]}>{scheme.status}</Text>
            </View>
          </View>
          <View style={styles.applicationDates}>
             <Text style={styles.dateLabel}>Applied: {scheme.appliedDate}</Text>
          </View>
        </Card>
      ))}
    </View>
  );

  // --- Tab: Active (Static) ---
  const renderActiveSchemes = () => (
    <View>
      <Text style={styles.sectionTitle}>Active Schemes</Text>
      {activeSchemes.map((scheme) => (
        <Card key={scheme.id} style={styles.activeSchemeCard}>
          <View style={styles.activeSchemeHeader}>
            <CheckCircle2 size={24} color="#10b981" />
            <Text style={styles.activeSchemeName}>{scheme.schemeName}</Text>
          </View>
          <Text style={styles.benefitsText}>{scheme.benefits}</Text>
        </Card>
      ))}
    </View>
  );

  // --- Details Modal ---
  const renderDetailModal = () => {
    if (!selectedScheme) return null;
    const url = selectedScheme.officialWebsite || (selectedScheme.references && selectedScheme.references[0]?.url);

    return (
      <Modal animationType="slide" transparent={false} visible={!!selectedScheme} onRequestClose={() => setSelectedScheme(null)}>
        <SafeAreaView style={{flex: 1, backgroundColor: '#fff'}}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle} numberOfLines={1}>Scheme Details</Text>
            <TouchableOpacity onPress={() => setSelectedScheme(null)} style={styles.closeButton}>
              <X size={24} color="#000" />
            </TouchableOpacity>
          </View>
          
          <ScrollView contentContainerStyle={styles.modalContent}>
            <Text style={styles.modalSchemeName}>{cleanText(selectedScheme.schemeName)}</Text>
            
            <View style={styles.tagsContainer}>
                {selectedScheme.tags?.map((tag, i) => (
                   <View key={i} style={[styles.tagBadge, {marginBottom: 4}]}>
                      <Text style={styles.tagText}>{tag}</Text>
                   </View>
                ))}
            </View>

            <View style={styles.sectionContainer}>
              <Text style={styles.sectionHeader}>Description</Text>
              <Text style={styles.bodyText}>{cleanText(selectedScheme.detailedDescription || selectedScheme.briefDescription)}</Text>
            </View>

            <View style={styles.sectionContainer}>
              <Text style={styles.sectionHeader}>Benefits</Text>
              <Text style={styles.bodyText}>{cleanText(selectedScheme.benefits)}</Text>
            </View>

            <View style={styles.sectionContainer}>
              <Text style={styles.sectionHeader}>Eligibility</Text>
              <Text style={styles.bodyText}>{cleanText(selectedScheme.eligibilityDescription)}</Text>
            </View>

            <View style={styles.sectionContainer}>
              <Text style={styles.sectionHeader}>Documents Required</Text>
              <Text style={styles.bodyText}>{cleanText(selectedScheme.documentsRequiredDetailed)}</Text>
            </View>

            {url && (
              <TouchableOpacity style={styles.websiteLinkBig} onPress={() => handleOpenWebsite(url)}>
                <ExternalLink size={20} color="#fff" />
                <Text style={styles.websiteLinkTextBig}>Visit Official Website</Text>
              </TouchableOpacity>
            )}

            <Button
              title="Apply Now (Auto-Fill)"
              onPress={() => {
                setSelectedScheme(null);
                setTimeout(() => handleAutoFill(selectedScheme.schemeName), 500);
              }}
              style={{marginTop: 20}}
            />
          </ScrollView>
        </SafeAreaView>
      </Modal>
    );
  };

  return (
    <View style={styles.container}>
      {/* Tabs */}
      <View style={styles.tabBar}>
        {['view', 'applied', 'active'].map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === tab && styles.tabActive]}
            onPress={() => setActiveTab(tab as Tab)}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
              {tab === 'view' ? 'Schemes' : tab.charAt(0).toUpperCase() + tab.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {activeTab === 'view' && renderViewSchemes()}
        {activeTab === 'applied' && renderAppliedSchemes()}
        {activeTab === 'active' && renderActiveSchemes()}
      </ScrollView>

      {renderDetailModal()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6' },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 50 },
  loadingText: { marginTop: 10, color: '#6b7280' },
  
  // Tabs
  tabBar: { flexDirection: 'row', backgroundColor: '#ffffff', borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
  tab: { flex: 1, paddingVertical: 16, alignItems: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabActive: { borderBottomColor: '#2563eb' },
  tabText: { fontSize: 14, fontWeight: '600', color: '#6b7280' },
  tabTextActive: { color: '#2563eb' },
  scrollContent: { padding: 16, paddingBottom: 40 },

  // Filters
  filterBar: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  filterButton: { flex: 1, paddingVertical: 10, backgroundColor: '#ffffff', borderRadius: 8, borderWidth: 1, borderColor: '#e5e7eb', alignItems: 'center' },
  filterButtonActive: { backgroundColor: '#eff6ff', borderColor: '#2563eb' },
  filterText: { fontSize: 13, fontWeight: '600', color: '#6b7280' },
  filterTextActive: { color: '#2563eb' },

  // Cards
  schemeCard: { marginBottom: 16, padding: 16, borderRadius: 12 },
  schemeHeader: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  schemeIcon: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#eff6ff', justifyContent: 'center', alignItems: 'center' },
  schemeInfo: { flex: 1 },
  schemeName: { fontSize: 16, fontWeight: '700', color: '#111827', lineHeight: 22 },
  schemeDescription: { fontSize: 14, color: '#4b5563', lineHeight: 20, marginBottom: 12 },
  
  // Tags
  tagsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  tagBadge: { backgroundColor: '#f3f4f6', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4, borderWidth: 1, borderColor: '#e5e7eb' },
  tagText: { fontSize: 10, color: '#4b5563', fontWeight: '500' },

  // Actions
  actionRow: { flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 12 },
  detailsLink: { flexDirection: 'row', alignItems: 'center' },
  detailsLinkText: { color: '#2563eb', fontWeight: '600', fontSize: 14, marginRight: 2 },
  applyButton: { marginTop: 4 },

  // Modal
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
  modalTitle: { fontSize: 18, fontWeight: 'bold' },
  closeButton: { padding: 4 },
  modalContent: { padding: 20, paddingBottom: 40 },
  modalSchemeName: { fontSize: 22, fontWeight: '800', color: '#111827', marginBottom: 10 },
  sectionContainer: { marginTop: 20 },
  sectionHeader: { fontSize: 16, fontWeight: '700', color: '#111827', marginBottom: 8 },
  bodyText: { fontSize: 15, color: '#374151', lineHeight: 24 },
  websiteLinkBig: { flexDirection: 'row', backgroundColor: '#2563eb', padding: 12, borderRadius: 8, alignItems: 'center', justifyContent: 'center', marginTop: 24, gap: 8 },
  websiteLinkTextBig: { color: '#fff', fontWeight: '600', fontSize: 16 },

  // Other Styles (Applied/Active)
  sectionTitle: { fontSize: 20, fontWeight: '700', color: '#111827', marginBottom: 4 },
  sectionSubtitle: { fontSize: 14, color: '#6b7280', marginBottom: 16 },
  applicationCard: { marginBottom: 16, padding: 16 },
  applicationHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  applicationName: { fontSize: 16, fontWeight: '700', flex: 1 },
  statusBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, gap: 4 },
  statusText: { fontSize: 12, fontWeight: '700' },
  applicationDates: { marginTop: 4 },
  dateLabel: { fontSize: 13, color: '#6b7280' },
  activeSchemeCard: { marginBottom: 16, padding: 16, backgroundColor: '#f0fdf4', borderWidth: 1, borderColor: '#dcfce7' },
  activeSchemeHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  activeSchemeName: { fontSize: 16, fontWeight: '700', color: '#064e3b' },
  benefitsText: { color: '#166534', fontSize: 14 },
});