import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { useAuth } from '@/context/AuthContext';
import { Card } from '@/components/Card';
import { API_ENDPOINTS } from '@/lib/config';
import { AlertTriangle, TrendingUp, Award, Clock, ChevronRight, AlertCircle } from 'lucide-react-native';

interface ComplianceData {
  overall_score: number;
  grade: string;
  compliance_rate: number;
  achievements: {
    access_control?: { count: number; last_activity?: string };
    health_management?: { count: number; last_activity?: string };
    sanitation?: { count: number; last_activity?: string };
    feed_management?: { count: number; last_activity?: string };
    bio_security?: { count: number; last_activity?: string };
  };
  areas_requiring_attention: Array<{
    activity_type: string;
    severity: string;
    count: number;
    description: string;
  }>;
  recommendations: Array<{
    priority: string;
    title: string;
    description: string;
  }>;
  risk_incidents: Array<{
    incident_type: string;
    count: number;
    last_incident: string;
    description: string;
  }>;
  key_achievements: Array<{
    activity_type: string;
    streak_days: number;
    consistency_percentage: number;
    description: string;
  }>;
}

export default function DashboardScreen() {
  const { user } = useAuth();
  const [complianceData, setComplianceData] = useState<ComplianceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isFarmer = user?.role === 'farmer';
  const isNonFarmer = user && ['vet', 'auditor', 'cleaner'].includes(user.role);

  const fetchComplianceData = async () => {
    if (!user?.token || !isFarmer) return;

    // Safety check for compliance endpoint
    if (!API_ENDPOINTS.compliance || !API_ENDPOINTS.compliance.getAnalysis) {
      console.error('Compliance endpoint not configured');
      setError('Compliance endpoint not configured');
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(API_ENDPOINTS.compliance.getAnalysis, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.token}`,
        },
      });

      const data = await response.json();

      // Handle both success and req fields (API might use req: true)
      if ((data.success || data.req) && data.method_name) {
        // Use compliance_analysis_data if available (has full structure), otherwise use method_name
        const analysisData = data.method_name.compliance_analysis_data || data.method_name;
        
        // Normalize achievements structure (handle array format)
        if (analysisData.achievements) {
          const normalizedAchievements: any = {};
          Object.keys(analysisData.achievements).forEach((key) => {
            const achievement = analysisData.achievements[key];
            // If it's an array, take the first element
            if (Array.isArray(achievement) && achievement.length > 0) {
              normalizedAchievements[key] = achievement[0];
            } else if (typeof achievement === 'object' && achievement !== null) {
              normalizedAchievements[key] = achievement;
            }
          });
          analysisData.achievements = normalizedAchievements;
        }
        
        // Ensure compliance_rate exists (use overall_score if not)
        if (!analysisData.compliance_rate && analysisData.overall_score !== undefined) {
          analysisData.compliance_rate = analysisData.overall_score;
        }
        
        // Ensure arrays exist (prevent errors if missing)
        if (!Array.isArray(analysisData.areas_requiring_attention)) {
          analysisData.areas_requiring_attention = [];
        }
        if (!Array.isArray(analysisData.recommendations)) {
          analysisData.recommendations = [];
        }
        if (!Array.isArray(analysisData.risk_incidents)) {
          analysisData.risk_incidents = [];
        }
        if (!Array.isArray(analysisData.key_achievements)) {
          analysisData.key_achievements = [];
        }
        
        setComplianceData(analysisData);
        setError(null);
      } else {
        setError('Failed to load compliance data');
      }
    } catch (err: any) {
      console.error('Error fetching compliance data:', err);
      setError(err.message || 'Failed to load data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (isFarmer) {
      fetchComplianceData();
    } else {
      setLoading(false);
    }
  }, [user?.token, isFarmer]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchComplianceData();
  };

  const getHealthStatus = (score: number) => {
    if (score >= 80) return { text: 'Low Risk', color: '#10b981' };
    if (score >= 60) return { text: 'Medium Risk', color: '#f59e0b' };
    if (score >= 40) return { text: 'High Risk', color: '#ef4444' };
    return { text: 'Critical Risk', color: '#dc2626' };
  };

  const getGradeColor = (grade: string) => {
    switch (grade) {
      case 'A': return '#10b981';
      case 'B': return '#3b82f6';
      case 'C': return '#f59e0b';
      case 'D': return '#ef4444';
      case 'F': return '#dc2626';
      default: return '#6b7280';
    }
  };

  const getCategoryColor = (count: number, maxCount: number) => {
    const percentage = (count / maxCount) * 100;
    if (percentage >= 70) return '#10b981';
    if (percentage >= 40) return '#f59e0b';
    return '#ef4444';
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    } catch {
      return dateString;
    }
  };

  // Non-farmer dashboard (keep existing)
  if (isNonFarmer) {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.nonFarmerContent}>
        <View style={styles.welcomeCard}>
          <Text style={styles.welcomeTitle}>Welcome, {user?.name}!</Text>
          <Text style={styles.welcomeSubtitle}>
            You are logged in as {user?.role.charAt(0).toUpperCase() + user?.role.slice(1)}
          </Text>
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>Quick Actions</Text>
          <Text style={styles.infoText}>
            • Go to Profile tab to generate your QR code
          </Text>
          <Text style={styles.infoText}>
            • Scan your QR code at the farm entrance
          </Text>
          <Text style={styles.infoText}>
            • Your entry will be logged automatically
          </Text>
        </View>
      </ScrollView>
    );
  }

  // Loading state
  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={styles.loadingText}>Loading farm health data...</Text>
      </View>
    );
  }

  // Error state
  if (error || !complianceData) {
    return (
      <ScrollView 
        style={styles.container} 
        contentContainerStyle={styles.centerContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <AlertCircle size={48} color="#ef4444" />
        <Text style={styles.errorText}>{error || 'No data available'}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={onRefresh}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  const healthStatus = getHealthStatus(complianceData.overall_score);
  const topIssues = (complianceData.areas_requiring_attention || [])
    .filter((issue: any) => issue && issue.severity) // Filter out invalid entries
    .sort((a: any, b: any) => {
      const severityOrder = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
      return (severityOrder[a.severity as keyof typeof severityOrder] ?? 99) - 
             (severityOrder[b.severity as keyof typeof severityOrder] ?? 99);
    })
    .slice(0, 2);

  const topRecommendation = complianceData.recommendations?.[0];
  const recentIncidents = (complianceData.risk_incidents || [])
    .filter((incident: any) => incident && incident.last_incident)
    .sort((a: any, b: any) => {
      const dateA = new Date(a.last_incident).getTime();
      const dateB = new Date(b.last_incident).getTime();
      return dateB - dateA;
    })
    .slice(0, 3);

  const bestAchievement = (complianceData.key_achievements || [])
    .filter((achievement: any) => achievement && achievement.consistency_percentage !== undefined)
    .sort((a: any, b: any) => b.consistency_percentage - a.consistency_percentage)[0];

  // Get max count for category color coding
  const categoryCounts = [
    complianceData.achievements.feed_management?.count || 0,
    complianceData.achievements.sanitation?.count || 0,
    complianceData.achievements.health_management?.count || 0,
    complianceData.achievements.access_control?.count || 0,
    complianceData.achievements.bio_security?.count || 0,
  ];
  const maxCount = Math.max(...categoryCounts, 1);

  return (
    <ScrollView 
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {/* Greeting Card */}
      {user?.name && (
        <Card style={styles.greetingCard}>
          <Text style={styles.greetingText}>Hi {user.name}!</Text>
        </Card>
      )}

      {/* 1. Farm Health Score Card (Hero Widget) */}
      <Card style={styles.healthScoreCard}>
        <Text style={styles.healthScoreLabel}>Farm Health Today</Text>
        <View style={styles.healthScoreRow}>
          <Text style={styles.healthScoreValue}>
            {complianceData.overall_score}/100
          </Text>
          <View style={[styles.gradeBadge, { backgroundColor: getGradeColor(complianceData.grade) }]}>
            <Text style={styles.gradeText}>Grade {complianceData.grade}</Text>
          </View>
        </View>
        <View style={styles.healthStatusRow}>
          <View style={[styles.statusDot, { backgroundColor: healthStatus.color }]} />
          <Text style={[styles.healthStatusText, { color: healthStatus.color }]}>
            {healthStatus.text}
          </Text>
        </View>
        <View style={styles.complianceRow}>
          <Text style={styles.complianceLabel}>Compliance:</Text>
          <Text style={styles.complianceValue}>{complianceData.compliance_rate}%</Text>
        </View>
      </Card>

      {/* Top 3 Contributors */}
      {topIssues.length > 0 && (
        <Card style={styles.contributorsCard}>
          <Text style={styles.contributorsTitle}>Top Contributors</Text>
          {topIssues.slice(0, 3).map((issue: any, index: number) => (
            <View key={index} style={styles.contributorItem}>
              <AlertTriangle size={16} color="#ef4444" />
              <Text style={styles.contributorText}>
                {issue.count || 0} {issue.activity_type ? issue.activity_type.replace(/_/g, ' ') : 'Unknown'} issues ({issue.severity || 'UNKNOWN'})
              </Text>
            </View>
          ))}
        </Card>
      )}

      {/* 2. 5-Category Compliance Snapshot */}
      <Card style={styles.categoryCard}>
        <Text style={styles.sectionTitle}>Compliance Snapshot</Text>
        <View style={styles.categoryGrid}>
          <View style={styles.categoryItem}>
            <Text style={styles.categoryLabel} numberOfLines={1} ellipsizeMode="tail">Feed Mgmt</Text>
            <Text style={[
              styles.categoryValue,
              { color: getCategoryColor(complianceData.achievements.feed_management?.count || 0, maxCount) }
            ]}>
              {complianceData.achievements.feed_management?.count || 0}
            </Text>
          </View>
          <View style={styles.categoryItem}>
            <Text style={styles.categoryLabel} numberOfLines={1} ellipsizeMode="tail">Sanitation</Text>
            <Text style={[
              styles.categoryValue,
              { color: getCategoryColor(complianceData.achievements.sanitation?.count || 0, maxCount) }
            ]}>
              {complianceData.achievements.sanitation?.count || 0}
            </Text>
          </View>
          <View style={styles.categoryItem}>
            <Text style={styles.categoryLabel} numberOfLines={1} ellipsizeMode="tail">Health</Text>
            <Text style={[
              styles.categoryValue,
              { color: getCategoryColor(complianceData.achievements.health_management?.count || 0, maxCount) }
            ]}>
              {complianceData.achievements.health_management?.count || 0}
            </Text>
          </View>
          <View style={styles.categoryItem}>
            <Text style={styles.categoryLabel} numberOfLines={1} ellipsizeMode="tail">Access</Text>
            <Text style={[
              styles.categoryValue,
              { color: getCategoryColor(complianceData.achievements.access_control?.count || 0, maxCount) }
            ]}>
              {complianceData.achievements.access_control?.count || 0}
            </Text>
          </View>
          <View style={styles.categoryItem}>
            <Text style={styles.categoryLabel} numberOfLines={1} ellipsizeMode="tail">Biosecurity</Text>
            <Text style={[
              styles.categoryValue,
              { color: getCategoryColor(complianceData.achievements.bio_security?.count || 0, maxCount) }
            ]}>
              {complianceData.achievements.bio_security?.count || 0}
            </Text>
          </View>
        </View>
      </Card>

      {/* 3. Critical Issues (Top 1-2) */}
      {topIssues.length > 0 && (
        <Card style={styles.issuesCard}>
          <View style={styles.issuesHeader}>
            <AlertTriangle size={20} color="#ef4444" />
            <Text style={styles.sectionTitle}>Critical Issues</Text>
          </View>
          {topIssues.map((issue: any, index: number) => (
            <View key={index} style={styles.issueItem}>
              <View style={[styles.severityBadge, { 
                backgroundColor: issue.severity === 'CRITICAL' ? '#fee2e2' : '#fed7aa' 
              }]}>
                <Text style={[styles.severityText, { 
                  color: issue.severity === 'CRITICAL' ? '#dc2626' : '#f59e0b' 
                }]}>
                  {issue.severity || 'UNKNOWN'}
                </Text>
              </View>
              <Text style={styles.issueText}>
                {issue.activity_type ? issue.activity_type.replace(/_/g, ' ') : 'Unknown'}: {issue.description || 'No description available'}
              </Text>
            </View>
          ))}
        </Card>
      )}

      {/* 4. Recommendations Summary (Top 1) */}
      {topRecommendation && (
        <Card style={styles.recommendationCard}>
          <View style={styles.recommendationHeader}>
            <TrendingUp size={20} color="#2563eb" />
            <Text style={styles.sectionTitle}>Recommendation</Text>
          </View>
          <View style={[styles.priorityBadge, { 
            backgroundColor: topRecommendation.priority === 'URGENT' ? '#fee2e2' : '#dbeafe' 
          }]}>
            <Text style={[styles.priorityText, { 
              color: topRecommendation.priority === 'URGENT' ? '#dc2626' : '#2563eb' 
            }]}>
              {topRecommendation.priority}
            </Text>
          </View>
          <Text style={styles.recommendationTitle}>{topRecommendation.title}</Text>
          <Text style={styles.recommendationDescription} numberOfLines={2}>
            {topRecommendation.description}
          </Text>
          <TouchableOpacity style={styles.viewAllButton}>
            <Text style={styles.viewAllText}>View All</Text>
            <ChevronRight size={16} color="#2563eb" />
          </TouchableOpacity>
        </Card>
      )}

      {/* 5. Timeline Snapshot (Last 3 Events) */}
      {recentIncidents.length > 0 && (
        <Card style={styles.timelineCard}>
          <View style={styles.timelineHeader}>
            <Clock size={20} color="#6b7280" />
            <Text style={styles.sectionTitle}>Recent Activity</Text>
          </View>
          {recentIncidents.map((incident: any, index: number) => (
            <View key={index} style={styles.timelineItem}>
              <View style={styles.timelineDot} />
              <View style={styles.timelineContent}>
                <Text style={styles.timelineText}>
                  {incident.incident_type ? incident.incident_type.replace(/_/g, ' ') : 'Unknown'} - {incident.count || 0} events
                </Text>
                <Text style={styles.timelineDate}>
                  {incident.last_incident ? formatDate(incident.last_incident) : 'N/A'}
                </Text>
              </View>
            </View>
          ))}
        </Card>
      )}

      {/* 6. Streaks / Achievements (Top 1) */}
      {bestAchievement && (
        <Card style={styles.achievementCard}>
          <View style={styles.achievementHeader}>
            <Award size={20} color="#10b981" />
            <Text style={styles.sectionTitle}>Good Practice</Text>
          </View>
          <Text style={styles.achievementText}>
            {bestAchievement.activity_type ? bestAchievement.activity_type.replace(/_/g, ' ') : 'Activity'} streak active ({bestAchievement.streak_days || 0} days)
          </Text>
          <Text style={styles.achievementSubtext}>
            {bestAchievement.consistency_percentage || 0}% consistency
          </Text>
        </Card>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 40,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6b7280',
  },
  errorText: {
    marginTop: 12,
    fontSize: 16,
    color: '#ef4444',
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 16,
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: '#2563eb',
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  // Non-farmer styles
  nonFarmerContent: {
    padding: 20,
    paddingTop: 20,
  },
  welcomeCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 24,
    marginBottom: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  welcomeTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  welcomeSubtitle: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
  },
  infoCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  infoText: {
    fontSize: 14,
    color: '#374151',
    marginBottom: 8,
    lineHeight: 20,
  },
  // Greeting Card
  greetingCard: {
    marginBottom: 16,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#2563eb',
  },
  greetingText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  // Health Score Card
  healthScoreCard: {
    marginBottom: 16,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
  },
  healthScoreLabel: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 8,
    fontWeight: '600',
  },
  healthScoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  healthScoreValue: {
    fontSize: 36,
    fontWeight: '800',
    color: '#111827',
  },
  gradeBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  gradeText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 14,
  },
  healthStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  healthStatusText: {
    fontSize: 16,
    fontWeight: '700',
  },
  complianceRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  complianceLabel: {
    fontSize: 14,
    color: '#6b7280',
    marginRight: 8,
  },
  complianceValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  // Contributors Card
  contributorsCard: {
    marginBottom: 16,
    backgroundColor: '#fef2f2',
  },
  contributorsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  contributorItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  contributorText: {
    fontSize: 14,
    color: '#374151',
    flex: 1,
  },
  // Category Grid
  categoryCard: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
  },
  categoryItem: {
    flex: 1,
    minWidth: '18%',
    maxWidth: '19%',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 4,
    backgroundColor: '#f9fafb',
    borderRadius: 8,
    marginBottom: 8,
  },
  categoryLabel: {
    fontSize: 10,
    color: '#6b7280',
    marginBottom: 4,
    fontWeight: '600',
    textAlign: 'center',
  },
  categoryValue: {
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  // Issues Card
  issuesCard: {
    marginBottom: 16,
    backgroundColor: '#fef2f2',
  },
  issuesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  issueItem: {
    marginBottom: 12,
  },
  severityBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginBottom: 6,
  },
  severityText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  issueText: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  // Recommendation Card
  recommendationCard: {
    marginBottom: 16,
    backgroundColor: '#eff6ff',
  },
  recommendationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  priorityBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginBottom: 8,
  },
  priorityText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  recommendationTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  recommendationDescription: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
    marginBottom: 12,
  },
  viewAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  viewAllText: {
    fontSize: 14,
    color: '#2563eb',
    fontWeight: '600',
    marginRight: 4,
  },
  // Timeline Card
  timelineCard: {
    marginBottom: 16,
  },
  timelineHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  timelineItem: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  timelineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#2563eb',
    marginRight: 12,
    marginTop: 6,
  },
  timelineContent: {
    flex: 1,
  },
  timelineText: {
    fontSize: 14,
    color: '#111827',
    fontWeight: '600',
    marginBottom: 2,
  },
  timelineDate: {
    fontSize: 12,
    color: '#6b7280',
  },
  // Achievement Card
  achievementCard: {
    marginBottom: 16,
    backgroundColor: '#f0fdf4',
  },
  achievementHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  achievementText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  achievementSubtext: {
    fontSize: 14,
    color: '#6b7280',
  },
});
