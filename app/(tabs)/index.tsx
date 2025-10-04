import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions } from 'react-native';
import { useAuth } from '@/context/AuthContext';
import { Card } from '@/components/Card';
import { mockAnimals, mockSensorReadings, mockAlerts, mockVisitorLogs, mockDailyTasks, mockWeatherData } from '@/data/mockData';
import { TriangleAlert as AlertTriangle, ThermometerSun, Droplets, CloudRain, Activity, CircleCheck as CheckCircle2, Circle } from 'lucide-react-native';

const { width } = Dimensions.get('window');

export default function DashboardScreen() {
  const { user, farmDetails } = useAuth();
  const [selectedAnimalId, setSelectedAnimalId] = useState<string | null>(null);

  const totalAnimals = farmDetails?.poultryFlockSize || farmDetails?.pigHerdSize || 0;
  const unreadAlerts = mockAlerts.filter((a) => !a.isRead);
  const todayTasks = mockDailyTasks;
  const completedTasks = todayTasks.filter((t) => t.isCompleted).length;
  const latestWeather = mockWeatherData[mockWeatherData.length - 1];

  const getHealthStatusColor = (reading: typeof mockSensorReadings[0]) => {
    if (reading.bodyTemperature > 42 || reading.bodyTemperature < 38) return '#ef4444';
    if (reading.activityIndex === 'Inactive' || reading.activityIndex === 'Low') return '#f59e0b';
    return '#10b981';
  };

  const getActivityIndexColor = (index: string) => {
    switch (index) {
      case 'High':
        return '#10b981';
      case 'Low':
        return '#f59e0b';
      case 'Restless':
        return '#f97316';
      case 'Inactive':
        return '#ef4444';
      default:
        return '#6b7280';
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <Card style={styles.summaryCard}>
        <Text style={styles.welcomeText}>Welcome, {user?.name}</Text>
        <Text style={styles.farmLocation}>{user?.pincode} • {farmDetails?.species.join(', ')}</Text>

        <View style={styles.summaryGrid}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>{totalAnimals}</Text>
            <Text style={styles.summaryLabel}>Total Animals</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>{mockAnimals.length}</Text>
            <Text style={styles.summaryLabel}>Monitored</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>{unreadAlerts.length}</Text>
            <Text style={styles.summaryLabel}>Active Alerts</Text>
          </View>
        </View>
      </Card>

      <Card style={styles.weatherCard}>
        <Text style={styles.sectionTitle}>Weather Conditions</Text>
        <View style={styles.weatherGrid}>
          <View style={styles.weatherItem}>
            <ThermometerSun size={32} color="#f59e0b" />
            <Text style={styles.weatherValue}>{latestWeather.temperature}°C</Text>
            <Text style={styles.weatherLabel}>Temperature</Text>
          </View>
          <View style={styles.weatherItem}>
            <Droplets size={32} color="#3b82f6" />
            <Text style={styles.weatherValue}>{latestWeather.humidity}%</Text>
            <Text style={styles.weatherLabel}>Humidity</Text>
          </View>
          <View style={styles.weatherItem}>
            <CloudRain size={32} color="#06b6d4" />
            <Text style={styles.weatherValue}>{latestWeather.rainfall}mm</Text>
            <Text style={styles.weatherLabel}>Rainfall</Text>
          </View>
        </View>
      </Card>

      {unreadAlerts.length > 0 && (
        <Card style={styles.alertsCard}>
          <View style={styles.alertsHeader}>
            <AlertTriangle size={24} color="#ef4444" />
            <Text style={styles.sectionTitle}>Active Alerts ({unreadAlerts.length})</Text>
          </View>
          {unreadAlerts.map((alert) => (
            <View key={alert.id} style={[styles.alertItem, styles[`alert${alert.severity}`]]}>
              <View style={styles.alertContent}>
                <Text style={styles.alertTitle}>{alert.title}</Text>
                <Text style={styles.alertMessage}>{alert.message}</Text>
                <Text style={styles.alertTime}>
                  {new Date(alert.createdAt).toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </Text>
              </View>
            </View>
          ))}
        </Card>
      )}

      <Card style={styles.animalsCard}>
        <Text style={styles.sectionTitle}>IoT Sensor Analytics</Text>
        <Text style={styles.sectionSubtitle}>Real-time animal health monitoring</Text>

        {mockAnimals.map((animal) => {
          const reading = mockSensorReadings.find((r) => r.animalId === animal.id);
          if (!reading) return null;

          const statusColor = getHealthStatusColor(reading);
          const isExpanded = selectedAnimalId === animal.id;

          return (
            <TouchableOpacity
              key={animal.id}
              style={[styles.animalCard, { borderLeftColor: statusColor }]}
              onPress={() => setSelectedAnimalId(isExpanded ? null : animal.id)}
            >
              <View style={styles.animalHeader}>
                <View>
                  <Text style={styles.animalTag}>Ear Tag: {animal.earTagCode}</Text>
                  <Text style={styles.animalInfo}>
                    {animal.breed} • {animal.ageGroup}
                  </Text>
                </View>
                <View style={[styles.statusIndicator, { backgroundColor: statusColor }]} />
              </View>

              {isExpanded && (
                <View style={styles.vitalsList}>
                  <View style={styles.vitalItem}>
                    <Text style={styles.vitalLabel}>Body Temperature</Text>
                    <Text
                      style={[
                        styles.vitalValue,
                        { color: reading.bodyTemperature > 42 || reading.bodyTemperature < 38 ? '#ef4444' : '#10b981' },
                      ]}
                    >
                      {reading.bodyTemperature}°C
                    </Text>
                  </View>

                  <View style={styles.vitalItem}>
                    <Text style={styles.vitalLabel}>Heart Rate</Text>
                    <Text style={styles.vitalValue}>{reading.heartRate} BPM</Text>
                  </View>

                  <View style={styles.vitalItem}>
                    <Text style={styles.vitalLabel}>Activity Steps</Text>
                    <Text style={styles.vitalValue}>{reading.activitySteps}</Text>
                  </View>

                  <View style={styles.vitalItem}>
                    <Text style={styles.vitalLabel}>Resting Duration</Text>
                    <Text style={styles.vitalValue}>{reading.restingDuration} min</Text>
                  </View>

                  <View style={styles.vitalItem}>
                    <Text style={styles.vitalLabel}>Activity Index</Text>
                    <View style={[styles.activityBadge, { backgroundColor: getActivityIndexColor(reading.activityIndex) }]}>
                      <Text style={styles.activityText}>{reading.activityIndex}</Text>
                    </View>
                  </View>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </Card>

      <Card style={styles.visitorsCard}>
        <Text style={styles.sectionTitle}>CCTV & Visitor Logs</Text>
        <Text style={styles.sectionSubtitle}>Recent farm activity</Text>

        {mockVisitorLogs.slice(0, 3).map((log) => (
          <View key={log.id} style={styles.visitorItem}>
            <View style={styles.visitorIcon}>
              <Activity size={20} color="#2563eb" />
            </View>
            <View style={styles.visitorContent}>
              <Text style={styles.visitorName}>
                {log.visitorName || 'Unknown'} {log.vehicleNumber && `(${log.vehicleNumber})`}
              </Text>
              <Text style={styles.visitorPurpose}>{log.purpose}</Text>
              <Text style={styles.visitorTime}>
                {new Date(log.entryTime).toLocaleString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </Text>
            </View>
            {log.qrCodeScanned && (
              <View style={styles.qrBadge}>
                <Text style={styles.qrText}>QR</Text>
              </View>
            )}
          </View>
        ))}
      </Card>

      <Card style={styles.tasksCard}>
        <View style={styles.tasksHeader}>
          <Text style={styles.sectionTitle}>Tasks for Today</Text>
          <Text style={styles.tasksProgress}>
            {completedTasks}/{todayTasks.length}
          </Text>
        </View>

        {todayTasks.map((task) => (
          <TouchableOpacity key={task.id} style={styles.taskItem}>
            {task.isCompleted ? (
              <CheckCircle2 size={24} color="#10b981" />
            ) : (
              <Circle size={24} color="#d1d5db" />
            )}
            <View style={styles.taskContent}>
              <Text style={[styles.taskTitle, task.isCompleted && styles.taskTitleCompleted]}>
                {task.taskTitle}
              </Text>
              {task.taskDescription && (
                <Text style={styles.taskDescription}>{task.taskDescription}</Text>
              )}
            </View>
          </TouchableOpacity>
        ))}
      </Card>

      <Card style={styles.suggestionsCard}>
        <Text style={styles.sectionTitle}>Smart Suggestions</Text>
        <View style={styles.suggestionItem}>
          <Text style={styles.suggestionText}>
            Two birds show reduced motion. Recommend checking feed area for crowding.
          </Text>
        </View>
        <View style={styles.suggestionItem}>
          <Text style={styles.suggestionText}>
            Temperature rising above 28°C. Consider activating cooling systems in sheds.
          </Text>
        </View>
      </Card>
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
  summaryCard: {
    marginBottom: 16,
  },
  welcomeText: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  farmLocation: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 16,
  },
  summaryGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryItem: {
    alignItems: 'center',
  },
  summaryValue: {
    fontSize: 32,
    fontWeight: '700',
    color: '#2563eb',
  },
  summaryLabel: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 4,
  },
  weatherCard: {
    marginBottom: 16,
  },
  weatherGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  weatherItem: {
    alignItems: 'center',
    flex: 1,
  },
  weatherValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginTop: 8,
  },
  weatherLabel: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 4,
    marginBottom: 12,
  },
  alertsCard: {
    marginBottom: 16,
    backgroundColor: '#fef2f2',
  },
  alertsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  alertItem: {
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 4,
    marginBottom: 8,
  },
  alertCritical: {
    backgroundColor: '#fee2e2',
    borderLeftColor: '#ef4444',
  },
  alertHigh: {
    backgroundColor: '#fed7aa',
    borderLeftColor: '#f59e0b',
  },
  alertMedium: {
    backgroundColor: '#fef3c7',
    borderLeftColor: '#eab308',
  },
  alertLow: {
    backgroundColor: '#dbeafe',
    borderLeftColor: '#3b82f6',
  },
  alertContent: {},
  alertTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  alertMessage: {
    fontSize: 13,
    color: '#374151',
    marginBottom: 4,
  },
  alertTime: {
    fontSize: 11,
    color: '#6b7280',
  },
  animalsCard: {
    marginBottom: 16,
  },
  animalCard: {
    backgroundColor: '#f9fafb',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    borderLeftWidth: 4,
  },
  animalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  animalTag: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  animalInfo: {
    fontSize: 13,
    color: '#6b7280',
    marginTop: 2,
  },
  statusIndicator: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  vitalsList: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  vitalItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  vitalLabel: {
    fontSize: 14,
    color: '#6b7280',
  },
  vitalValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
  activityBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  activityText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ffffff',
  },
  visitorsCard: {
    marginBottom: 16,
  },
  visitorItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    backgroundColor: '#f9fafb',
    borderRadius: 8,
    marginBottom: 8,
  },
  visitorIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#dbeafe',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  visitorContent: {
    flex: 1,
  },
  visitorName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  visitorPurpose: {
    fontSize: 13,
    color: '#6b7280',
    marginTop: 2,
  },
  visitorTime: {
    fontSize: 12,
    color: '#9ca3af',
    marginTop: 4,
  },
  qrBadge: {
    backgroundColor: '#10b981',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  qrText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#ffffff',
  },
  tasksCard: {
    marginBottom: 16,
  },
  tasksHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  tasksProgress: {
    fontSize: 16,
    fontWeight: '700',
    color: '#10b981',
  },
  taskItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    backgroundColor: '#f9fafb',
    borderRadius: 8,
    marginBottom: 8,
  },
  taskContent: {
    flex: 1,
    marginLeft: 12,
  },
  taskTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  taskTitleCompleted: {
    textDecorationLine: 'line-through',
    color: '#9ca3af',
  },
  taskDescription: {
    fontSize: 13,
    color: '#6b7280',
    marginTop: 2,
  },
  suggestionsCard: {
    marginBottom: 16,
    backgroundColor: '#eff6ff',
  },
  suggestionItem: {
    padding: 12,
    backgroundColor: '#dbeafe',
    borderRadius: 8,
    marginBottom: 8,
  },
  suggestionText: {
    fontSize: 13,
    color: '#1e40af',
    lineHeight: 18,
  },
});
