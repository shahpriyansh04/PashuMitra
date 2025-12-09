import React, { useState, useEffect, useCallback } from "react";
import { View, Text, ActivityIndicator } from "react-native";
import { Timeline } from "@/components/ui/timeline";
import { SharedValue } from "react-native-reanimated";
import { useAuth } from "@/context/AuthContext";
import { API_ENDPOINTS } from "@/lib/config";
import { useFocusEffect } from "@react-navigation/native";

const COLORS = {
  primary: '#2563EB',
  success: '#10B981',
  purple: '#A855F7',
  warning: '#F59E0B',
  danger: '#EF4444',
};

// Map activity types to colors and tags
const getActivityColor = (activityType: string): string => {
  const typeMap: { [key: string]: string } = {
    'feed_check': COLORS.success,
    'morbidity': COLORS.danger,
    'mortality': COLORS.danger,
    'vaccination': COLORS.primary,
    'visitor_entry': COLORS.purple,
    'vehicle_entry': COLORS.purple,
    'sanitation': COLORS.success,
    'water_disinfection': COLORS.success,
    'shed_disinfection': COLORS.success,
    'footbath_disinfection': COLORS.success,
    'egg_production': COLORS.warning,
    'disease_report': COLORS.danger,
    'inventory_log': COLORS.primary,
  };
  return typeMap[activityType] || COLORS.primary;
};

const formatActivityType = (activityType: string): string => {
  return activityType
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

const formatTime = (timestamp: number | string): string => {
  try {
    const date = new Date(timestamp);
    const hours = date.getHours();
    const minutes = date.getMinutes();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours % 12 || 12;
    const displayMinutes = minutes.toString().padStart(2, '0');
    return `${displayHours}:${displayMinutes} ${ampm}`;
  } catch {
    return 'N/A';
  }
};

export default function TimelineDemo({ scrollY }: { scrollY: SharedValue<number> }) {
  const { user } = useAuth();
  const [timelineData, setTimelineData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch activities when component mounts
  const fetchTodayActivities = useCallback(async () => {
    if (!user?.token) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const response = await fetch(API_ENDPOINTS.activity.getToday, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.token}`,
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        throw new Error('Server returned non-JSON response');
      }

      const result = await response.json();

      if (result.success && Array.isArray(result.data)) {
        // Transform API data to timeline format
        const transformedData = result.data.map((activity: any, index: number) => {
          const activityType = activity.activity_type || 'unknown';
          const title = activity.description || formatActivityType(activityType);
          const time = formatTime(activity.created_at || activity.entryDate || Date.now());
          const tag = formatActivityType(activityType);
          const color = getActivityColor(activityType);

          return {
            id: activity._id || activity.id || index + 1,
            title: title.length > 50 ? title.substring(0, 50) + '...' : title,
            time,
            tag,
            color,
          };
        });

        // Sort by time (most recent first, then reverse for timeline display)
        transformedData.sort((a: any, b: any) => {
          const timeA = a.time;
          const timeB = b.time;
          // Simple string comparison for time (works for same day)
          return timeB.localeCompare(timeA);
        });

        setTimelineData(transformedData);
      } else {
        setTimelineData([]);
      }
    } catch (err: any) {
      console.error('Error fetching today activities:', err);
      setError(err.message || 'Failed to load activities');
      setTimelineData([]);
    } finally {
      setLoading(false);
    }
  }, [user?.token]);

  // Fetch activities when component mounts
  useEffect(() => {
    fetchTodayActivities();
  }, [fetchTodayActivities]);

  // Refresh activities whenever the tab is focused
  useFocusEffect(
    useCallback(() => {
      fetchTodayActivities();
    }, [fetchTodayActivities])
  );

  if (loading) {
    return (
      <View style={{ width: '100%', padding: 40, alignItems: 'center' }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={{ marginTop: 12, color: '#64748B', fontSize: 14 }}>
          Loading today's activities...
        </Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={{ width: '100%', padding: 40, alignItems: 'center' }}>
        <Text style={{ color: COLORS.danger, fontSize: 14, textAlign: 'center' }}>
          {error}
        </Text>
      </View>
    );
  }

  if (timelineData.length === 0) {
    return (
      <View style={{ width: '100%', padding: 40, alignItems: 'center' }}>
        <Text style={{ color: '#64748B', fontSize: 14, textAlign: 'center' }}>
          No activities logged today
        </Text>
      </View>
    );
  }

  return (
    <View style={{ width: '100%' }}>
      <Timeline data={timelineData} scrollY={scrollY} />
    </View>
  );
}