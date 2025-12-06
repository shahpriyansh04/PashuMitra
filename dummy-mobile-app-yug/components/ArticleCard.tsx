import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  Dimensions,
  Linking,
} from 'react-native';
import { Article } from '@/types';
import { X, Clock, Tag, BookOpen, ExternalLink } from 'lucide-react-native';

interface Props {
  article: Article;
}

const { width } = Dimensions.get('window');

export const ArticleCard: React.FC<Props> = ({ article }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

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
      case 'Technology':
        return '#06b6d4';
      default:
        return '#6b7280';
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'Biosecurity':
        return '🛡️';
      case 'Health':
        return '💊';
      case 'Nutrition':
        return '🍎';
      case 'Management':
        return '📊';
      case 'Technology':
        return '⚙️';
      default:
        return '📄';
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
          <View style={[styles.categoryBadge, { backgroundColor: getCategoryColor(article.category) }]}>
            <Text style={styles.categoryEmoji}>{getCategoryIcon(article.category)}</Text>
            <Text style={styles.categoryText}>{article.category}</Text>
          </View>
        </View>

        <Text style={styles.title}>{article.title}</Text>
        <Text style={styles.summary}>{article.summary}</Text>

        <View style={styles.footer}>
          <View style={styles.footerLeft}>
            <Clock size={14} color="#9ca3af" />
            <Text style={styles.readTime}>{article.readTime} min read</Text>
          </View>
          <View style={styles.footer}>
            <Text style={styles.date}>{new Date(article.date).toLocaleDateString()}</Text>
          </View>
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
              <View style={[styles.modalCategoryBadge, { backgroundColor: getCategoryColor(article.category) }]}>
                <Text style={styles.categoryEmoji}>{getCategoryIcon(article.category)}</Text>
                <Text style={styles.categoryText}>{article.category}</Text>
              </View>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              {/* Title */}
              <Text style={styles.modalTitle}>{article.title}</Text>

              {/* Meta Info */}
              <View style={styles.metaContainer}>
                <View style={styles.metaItem}>
                  <Clock size={16} color="#2563eb" />
                  <Text style={styles.metaText}>{article.readTime} min read</Text>
                </View>
                {article.source && (
                  <View style={styles.metaItem}>
                    <BookOpen size={16} color="#2563eb" />
                    <Text style={styles.metaText}>{article.source}</Text>
                  </View>
                )}
              </View>

              {/* Content */}
              <View style={styles.contentSection}>
                <Text style={styles.content}>{article.content}</Text>
              </View>

              {/* Tags */}
              <View style={styles.tagsSection}>
                <View style={styles.tagsHeader}>
                  <Tag size={18} color="#2563eb" />
                  <Text style={styles.tagsTitle}>Topics Covered</Text>
                </View>
                <View style={styles.tagsContainer}>
                  {article.tags.map((tag, index) => (
                    <View key={index} style={styles.modalTag}>
                      <Text style={styles.modalTagText}>{tag}</Text>
                    </View>
                  ))}
                </View>
              </View>

              {/* Footer Info */}
              <View style={styles.footerInfo}>
                <Text style={styles.footerDate}>
                  Published: {new Date(article.date).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </Text>
              </View>

              {/* Read Full Article Button */}
              {article.articleUrl && (
                <TouchableOpacity
                  onPress={() => Linking.openURL(article.articleUrl!)}
                  style={styles.readFullButton}
                  activeOpacity={0.85}
                >
                  <ExternalLink size={18} color="#ffffff" />
                  <Text style={styles.readFullButtonText}>Read Full Article</Text>
                </TouchableOpacity>
              )}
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
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  header: {
    marginBottom: 10,
  },
  categoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  categoryEmoji: {
    fontSize: 14,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#ffffff',
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 8,
    lineHeight: 21,
  },
  summary: {
    fontSize: 12,
    color: '#6b7280',
    lineHeight: 18,
    marginBottom: 10,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  footerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  readTime: {
    fontSize: 11,
    fontWeight: '600',
    color: '#9ca3af',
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
    marginBottom: 14,
    lineHeight: 28,
  },
  metaContainer: {
    gap: 12,
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  metaText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6b7280',
  },
  contentSection: {
    marginBottom: 20,
    paddingHorizontal: 12,
    paddingVertical: 14,
    backgroundColor: '#f9fafb',
    borderRadius: 10,
    borderLeftWidth: 3,
    borderLeftColor: '#2563eb',
  },
  content: {
    fontSize: 13,
    color: '#374151',
    lineHeight: 22,
  },
  tagsSection: {
    marginBottom: 20,
  },
  tagsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  tagsTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#111827',
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  modalTag: {
    backgroundColor: '#f0f4f8',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },
  modalTagText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  footerInfo: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: '#f0f4f8',
    borderRadius: 8,
    marginTop: 16,
    marginBottom: 20,
  },
  footerDate: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
  },
  readFullButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#2563eb',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginTop: 20,
    marginBottom: 20,
    shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  readFullButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#ffffff',
  },
});
