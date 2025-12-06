import React from "react";
import { View, Text, Image } from "react-native";
import { Timeline } from "@/components/ui/timeline";
import { SharedValue } from "react-native-reanimated";

const COLORS = {
  primary: '#2563EB',
  success: '#10B981',
  purple: '#A855F7',
};

export default function TimelineDemo({ scrollY }: { scrollY: SharedValue<number> }) {
  const data = [
    {
      id: 1,
      title: 'Morning Inspection',
      time: '08:00 AM',
      tag: 'Routine',
      color: COLORS.primary,
    },
    {
      id: 2,
      title: 'Feed Quality Check',
      time: '05:30 PM',
      tag: 'Quality',
      color: COLORS.success,
    },
    {
      id: 3,
      title: 'Evening Report',
      time: '07:00 PM',
      tag: 'Documentation',
      color: COLORS.purple,
    },
  ];

  return (
    <View style={{ width: '100%' }}>
      <Timeline data={data} scrollY={scrollY} />
    </View>
  );
}