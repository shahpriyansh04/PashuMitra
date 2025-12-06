import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Modal,
  ScrollView,
} from 'react-native';
import { Reel } from '@/types';
import { Heart, MessageCircle, Share2, MoreHorizontal, X, Play } from 'lucide-react-native';

interface Props {
  reel: Reel;
}

const { width, height } = Dimensions.get('window');

export const ReelCard: React.FC<Props> = ({ reel }) => {
  const [isLiked, setIsLiked] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [likes, setLikes] = useState(reel.likes);

  const handleLike = () => {
    setIsLiked(!isLiked);
    setLikes(isLiked ? likes - 1 : likes + 1);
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

  return (
    <>
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() => setIsModalOpen(true)}
        style={styles.reelContainer}
      >
        {/* Background Gradient */}
        <View
          style={[
            styles.reelBackground,
            { backgroundColor: getCategoryColor(reel.category) },
          ]}
        >
          {/* Emoji Large in background */}
          <Text style={styles.bgEmoji}>{reel.thumbnailEmoji}</Text>

          {/* Play Button Overlay */}
          <View style={styles.playButtonContainer}>
            <View style={styles.playButton}>
              <Play size={32} color="#ffffff" fill="#ffffff" />
            </View>
          </View>

          {/* Bottom Gradient Overlay */}
          <View style={styles.gradientOverlay} />
        </View>

        {/* Content Overlay at Bottom */}
        <View style={styles.contentOverlay}>
          {/* Duration & Category */}
          <View style={styles.headerRow}>
            <View style={styles.durationBadge}>
              <Text style={styles.durationText}>{reel.duration}s</Text>
            </View>
            <View style={[styles.categoryBadge, { backgroundColor: getCategoryColor(reel.category) }]}>
              <Text style={styles.categoryText}>{reel.category}</Text>
            </View>
          </View>

          {/* Title */}
          <Text style={styles.title} numberOfLines={2}>
            {reel.title}
          </Text>

          {/* Creator Name */}
          <Text style={styles.creator}>{reel.creator || 'Farm Expert'}</Text>
        </View>

        {/* Right Side Actions */}
        <View style={styles.actionsPanel}>
          <TouchableOpacity
            onPress={handleLike}
            style={styles.actionButton}
            activeOpacity={0.7}
          >
            <Heart
              size={28}
              color={isLiked ? '#ef4444' : '#ffffff'}
              fill={isLiked ? '#ef4444' : 'none'}
            />
            <Text style={styles.actionText}>{likes > 999 ? (likes / 1000).toFixed(1) + 'K' : likes}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionButton} activeOpacity={0.7}>
            <MessageCircle size={28} color="#ffffff" />
            <Text style={styles.actionText}>12</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionButton} activeOpacity={0.7}>
            <Share2 size={28} color="#ffffff" />
            <Text style={styles.actionText}>Share</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionButton} activeOpacity={0.7}>
            <MoreHorizontal size={28} color="#ffffff" />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>

      {/* Detail Modal */}
      <Modal
        visible={isModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {/* Header */}
            <View style={styles.modalHeader}>
              <TouchableOpacity
                onPress={() => setIsModalOpen(false)}
                style={styles.closeButton}
              >
                <X size={24} color="#111827" />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>Reel Details</Text>
              <View style={{ width: 36 }} />
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              {/* Thumbnail */}
              <View
                style={[
                  styles.modalThumbnail,
                  { backgroundColor: getCategoryColor(reel.category) },
                ]}
              >
                <Text style={styles.modalEmoji}>{reel.thumbnailEmoji}</Text>
                <View style={styles.modalPlayButton}>
                  <Play size={40} color="#ffffff" fill="#ffffff" />
                </View>
              </View>

              {/* Title & Description */}
              <View style={styles.modalInfo}>
                <Text style={styles.modalReelTitle}>{reel.title}</Text>
                <Text style={styles.modalDescription}>{reel.description}</Text>

                {/* Stats */}
                <View style={styles.statsContainer}>
                  <View style={styles.statBox}>
                    <Text style={styles.statValue}>{reel.views.toLocaleString()}</Text>
                    <Text style={styles.statLabel}>Views</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={styles.statValue}>{likes.toLocaleString()}</Text>
                    <Text style={styles.statLabel}>Likes</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={styles.statValue}>{reel.duration}s</Text>
                    <Text style={styles.statLabel}>Duration</Text>
                  </View>
                </View>

                {/* Creator Info */}
                <View style={styles.creatorCard}>
                  <View style={styles.creatorAvatar}>
                    <Text style={styles.avatarEmoji}>👤</Text>
                  </View>
                  <View style={styles.creatorDetails}>
                    <Text style={styles.creatorName}>{reel.creator || 'Farm Expert'}</Text>
                    <Text style={styles.creatorInfo}>Content Creator</Text>
                  </View>
                </View>

                {/* Category & Metadata */}
                <View style={styles.metadataSection}>
                  <View style={styles.metadataRow}>
                    <Text style={styles.metadataLabel}>Category:</Text>
                    <Text style={styles.metadataValue}>{reel.category}</Text>
                  </View>
                  <View style={styles.metadataRow}>
                    <Text style={styles.metadataLabel}>Posted:</Text>
                    <Text style={styles.metadataValue}>
                      {new Date(reel.date).toLocaleDateString()}
                    </Text>
                  </View>
                </View>

                {/* Action Buttons */}
                <TouchableOpacity style={styles.watchButton} activeOpacity={0.8}>
                  <Play size={18} color="#ffffff" fill="#ffffff" />
                  <Text style={styles.watchButtonText}>Watch Full Reel</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.shareButton} activeOpacity={0.8}>
                  <Share2 size={18} color="#2563eb" />
                  <Text style={styles.shareButtonText}>Share Reel</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  reelContainer: {
    width: (width - 36) / 2,
    height: 320,
    marginHorizontal: 6,
    marginVertical: 6,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 6,
  },
  reelBackground: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  bgEmoji: {
    fontSize: 80,
    opacity: 0.15,
  },
  playButtonContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  playButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  gradientOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  contentOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
  },
  headerRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  durationBadge: {
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  durationText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#ffffff',
  },
  categoryBadge: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#ffffff',
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: 4,
    lineHeight: 20,
  },
  creator: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.9)',
  },
  actionsPanel: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    justifyContent: 'flex-end',
    paddingVertical: 16,
    paddingRight: 8,
    gap: 12,
  },
  actionButton: {
    alignItems: 'center',
    gap: 4,
  },
  actionText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#ffffff',
  },

  /* Modal Styles */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    maxHeight: '90%',
    width: '92%',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  closeButton: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: '#f3f4f6',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  modalBody: {
    paddingVertical: 16,
    maxHeight: 500,
  },
  modalThumbnail: {
    height: 200,
    marginHorizontal: 16,
    borderRadius: 12,
    marginBottom: 16,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  modalEmoji: {
    fontSize: 64,
    opacity: 0.2,
  },
  modalPlayButton: {
    position: 'absolute',
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  modalInfo: {
    paddingHorizontal: 16,
  },
  modalReelTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 8,
  },
  modalDescription: {
    fontSize: 13,
    color: '#6b7280',
    lineHeight: 20,
    marginBottom: 16,
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  statBox: {
    flex: 1,
    backgroundColor: '#f0f4f8',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 16,
    fontWeight: '800',
    color: '#2563eb',
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6b7280',
    marginTop: 2,
  },
  creatorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#f9fafb',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 10,
    marginBottom: 16,
  },
  creatorAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#dbeafe',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarEmoji: {
    fontSize: 24,
  },
  creatorDetails: {
    flex: 1,
  },
  creatorName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
  creatorInfo: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 2,
  },
  metadataSection: {
    backgroundColor: '#f0f4f8',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 10,
    marginBottom: 16,
    gap: 8,
  },
  metadataRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metadataLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
  },
  metadataValue: {
    fontSize: 12,
    fontWeight: '700',
    color: '#111827',
  },
  watchButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#2563eb',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    marginBottom: 10,
  },
  watchButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#f0f4f8',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#2563eb',
    marginBottom: 16,
  },
  shareButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#2563eb',
  },
});
