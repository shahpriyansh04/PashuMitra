import React, { useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Animated,
  Platform,
  Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { RotateCw } from 'lucide-react-native';

export interface FlashCardData {
  id: string;
  question: string;
  answer: string;
  image?: string;
  type?: 'question' | 'image-question';
}

interface FlashCardProps {
  card: FlashCardData;
  isActive: boolean;
  onFlip?: () => void;
}

const { width } = Dimensions.get('window');

export function FlashCard({ card, isActive, onFlip }: FlashCardProps) {
  const [isFlipped, setIsFlipped] = React.useState(false);
  const flipAnim = useRef(new Animated.Value(0)).current;

  // Reset flip when card changes
  useEffect(() => {
    if (!isActive && isFlipped) {
      // Auto-reset when card is no longer active
      Animated.timing(flipAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: false,
      }).start();
      setIsFlipped(false);
    }
  }, [isActive]);

  const handleFlip = () => {
    const toValue = isFlipped ? 0 : 1;
    
    Animated.timing(flipAnim, {
      toValue,
      duration: 500,
      useNativeDriver: false,
    }).start(() => {
      setIsFlipped(!isFlipped);
    });

    onFlip?.();
  };

  // Interpolations for rotation
  const frontRotate = flipAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  const backRotate = flipAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['180deg', '360deg'],
  });

  // Interpolations for opacity (fade out at 0.5, fade in after)
  const frontOpacity = flipAnim.interpolate({
    inputRange: [0, 0.49, 0.5, 1],
    outputRange: [1, 1, 0, 0],
  });

  const backOpacity = flipAnim.interpolate({
    inputRange: [0, 0.49, 0.5, 1],
    outputRange: [0, 0, 1, 1],
  });

  return (
    <View style={styles.cardWrapper}>
      <TouchableOpacity
        onPress={handleFlip}
        activeOpacity={0.85}
        style={styles.cardTouchable}
      >
        {/* Front Side - Question */}
        <Animated.View
          style={[
            styles.card,
            {
              transform: [{ rotateY: frontRotate }],
              opacity: frontOpacity,
            },
          ]}
        >
          <LinearGradient
            colors={['#1e3a8a', '#3b82f6']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.cardGradient}
          >
            <View style={styles.cardContent}>
              {/* Image Section (if exists) */}
              {card.image && (
                <Image
                  source={{ uri: card.image }}
                  style={styles.cardImage}
                  resizeMode="cover"
                />
              )}

              {/* Label Badge */}
              <View style={styles.labelBadgeFront}>
                <Text style={styles.labelBadgeTextWhite}>Question</Text>
              </View>

              {/* Question Text */}
              <Text style={styles.cardTextWhite}>{card.question}</Text>

              {/* Flip Hint */}
              <View style={styles.flipHintFront}>
                <RotateCw size={13} color="#93c5fd" strokeWidth={2.5} />
                <Text style={styles.flipHintTextWhite}>Tap to reveal answer</Text>
              </View>
            </View>
          </LinearGradient>
        </Animated.View>

        {/* Back Side - Answer */}
        <Animated.View
          style={[
            styles.card,
            {
              transform: [{ rotateY: backRotate }],
              opacity: backOpacity,
            },
          ]}
        >
          <LinearGradient
            colors={['#0f766e', '#14b8a6']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.cardGradient}
          >
            <View style={styles.cardContent}>
              <View style={styles.labelBadgeBack}>
                <Text style={styles.labelBadgeTextWhite}>Answer</Text>
              </View>
              <Text style={styles.cardTextWhite}>{card.answer}</Text>
              <View style={styles.flipHintBack}>
                <RotateCw size={13} color="#99f6e4" strokeWidth={2.5} />
                <Text style={styles.flipHintTextWhite}>Tap to flip</Text>
              </View>
            </View>
          </LinearGradient>
        </Animated.View>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  cardWrapper: {
    width: width - 100,
    height: 280,
  },
  cardTouchable: {
    flex: 1,
  },
  card: {
    flex: 1,
    borderRadius: 16,
    overflow: 'hidden',
    position: 'absolute',
    width: '100%',
    height: '100%',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
      },
      android: {
        elevation: 10,
      },
    }),
  } as any,
  cardGradient: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardContent: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  cardImage: {
    width: '100%',
    height: 100,
    borderRadius: 12,
    marginBottom: 8,
  },
  labelBadgeFront: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 6,
    borderLeftWidth: 3,
    borderLeftColor: '#93c5fd',
  },
  labelBadgeBack: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 6,
    borderLeftWidth: 3,
    borderLeftColor: '#99f6e4',
  },
  labelBadgeTextWhite: {
    fontSize: 11,
    fontWeight: '700',
    color: '#f1f5f9',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  cardTextWhite: {
    fontSize: 15,
    fontWeight: '500',
    color: '#f8fafc',
    textAlign: 'center',
    lineHeight: 22,
  },
  flipHintFront: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(147, 197, 253, 0.3)',
  },
  flipHintBack: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(153, 246, 228, 0.3)',
  },
  flipHintTextWhite: {
    fontSize: 12,
    color: '#e0f2fe',
    fontWeight: '500',
  },
  // Legacy styles for compatibility (not used but kept)
  cardFront: {},
  cardBack: {},
  labelBadge: {} as any,
  labelBadgeText: {} as any,
  cardText: {} as any,
  flipHint: {} as any,
  flipHintText: {} as any,
  flipHintTextBack: {} as any,
});
