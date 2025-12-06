import React, { useState } from "react";
import { View, Text } from "react-native";
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  SharedValue,
  interpolate,
  Extrapolate,
} from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { ChevronRight } from "lucide-react-native";

const COLORS = {
  background: '#F8FAFC',
  surface: '#FFFFFF',
  primary: '#2563EB',
  purple: '#A855F7',
  success: '#10B981',
  textMain: '#0F172A',
  textSub: '#64748B',
  border: '#E2E8F0',
};

const DOT_SIZE = 14;
const DOT_CONTAINER_SIZE = 40;
const LEFT_COLUMN_WIDTH = 80;
const LINE_WIDTH = 2;
const ITEM_SPACING = 80;

interface TimelineEntry {
  id: number;
  title: string;
  time: string;
  tag: string;
  color: string;
}

export const Timeline = ({ 
  data, 
  scrollY 
}: { 
  data: TimelineEntry[], 
  scrollY: SharedValue<number> 
}) => {
  const [timelineHeight, setTimelineHeight] = useState(1000); // Default height

  // Simple beam calculation - just use scrollY directly
  const beamHeight = useDerivedValue(() => {
    'worklet';
    
    // The beam should start at 0 and grow to timeline height as we scroll
    // Since timeline is inside ScrollView, we can use scrollY directly
    // It will start growing once we've scrolled a bit
    const startGrowingAt = 200; // Start beam when scrolled 200px
    const scrollProgress = scrollY.value - startGrowingAt;
    
    return Math.min(Math.max(scrollProgress, 0), timelineHeight);
  });

  const beamStyle = useAnimatedStyle(() => {
    return {
      height: beamHeight.value,
    };
  });

  // Dot animation based on position
  const getDotStyle = (index: number) => {
    return useAnimatedStyle(() => {
      'worklet';
      
      // Calculate expected Y position of this dot
      const dotY = 40 + (index * ITEM_SPACING);
      const isActive = beamHeight.value >= dotY;
      
      return {
        backgroundColor: isActive ? COLORS.primary : COLORS.border,
        borderColor: isActive ? COLORS.primary : '#CBD5E1',
        transform: [{ scale: isActive ? 1.2 : 1 }],
      };
    });
  };

  return (
    <View 
      style={{
        width: '100%',
        backgroundColor: COLORS.background,
        paddingHorizontal: 24,
      }}
      onLayout={(e) => {
        setTimelineHeight(e.nativeEvent.layout.height);
      }}
    >
      <View style={{ position: 'relative', paddingBottom: 80 }}>
        
        {/* VERTICAL LINE */}
        <View style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: LEFT_COLUMN_WIDTH / 2 - LINE_WIDTH / 2,
          width: LINE_WIDTH,
          overflow: 'hidden',
          backgroundColor: COLORS.border,
          zIndex: 1,
        }}>
          {/* Animated gradient beam */}
          <Animated.View style={[{ width: '100%' }, beamStyle]}>
            <LinearGradient
              colors={[COLORS.primary, COLORS.purple, 'transparent']}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              style={{ flex: 1, width: '100%' }}
            />
          </Animated.View>
        </View>

        {/* DEBUG: Show beam height */}
        {/* <Animated.View style={useAnimatedStyle(() => ({
          position: 'absolute',
          top: 10,
          left: 10,
          backgroundColor: 'rgba(0,0,0,0.7)',
          padding: 8,
          borderRadius: 8,
          zIndex: 999,
        }))}>
          <Animated.Text style={useAnimatedStyle(() => ({
            color: 'white',
            fontSize: 10,
          }))}>
            Scroll: {Math.round(scrollY.value)}
          </Animated.Text>
          <Animated.Text style={useAnimatedStyle(() => ({
            color: 'white',
            fontSize: 10,
          }))}>
            Beam: {Math.round(beamHeight.value)}
          </Animated.Text>
        </Animated.View> */}

        {/* TIMELINE ITEMS */}
        {data.map((item, index) => (
          <View 
            key={item.id}
            style={{
              flexDirection: 'row',
              marginTop: index === 0 ? 40 : ITEM_SPACING,
              gap: 16,
              zIndex: 2,
            }}
          >
            {/* LEFT: Dot + Time */}
            <View style={{
              width: LEFT_COLUMN_WIDTH,
              alignItems: 'center',
            }}>
              <View style={{
                width: DOT_CONTAINER_SIZE,
                height: DOT_CONTAINER_SIZE,
                backgroundColor: COLORS.surface,
                borderRadius: DOT_CONTAINER_SIZE / 2,
                justifyContent: 'center',
                alignItems: 'center',
                shadowColor: "#64748B",
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 4,
                elevation: 2,
                marginBottom: 8,
              }}>
                <Animated.View style={[
                  {
                    width: DOT_SIZE,
                    height: DOT_SIZE,
                    borderRadius: DOT_SIZE / 2,
                    borderWidth: 2,
                  },
                  getDotStyle(index)
                ]} />
              </View>
              
              <Text style={{
                fontSize: 12,
                fontWeight: '600',
                color: COLORS.textSub,
                textAlign: 'center',
              }}>
                {item.time}
              </Text>
            </View>

            {/* RIGHT: Content Card */}
            <View style={{ flex: 1 }}>
              <View style={{
                backgroundColor: COLORS.surface,
                borderRadius: 24,
                padding: 20,
                minHeight: 100,
                shadowColor: "#64748B",
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.08,
                shadowRadius: 24,
                elevation: 4,
                borderWidth: 1,
                borderColor: '#F1F5F9',
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}>
                <View style={{ flex: 1 }}>
                  <Text style={{
                    fontSize: 16,
                    fontWeight: '600',
                    color: COLORS.textMain,
                    marginBottom: 8,
                  }}>
                    {item.title}
                  </Text>
                  <View style={{
                    alignSelf: 'flex-start',
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: 8,
                    backgroundColor: item.color + '15',
                  }}>
                    <Text style={{
                      fontSize: 11,
                      fontWeight: '700',
                      color: item.color,
                    }}>
                      {item.tag}
                    </Text>
                  </View>
                </View>
                <ChevronRight size={20} color={COLORS.border} />
              </View>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
};

// Demo component with built-in test
export default function TimelineDemo({ scrollY }: { scrollY: any }) {
  // Test if scrollY is actually a SharedValue
  React.useEffect(() => {
    console.log('TimelineDemo mounted, scrollY:', scrollY);
    console.log('Is scrollY a SharedValue?', scrollY && 'value' in scrollY);
  }, []);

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