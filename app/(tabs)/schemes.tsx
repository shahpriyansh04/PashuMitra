import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Linking,
} from 'react-native';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { useAuth } from '@/context/AuthContext';
import { mockGovernmentSchemes } from '@/data/mockData';
import { FileText, CircleCheck as CheckCircle2, Clock, Circle as XCircle, ExternalLink } from 'lucide-react-native';

type Tab = 'view' | 'applied' | 'active';
type FilterType = 'all' | 'eligible' | 'popular';

export default function SchemesScreen() {
  const { user, farmDetails } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>('view');
  const [filter, setFilter] = useState<FilterType>('all');

  const appliedSchemes = [
    {
      id: '1',
      schemeName: 'National Livestock Health & Disease Control Program',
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
    {
      id: '2',
      schemeName: 'National Livestock Mission - Feed Support',
      enrolledDate: '2025-07-15',
      expiryDate: '2026-07-14',
      benefits: '30% subsidy on quality feed purchases',
    },
  ];

  const handleAutoFill = (schemeId: string, schemeName: string) => {
    Alert.alert(
      'Auto-Fill Application',
      `Auto-filling form for ${schemeName} with your registered details:\n\n` +
      `Name: ${user?.name}\n` +
      `Aadhar: ${user?.aadharNumber}\n` +
      `Phone: ${user?.phoneNumber}\n` +
      `Farm Type: ${farmDetails?.species.join(', ')}\n` +
      `Location: ${user?.pincode}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Continue',
          onPress: () => {
            Alert.alert('Success', 'Application form has been auto-filled and submitted!');
          },
        },
      ]
    );
  };

  const handleOpenWebsite = (url?: string) => {
    if (url) {
      Linking.openURL(url);
    } else {
      Alert.alert('Info', 'Official website will be linked here');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Approved':
        return '#10b981';
      case 'In Progress':
        return '#f59e0b';
      case 'Submitted':
        return '#3b82f6';
      case 'Rejected':
        return '#ef4444';
      default:
        return '#6b7280';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'Approved':
        return <CheckCircle2 size={20} color="#10b981" />;
      case 'In Progress':
        return <Clock size={20} color="#f59e0b" />;
      case 'Submitted':
        return <Clock size={20} color="#3b82f6" />;
      case 'Rejected':
        return <XCircle size={20} color="#ef4444" />;
      default:
        return <FileText size={20} color="#6b7280" />;
    }
  };

  const renderViewSchemes = () => {
    return (
      <View>
        <View style={styles.filterBar}>
          <TouchableOpacity
            style={[styles.filterButton, filter === 'all' && styles.filterButtonActive]}
            onPress={() => setFilter('all')}
          >
            <Text style={[styles.filterText, filter === 'all' && styles.filterTextActive]}>
              All Schemes
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterButton, filter === 'eligible' && styles.filterButtonActive]}
            onPress={() => setFilter('eligible')}
          >
            <Text style={[styles.filterText, filter === 'eligible' && styles.filterTextActive]}>
              Eligible for You
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterButton, filter === 'popular' && styles.filterButtonActive]}
            onPress={() => setFilter('popular')}
          >
            <Text style={[styles.filterText, filter === 'popular' && styles.filterTextActive]}>
              Popular Nearby
            </Text>
          </TouchableOpacity>
        </View>

        {mockGovernmentSchemes.map((scheme) => (
          <Card key={scheme.id} style={styles.schemeCard}>
            <View style={styles.schemeHeader}>
              <View style={styles.schemeIcon}>
                <FileText size={28} color="#2563eb" />
              </View>
              <View style={styles.schemeInfo}>
                <Text style={styles.schemeName}>{scheme.schemeName}</Text>
                <View style={styles.schemeTypeBadge}>
                  <Text style={styles.schemeTypeText}>{scheme.schemeType}</Text>
                </View>
              </View>
            </View>

            <Text style={styles.schemeDescription}>{scheme.description}</Text>

            <View style={styles.eligibilitySection}>
              <Text style={styles.eligibilityLabel}>Eligibility:</Text>
              <Text style={styles.eligibilityText}>{scheme.eligibilityCriteria}</Text>
            </View>

            {scheme.officialWebsite && (
              <TouchableOpacity
                style={styles.websiteLink}
                onPress={() => handleOpenWebsite(scheme.officialWebsite)}
              >
                <ExternalLink size={16} color="#2563eb" />
                <Text style={styles.websiteLinkText}>Official Website</Text>
              </TouchableOpacity>
            )}

            <Button
              title="Auto Fill Form"
              onPress={() => handleAutoFill(scheme.id, scheme.schemeName)}
              variant="secondary"
              style={styles.applyButton}
            />
          </Card>
        ))}
      </View>
    );
  };

  const renderAppliedSchemes = () => {
    return (
      <View>
        <Text style={styles.sectionTitle}>Your Applications</Text>
        <Text style={styles.sectionSubtitle}>Track the status of your scheme applications</Text>

        {appliedSchemes.length === 0 ? (
          <Card style={styles.emptyCard}>
            <FileText size={48} color="#d1d5db" />
            <Text style={styles.emptyText}>No applications yet</Text>
            <Text style={styles.emptySubtext}>Start by browsing available schemes</Text>
          </Card>
        ) : (
          appliedSchemes.map((scheme) => (
            <Card key={scheme.id} style={styles.applicationCard}>
              <View style={styles.applicationHeader}>
                <Text style={styles.applicationName}>{scheme.schemeName}</Text>
                <View style={[styles.statusBadge, { backgroundColor: `${getStatusColor(scheme.status)}20` }]}>
                  {getStatusIcon(scheme.status)}
                  <Text style={[styles.statusText, { color: getStatusColor(scheme.status) }]}>
                    {scheme.status}
                  </Text>
                </View>
              </View>

              <View style={styles.applicationDates}>
                <View style={styles.dateItem}>
                  <Text style={styles.dateLabel}>Applied:</Text>
                  <Text style={styles.dateValue}>
                    {new Date(scheme.appliedDate).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </Text>
                </View>

                <View style={styles.dateItem}>
                  <Text style={styles.dateLabel}>Updated:</Text>
                  <Text style={styles.dateValue}>
                    {new Date(scheme.updatedDate).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </Text>
                </View>
              </View>

              <TouchableOpacity style={styles.viewDetailsButton}>
                <Text style={styles.viewDetailsText}>View Details</Text>
              </TouchableOpacity>
            </Card>
          ))
        )}
      </View>
    );
  };

  const renderActiveSchemes = () => {
    return (
      <View>
        <Text style={styles.sectionTitle}>Active Schemes</Text>
        <Text style={styles.sectionSubtitle}>Schemes you are currently enrolled in</Text>

        {activeSchemes.length === 0 ? (
          <Card style={styles.emptyCard}>
            <CheckCircle2 size={48} color="#d1d5db" />
            <Text style={styles.emptyText}>No active schemes</Text>
            <Text style={styles.emptySubtext}>Apply to schemes to get started</Text>
          </Card>
        ) : (
          activeSchemes.map((scheme) => (
            <Card key={scheme.id} style={styles.activeSchemeCard}>
              <View style={styles.activeSchemeHeader}>
                <View style={styles.activeIcon}>
                  <CheckCircle2 size={24} color="#10b981" />
                </View>
                <Text style={styles.activeSchemeName}>{scheme.schemeName}</Text>
              </View>

              <View style={styles.benefitsBox}>
                <Text style={styles.benefitsLabel}>Benefits:</Text>
                <Text style={styles.benefitsText}>{scheme.benefits}</Text>
              </View>

              <View style={styles.enrollmentDates}>
                <View style={styles.enrollmentItem}>
                  <Text style={styles.enrollmentLabel}>Enrolled:</Text>
                  <Text style={styles.enrollmentValue}>
                    {new Date(scheme.enrolledDate).toLocaleDateString('en-US', {
                      month: 'short',
                      year: 'numeric',
                    })}
                  </Text>
                </View>

                <View style={styles.enrollmentItem}>
                  <Text style={styles.enrollmentLabel}>Valid Until:</Text>
                  <Text style={styles.enrollmentValue}>
                    {new Date(scheme.expiryDate).toLocaleDateString('en-US', {
                      month: 'short',
                      year: 'numeric',
                    })}
                  </Text>
                </View>
              </View>
            </Card>
          ))
        )}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'view' && styles.tabActive]}
          onPress={() => setActiveTab('view')}
        >
          <Text style={[styles.tabText, activeTab === 'view' && styles.tabTextActive]}>
            View Schemes
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === 'applied' && styles.tabActive]}
          onPress={() => setActiveTab('applied')}
        >
          <Text style={[styles.tabText, activeTab === 'applied' && styles.tabTextActive]}>
            Applied
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === 'active' && styles.tabActive]}
          onPress={() => setActiveTab('active')}
        >
          <Text style={[styles.tabText, activeTab === 'active' && styles.tabTextActive]}>
            Active
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {activeTab === 'view' && renderViewSchemes()}
        {activeTab === 'applied' && renderAppliedSchemes()}
        {activeTab === 'active' && renderActiveSchemes()}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  tab: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: '#2563eb',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
  },
  tabTextActive: {
    color: '#2563eb',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  filterBar: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  filterButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: '#ffffff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    alignItems: 'center',
  },
  filterButtonActive: {
    backgroundColor: '#eff6ff',
    borderColor: '#2563eb',
  },
  filterText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6b7280',
  },
  filterTextActive: {
    color: '#2563eb',
  },
  schemeCard: {
    marginBottom: 16,
  },
  schemeHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 12,
  },
  schemeIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#eff6ff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  schemeInfo: {
    flex: 1,
  },
  schemeName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 6,
    lineHeight: 22,
  },
  schemeTypeBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#dbeafe',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  schemeTypeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1e40af',
  },
  schemeDescription: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
    marginBottom: 12,
  },
  eligibilitySection: {
    backgroundColor: '#f9fafb',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  eligibilityLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  eligibilityText: {
    fontSize: 13,
    color: '#6b7280',
    lineHeight: 18,
  },
  websiteLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
  },
  websiteLinkText: {
    fontSize: 14,
    color: '#2563eb',
    textDecorationLine: 'underline',
  },
  applyButton: {},
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 16,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#6b7280',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#9ca3af',
    marginTop: 4,
  },
  applicationCard: {
    marginBottom: 16,
  },
  applicationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
    gap: 12,
  },
  applicationName: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    lineHeight: 22,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },
  applicationDates: {
    flexDirection: 'row',
    gap: 24,
    marginBottom: 12,
  },
  dateItem: {},
  dateLabel: {
    fontSize: 12,
    color: '#9ca3af',
    marginBottom: 2,
  },
  dateValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  viewDetailsButton: {
    paddingVertical: 10,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    marginTop: 12,
    paddingTop: 12,
  },
  viewDetailsText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2563eb',
  },
  activeSchemeCard: {
    marginBottom: 16,
    backgroundColor: '#f0fdf4',
  },
  activeSchemeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  activeIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#dcfce7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  activeSchemeName: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    lineHeight: 22,
  },
  benefitsBox: {
    backgroundColor: '#dcfce7',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  benefitsLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#166534',
    marginBottom: 4,
  },
  benefitsText: {
    fontSize: 13,
    color: '#166534',
    lineHeight: 18,
  },
  enrollmentDates: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  enrollmentItem: {},
  enrollmentLabel: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 2,
  },
  enrollmentValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
});
