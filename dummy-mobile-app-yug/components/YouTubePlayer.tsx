import React, { useRef } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  ActivityIndicator,
  Text,
} from 'react-native';
import YoutubeIframe from 'react-native-youtube-iframe';
import { Play } from 'lucide-react-native';

interface YouTubePlayerProps {
  videoId: string;
  title?: string;
  description?: string;
}

const { width } = Dimensions.get('window');

// Video metadata - you can expand this with more videos
const videoMetadata: Record<string, { title: string; description: string }> = {
  dQw4w9WgXcQ: {
    title: 'Essential Biosecurity Training',
    description: 'Learn critical biosecurity compliance protocols, farm safety standards, and health management best practices for livestock farming operations.',
  },
};

export function YouTubePlayer({ videoId, title, description }: YouTubePlayerProps) {
  const [isLoading, setIsLoading] = React.useState(true);
  const [isPlaying, setIsPlaying] = React.useState(false);
  const playerRef = useRef(null);

  // Get metadata from videoId if not provided
  const metadata = videoMetadata[videoId] || {
    title: title || 'Educational Video',
    description: description || 'Watch this educational video to learn more.',
  };

  const handleStateChange = (state: string) => {
    if (state === 'playing') {
      setIsPlaying(true);
      setIsLoading(false);
    } else if (state === 'paused' || state === 'ended') {
      setIsPlaying(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Video Player Container */}
      <View style={styles.playerWrapper}>
        {isLoading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#2563eb" />
            <Text style={styles.loadingText}>Loading video...</Text>
          </View>
        )}
        <YoutubeIframe
          ref={playerRef}
          height={220}
          play={false}
          videoId={videoId}
          onChangeState={handleStateChange}
          onError={(error: any) => {
            console.log('YouTube Player Error:', error);
            setIsLoading(false);
          }}
          onReady={() => setIsLoading(false)}
        />
      </View>

      {/* Video Info Card */}
      <View style={styles.infoCard}>
        {/* Title Section */}
        <View style={styles.titleSection}>
          <View style={styles.playIconBadge}>
            <Play size={16} color="#ffffff" fill="#ffffff" />
          </View>
          <Text style={styles.videoTitle} numberOfLines={2}>
            {metadata.title}
          </Text>
        </View>

        {/* Description Section */}
        <Text style={styles.description} numberOfLines={3}>
          {metadata.description}
        </Text>

        {/* Meta Info */}
        <View style={styles.metaContainer}>
          <View style={styles.metaBadge}>
            <Text style={styles.metaText}>📚 Educational Content</Text>
          </View>
          <View style={styles.metaBadge}>
            <Text style={styles.metaText}>⏱️ ~12 min</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 24,
  },
  playerWrapper: {
    width: width - 32,
    height: 220,
    backgroundColor: '#000',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 0,
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
    zIndex: 10,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#ffffff',
    fontWeight: '500',
  },
  infoCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    marginTop: -12,
    marginHorizontal: 0,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  titleSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  playIconBadge: {
    backgroundColor: '#2563eb',
    borderRadius: 8,
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  videoTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    flex: 1,
    lineHeight: 22,
  },
  description: {
    fontSize: 13,
    color: '#4b5563',
    lineHeight: 18,
    marginBottom: 12,
    fontWeight: '400',
  },
  metaContainer: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  metaBadge: {
    backgroundColor: '#f0f4ff',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#dfe7f3',
  },
  metaText: {
    fontSize: 12,
    color: '#2563eb',
    fontWeight: '600',
  },
});
