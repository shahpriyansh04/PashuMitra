import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { Card } from '@/components/Card';
import { mockAlerts } from '@/data/mockData';
import { TriangleAlert as AlertTriangle, ArrowLeft, Clock, CheckCircle2 } from 'lucide-react-native';

export default function NotificationsScreen() {
  const [alerts, setAlerts] = useState(mockAlerts);

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'Critical':
        return '#ef4444';
      case 'High':
        return '#f59e0b';
      case 'Medium':
        return '#eab308';
      case 'Low':
        return '#3b82f6';
      default:
        return '#6b7280';
    }
  };

  const getSeverityBackground = (severity: string) => {
    switch (severity) {
      case 'Critical':
        return '#fee2e2';
      case 'High':
        return '#fed7aa';
      case 'Medium':
        return '#fef3c7';
      case 'Low':
        return '#dbeafe';
      default:
        return '#f3f4f6';
    }
  };

  const markAsRead = (alertId: string) => {
    setAlerts(prevAlerts =>
      prevAlerts.map(alert =>
        alert.id === alertId ? { ...alert, isRead: true } : alert
      )
    );
  };

  const markAllAsRead = () => {
    setAlerts(prevAlerts =>
      prevAlerts.map(alert => ({ ...alert, isRead: true }))
    );
  };

  const unreadCount = alerts.filter(alert => !alert.isRead).length;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ArrowLeft size={24} color="#ffffff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Notifications</Text>
        <TouchableOpacity onPress={markAllAsRead} style={styles.markAllButton}>
          <CheckCircle2 size={24} color="#ffffff" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        {unreadCount > 0 && (
          <Card style={styles.summaryCard}>
            <Text style={styles.summaryText}>
              You have {unreadCount} unread {unreadCount === 1 ? 'alert' : 'alerts'}
            </Text>
          </Card>
        )}

        {alerts.map((alert) => (
          <TouchableOpacity
            key={alert.id}
            onPress={() => markAsRead(alert.id)}
            style={[
              styles.alertCard,
              {
                backgroundColor: getSeverityBackground(alert.severity),
                borderLeftColor: getSeverityColor(alert.severity),
              },
              !alert.isRead && styles.unreadAlert
            ]}
          >
            <View style={styles.alertHeader}>
              <View style={styles.alertTitleRow}>
                <AlertTriangle size={20} color={getSeverityColor(alert.severity)} />
                <Text style={[styles.alertTitle, !alert.isRead && styles.unreadTitle]}>
                  {alert.title}
                </Text>
                {!alert.isRead && <View style={styles.unreadDot} />}
              </View>
              <Text style={[styles.severityBadge, { color: getSeverityColor(alert.severity) }]}>
                {alert.severity.toUpperCase()}
              </Text>
            </View>

            <Text style={styles.alertMessage}>{alert.message}</Text>

            <View style={styles.alertFooter}>
              <View style={styles.alertMeta}>
                <Clock size={14} color="#6b7280" />
                <Text style={styles.alertTime}>
                  {new Date(alert.createdAt).toLocaleString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </Text>
              </View>
              <Text style={styles.alertType}>{alert.alertType}</Text>
            </View>
          </TouchableOpacity>
        ))}

        {alerts.length === 0 && (
          <Card style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No Notifications</Text>
            <Text style={styles.emptyMessage}>
              You're all caught up! New alerts will appear here.
            </Text>
          </Card>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#2563eb',
    paddingTop: 50,
    paddingBottom: 16,
    paddingHorizontal: 16,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#ffffff',
    flex: 1,
    textAlign: 'center',
  },
  markAllButton: {
    padding: 8,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
  },
  summaryCard: {
    marginBottom: 16,
    backgroundColor: '#eff6ff',
  },
  summaryText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e40af',
    textAlign: 'center',
  },
  alertCard: {
    marginBottom: 12,
    padding: 16,
    borderRadius: 12,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  unreadAlert: {
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  alertHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  alertTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 8,
  },
  alertTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    flex: 1,
  },
  unreadTitle: {
    fontWeight: '700',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ef4444',
  },
  severityBadge: {
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  alertMessage: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
    marginBottom: 12,
  },
  alertFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  alertMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  alertTime: {
    fontSize: 12,
    color: '#6b7280',
  },
  alertType: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
    backgroundColor: '#ffffff',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  emptyMessage: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
  },
});