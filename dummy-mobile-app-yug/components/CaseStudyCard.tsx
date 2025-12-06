import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  Dimensions,
} from 'react-native';
import { CaseStudy } from '@/types';
import { X, Award, TrendingUp, Users } from 'lucide-react-native';

interface Props {
  caseStudy: CaseStudy;
}

const { width } = Dimensions.get('window');

export const CaseStudyCard: React.FC<Props> = ({ caseStudy }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'Success':
        return '#10b981';
      case 'Learning':
        return '#f59e0b';
      case 'Best Practice':
        return '#3b82f6';
      default:
        return '#6b7280';
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'Success':
        return '🏆';
      case 'Learning':
        return '📚';
      case 'Best Practice':
        return '⭐';
      default:
        return '📋';
    }
  };

  return (
    <>
      <TouchableOpacity
        activeOpacity={0.75}
        onPress={() => setIsModalOpen(true)}
        style={styles.card}
      >
        <View style={styles.header}>
          <View style={[styles.categoryBadge, { backgroundColor: getCategoryColor(caseStudy.category) }]}>
            <Text style={styles.categoryEmoji}>{getCategoryIcon(caseStudy.category)}</Text>
            <Text style={styles.categoryText}>{caseStudy.category}</Text>
          </View>
          <Text style={styles.farmType}>{caseStudy.farmType}</Text>
        </View>

        <Text style={styles.title}>{caseStudy.title}</Text>
        <Text style={styles.summary}>{caseStudy.summary}</Text>

        <View style={styles.tags}>
          {caseStudy.tags.slice(0, 2).map((tag, index) => (
            <View key={index} style={styles.tag}>
              <Text style={styles.tagText}>{tag}</Text>
            </View>
          ))}
          {caseStudy.tags.length > 2 && (
            <View style={styles.tag}>
              <Text style={styles.tagText}>+{caseStudy.tags.length - 2}</Text>
            </View>
          )}
        </View>

        <View style={styles.footer}>
          <Text style={styles.author}>By {caseStudy.author}</Text>
          <Text style={styles.date}>{new Date(caseStudy.date).toLocaleDateString()}</Text>
        </View>
      </TouchableOpacity>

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
              <View style={[styles.modalCategoryBadge, { backgroundColor: getCategoryColor(caseStudy.category) }]}>
                <Text style={styles.categoryEmoji}>{getCategoryIcon(caseStudy.category)}</Text>
                <Text style={styles.categoryText}>{caseStudy.category}</Text>
              </View>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              {/* Title */}
              <Text style={styles.modalTitle}>{caseStudy.title}</Text>

              {/* Farm Type & Date */}
              <View style={styles.metaInfo}>
                <Text style={styles.metaLabel}>Farm Type</Text>
                <Text style={styles.metaValue}>{caseStudy.farmType}</Text>
              </View>

              {/* Full Description */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Story</Text>
                <Text style={styles.sectionContent}>{caseStudy.fullDescription}</Text>
              </View>

              {/* Impact */}
              <View style={styles.impactSection}>
                <View style={styles.impactHeader}>
                  <TrendingUp size={20} color="#2563eb" />
                  <Text style={styles.impactTitle}>Impact & Results</Text>
                </View>
                {caseStudy.impact.split(' | ').map((item, index) => (
                  <View key={index} style={styles.impactItem}>
                    <Text style={styles.impactBullet}>•</Text>
                    <Text style={styles.impactText}>{item}</Text>
                  </View>
                ))}
              </View>

              {/* Tags */}
              <View style={styles.tagsSection}>
                <Text style={styles.tagsTitle}>Topics</Text>
                <View style={styles.tagsContainer}>
                  {caseStudy.tags.map((tag, index) => (
                    <View key={index} style={styles.modalTag}>
                      <Text style={styles.modalTagText}>{tag}</Text>
                    </View>
                  ))}
                </View>
              </View>

              {/* Author Info */}
              <View style={styles.authorSection}>
                <View style={styles.authorIcon}>
                  <Users size={16} color="#2563eb" />
                </View>
                <View>
                  <Text style={styles.authorName}>{caseStudy.author}</Text>
                  <Text style={styles.authorDate}>
                    {new Date(caseStudy.date).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </Text>
                </View>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  categoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  categoryEmoji: {
    fontSize: 14,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ffffff',
  },
  farmType: {
    fontSize: 11,
    fontWeight: '600',
    color: '#2563eb',
    backgroundColor: '#dbeafe',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 8,
    lineHeight: 22,
  },
  summary: {
    fontSize: 13,
    color: '#6b7280',
    lineHeight: 20,
    marginBottom: 12,
  },
  tags: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
    flexWrap: 'wrap',
  },
  tag: {
    backgroundColor: '#f0f4f8',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 6,
    borderWidth: 0.5,
    borderColor: '#cbd5e1',
  },
  tagText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    paddingTop: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  author: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
  },
  date: {
    fontSize: 11,
    color: '#9ca3af',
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
    maxHeight: '85%',
    width: '90%',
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
    paddingTop: 16,
    paddingBottom: 12,
  },
  closeButton: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: '#f3f4f6',
  },
  modalCategoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  modalBody: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    maxHeight: 450,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 16,
    lineHeight: 28,
  },
  metaInfo: {
    backgroundColor: '#f0f4f8',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginBottom: 16,
  },
  metaLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6b7280',
    marginBottom: 2,
  },
  metaValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#2563eb',
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 8,
  },
  sectionContent: {
    fontSize: 13,
    color: '#374151',
    lineHeight: 22,
  },
  impactSection: {
    backgroundColor: '#f0f7ff',
    borderLeftWidth: 4,
    borderLeftColor: '#2563eb',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 8,
    marginBottom: 20,
  },
  impactHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  impactTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#111827',
  },
  impactItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 6,
  },
  impactBullet: {
    fontSize: 16,
    color: '#2563eb',
    fontWeight: 'bold',
  },
  impactText: {
    fontSize: 13,
    color: '#374151',
    flex: 1,
    lineHeight: 20,
  },
  tagsSection: {
    marginBottom: 20,
  },
  tagsTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 10,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  modalTag: {
    backgroundColor: '#dbeafe',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#93c5fd',
  },
  modalTagText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1e40af',
  },
  authorSection: {
    backgroundColor: '#f9fafb',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 20,
    marginBottom: 20,
  },
  authorIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#dbeafe',
    justifyContent: 'center',
    alignItems: 'center',
  },
  authorName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
  authorDate: {
    fontSize: 12,
    color: '#9ca3af',
    marginTop: 2,
  },
});
