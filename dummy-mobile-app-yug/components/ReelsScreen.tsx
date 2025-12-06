import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Dimensions,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Video, AVPlaybackStatus } from 'expo-av';
import { Reel } from '@/types';
import { Heart, MessageCircle, Share2, MoreHorizontal } from 'lucide-react-native';

interface Props {
  reels: Reel[];
}

const { width, height } = Dimensions.get('window');

export const ReelsScreen: React.FC<Props> = ({ reels }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [likedReels, setLikedReels] = useState<Set<string>>(new Set());
  const [loadingVideos, setLoadingVideos] = useState<Set<string>>(new Set());
  const videoRefs = useRef<{ [key: string]: Video | null }>({});
  const flatListRef = useRef<FlatList>(null);

  const handleLike = (reelId: string) => {
    const newLiked = new Set(likedReels);
    if (newLiked.has(reelId)) {
      newLiked.delete(reelId);
    } else {
      newLiked.add(reelId);
    }
    setLikedReels(newLiked);
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'Biosecurity':
        return '#ef4444';
      case 'Health':
        return '#ec4899';
      case 'Nutrition':
        return '#f59e0b';
      case 'Management':
        return '#8b5cf6';
      case 'Tips':
        return '#06b6d4';
      default:
        return '#6b7280';
    }
  };

  const handleViewableItemsChanged = useRef(({ viewableItems }: any) => {
    if (viewableItems.length > 0) {
      const newIndex = viewableItems[0].index;
      setCurrentIndex(newIndex);

      // Pause all videos
      Object.keys(videoRefs.current).forEach((key) => {
        if (videoRefs.current[key]) {
          videoRefs.current[key]?.pauseAsync();
        }
      });

      // Play current video
      const currentReel = reels[newIndex];
      if (currentReel && videoRefs.current[currentReel.id]) {
        setTimeout(() => {
          videoRefs.current[currentReel.id]?.playAsync();
        }, 300);
      }
    }
  }).current;

  const handleVideoLoad = (reelId: string) => {
    setLoadingVideos((prev) => {
      const newSet = new Set(prev);
      newSet.delete(reelId);
      return newSet;
    });
  };

  const handleVideoLoadStart = (reelId: string) => {
    setLoadingVideos((prev) => new Set(prev).add(reelId));
  };

  const renderReel = ({ item }: { item: Reel; index: number }) => {
    const isLiked = likedReels.has(item.id);
    const isLoading = loadingVideos.has(item.id);

    return (
      <View style={styles.reelContainer}>
        {/* Video Background - Full Screen */}
        <Video
          ref={(ref) => {
            videoRefs.current[item.id] = ref;
          }}
          source={typeof item.videoUrl === 'string' ? { uri: item.videoUrl } : item.videoUrl}
          rate={1.0}
          volume={1.0}
          isMuted={false}
          resizeMode={'cover' as any}
          shouldPlay={currentIndex === reels.indexOf(item)}
          isLooping
          style={styles.video}
          onLoad={() => handleVideoLoad(item.id)}
          onLoadStart={() => handleVideoLoadStart(item.id)}
          progressUpdateIntervalMillis={500}
        />

        {/* Dark Overlay */}
        <View style={styles.overlay} />

        {/* Loading Indicator */}
        {isLoading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#ffffff" />
          </View>
        )}

        {/* Top Info */}
        <View style={styles.topInfo}>
          <Text style={styles.infoText}>For You</Text>
          <View style={styles.followIndicator} />
        </View>

        {/* Progress Indicators */}
        <View style={styles.progressBar}>
          {reels.map((_, index) => (
            <View
              key={index}
              style={[
                styles.progressSegment,
                index === currentIndex && styles.progressSegmentActive,
              ]}
            />
          ))}
        </View>

        {/* Bottom Content */}
        <View style={styles.bottomContent}>
          <View style={styles.contentLeft}>
            {/* Creator Info */}
            <View style={styles.creatorRow}>
              <View style={styles.creatorAvatar}>
                <Text style={styles.avatarEmoji}>👤</Text>
              </View>
              <View style={styles.creatorInfo}>
                <Text style={styles.creatorName}>{item.creator}</Text>
                <Text style={styles.creatorHandle}>Content Creator</Text>
              </View>
              <TouchableOpacity style={styles.followButton}>
                <Text style={styles.followText}>Follow</Text>
              </TouchableOpacity>
            </View>

            {/* Reel Title */}
            <Text style={styles.reelTitle} numberOfLines={2}>
              {item.title}
            </Text>

            {/* Category Badge */}
            <View style={styles.badgeRow}>
              <View
                style={[
                  styles.badge,
                  { backgroundColor: getCategoryColor(item.category) },
                ]}
              >
                <Text style={styles.badgeText}>{item.category}</Text>
              </View>
              <Text style={styles.duration}>{item.duration}s</Text>
            </View>
          </View>

          {/* Right Side Actions */}
          <View style={styles.actionsColumn}>
            {/* Like */}
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => handleLike(item.id)}
              activeOpacity={0.8}
            >
              <Heart
                size={32}
                color={isLiked ? '#ef4444' : '#ffffff'}
                fill={isLiked ? '#ef4444' : 'none'}
                strokeWidth={2}
              />
              <Text style={styles.actionNumber}>
                {item.likes > 999
                  ? (item.likes / 1000).toFixed(1) + 'K'
                  : item.likes}
              </Text>
            </TouchableOpacity>

            {/* Comment */}
            <TouchableOpacity style={styles.actionBtn} activeOpacity={0.8}>
              <MessageCircle size={32} color="#ffffff" strokeWidth={2} />
              <Text style={styles.actionNumber}>12</Text>
            </TouchableOpacity>

            {/* Share */}
            <TouchableOpacity style={styles.actionBtn} activeOpacity={0.8}>
              <Share2 size={32} color="#ffffff" strokeWidth={2} />
              <Text style={styles.actionNumber}>Share</Text>
            </TouchableOpacity>

            {/* More */}
            <TouchableOpacity style={styles.actionBtn} activeOpacity={0.8}>
              <MoreHorizontal size={32} color="#ffffff" strokeWidth={2} />
            </TouchableOpacity>

            {/* Sound Icon */}
            <View style={styles.soundIcon}>
              <Text style={styles.soundText}>🔊</Text>
            </View>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <FlatList
        ref={flatListRef}
        data={reels}
        renderItem={renderReel}
        keyExtractor={(item) => item.id}
        pagingEnabled
        scrollEventThrottle={16}
        onViewableItemsChanged={handleViewableItemsChanged}
        viewabilityConfig={{
          itemVisiblePercentThreshold: 50,
        }}
        showsVerticalScrollIndicator={false}
        snapToAlignment="center"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  reelContainer: {
    width: width,
    height: height,
    position: 'relative',
  },
  video: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
  },
  loadingContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  topInfo: {
    position: 'absolute',
    top: 16,
    left: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    zIndex: 10,
  },
  infoText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },
  followIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#2563eb',
  },
  progressBar: {
    position: 'absolute',
    top: 8,
    right: 16,
    flexDirection: 'row',
    gap: 3,
    zIndex: 10,
  },
  progressSegment: {
    height: 2,
    width: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    borderRadius: 1,
  },
  progressSegmentActive: {
    backgroundColor: '#ffffff',
  },
  bottomContent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 300,
    paddingHorizontal: 12,
    paddingVertical: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 5,
  },
  contentLeft: {
    flex: 1,
    justifyContent: 'flex-end',
    marginRight: 12,
  },
  creatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  creatorAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  avatarEmoji: {
    fontSize: 18,
  },
  creatorInfo: {
    flex: 1,
  },
  creatorName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },
  creatorHandle: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 2,
  },
  followButton: {
    backgroundColor: '#2563eb',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  followText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ffffff',
  },
  reelTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 8,
    lineHeight: 22,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  badge: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#ffffff',
  },
  duration: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.8)',
  },
  actionsColumn: {
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 12,
    paddingBottom: 12,
  },
  actionBtn: {
    alignItems: 'center',
    gap: 4,
  },
  actionNumber: {
    fontSize: 11,
    fontWeight: '700',
    color: '#ffffff',
  },
  soundIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
  },
  soundText: {
    fontSize: 18,
  },
});
