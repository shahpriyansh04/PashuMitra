import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Linking,
  Alert,
} from 'react-native';
import { VideoPlaylist } from '@/types';
import { Play, Volume2, Clock } from 'lucide-react-native';

interface Props {
  playlist: VideoPlaylist;
}

export const VideoPlaylistCard: React.FC<Props> = ({ playlist }) => {
  const handlePlaylist = () => {
    if (playlist.playlistUrl) {
      Linking.openURL(playlist.playlistUrl).catch(() => {
        Alert.alert('Error', 'Unable to open YouTube playlist');
      });
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'Biosecurity':
        return '#ef4444';
      case 'Poultry':
        return '#f59e0b';
      case 'Pig':
        return '#ec4899';
      case 'General':
        return '#2563eb';
      default:
        return '#6b7280';
    }
  };

  const getLanguageBadgeColor = (language: string) => {
    return language === 'English' ? '#dbeafe' : '#fed7aa';
  };

  const getLanguageBadgeTextColor = (language: string) => {
    return language === 'English' ? '#1e40af' : '#92400e';
  };

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={handlePlaylist}
      style={styles.card}
    >
      {/* Gradient Background with Emoji */}
      <View
        style={[
          styles.cardHeader,
          { backgroundColor: getCategoryColor(playlist.category) },
        ]}
      >
        <View style={styles.emojiContainer}>
          <Text style={styles.emoji}>{playlist.thumbnailEmoji}</Text>
        </View>
        <View style={styles.playButtonOverlay}>
          <Play size={28} color="#ffffff" fill="#ffffff" />
        </View>
      </View>

      {/* Content */}
      <View style={styles.cardContent}>
        {/* Title */}
        <Text style={styles.title}>{playlist.title}</Text>

        {/* Description */}
        <Text style={styles.description}>{playlist.description}</Text>

        {/* Language & Category Badge */}
        <View style={styles.badgesContainer}>
          <View
            style={[
              styles.badge,
              {
                backgroundColor: getLanguageBadgeColor(playlist.language),
              },
            ]}
          >
            <Text
              style={[
                styles.badgeText,
                { color: getLanguageBadgeTextColor(playlist.language) },
              ]}
            >
              {playlist.language === 'English' ? '🌐' : '🇮🇳'} {playlist.language}
            </Text>
          </View>
          <View
            style={[
              styles.badge,
              { backgroundColor: getCategoryColor(playlist.category) + '20' },
            ]}
          >
            <Text
              style={[
                styles.badgeText,
                { color: getCategoryColor(playlist.category) },
              ]}
            >
              {playlist.category}
            </Text>
          </View>
        </View>

        {/* Stats */}
        <View style={styles.statsContainer}>
          <View style={styles.stat}>
            <Volume2 size={14} color="#6b7280" />
            <Text style={styles.statText}>{playlist.videoCount} videos</Text>
          </View>
          <View style={styles.stat}>
            <Clock size={14} color="#6b7280" />
            <Text style={styles.statText}>{playlist.duration}</Text>
          </View>
        </View>

        {/* Watch Now Button */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={handlePlaylist}
          style={[
            styles.watchButton,
            { backgroundColor: getCategoryColor(playlist.category) },
          ]}
        >
          <Play size={16} color="#ffffff" fill="#ffffff" />
          <Text style={styles.watchButtonText}>Watch on YouTube</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 5,
  },
  cardHeader: {
    height: 140,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
    flexDirection: 'row',
  },
  emojiContainer: {
    position: 'absolute',
    left: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emoji: {
    fontSize: 72,
    opacity: 1,
  },
  playButtonOverlay: {
    position: 'absolute',
    right: 20,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 8,
  },
  cardContent: {
    padding: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 8,
    lineHeight: 24,
  },
  description: {
    fontSize: 13,
    color: '#6b7280',
    lineHeight: 19,
    marginBottom: 12,
  },
  badgesContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
    flexWrap: 'wrap',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 14,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  stat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
  },
  watchButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  watchButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },
});
