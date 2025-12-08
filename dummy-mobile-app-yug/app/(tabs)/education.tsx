import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Linking,
  FlatList,
  Dimensions,
  Animated,
} from 'react-native';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { YouTubePlayer } from '@/components/YouTubePlayer';
import { FlashCard } from '@/components/FlashCard';
import { AudioCapsule } from '@/components/AudioCapsule';
import { ArticleCard } from '@/components/ArticleCard';
import { VideoPlaylistCard } from '@/components/VideoPlaylistCard';
import { ReelsScreen } from '@/components/ReelsScreen';
import { mockEducationModules, mockQuiz, mockBiosecurityFlashCards, mockAudioCapsules, mockArticles, mockVideoPlaylists, mockReels } from '@/data/mockData';
import {
  CirclePlay as PlayCircle,
  BookOpen,
  CircleCheck as CheckCircle2,
  Circle as XCircle,
  ChevronRight,
} from 'lucide-react-native';

type Mode = 'content' | 'reels' | 'quiz';

const { width } = Dimensions.get('window');

export default function EducationScreen() {
  const [mode, setMode] = useState<Mode>('content');
  const [quizStarted, setQuizStarted] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<number[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [currentFlashCardIndex, setCurrentFlashCardIndex] = useState(0);
  const modeChangeAnim = useRef(new Animated.Value(0)).current;
  const flashCardListRef = useRef<any>(null);

  const handleModeChange = (newMode: Mode) => {
    Animated.timing(modeChangeAnim, {
      toValue: newMode === 'content' ? 0 : 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
    setMode(newMode);
  };

  const handleStartQuiz = () => {
    setQuizStarted(true);
    setCurrentQuestion(0);
    setSelectedAnswers([]);
    setShowResults(false);
  };

  const handleSelectAnswer = (answerIndex: number) => {
    const newAnswers = [...selectedAnswers];
    newAnswers[currentQuestion] = answerIndex;
    setSelectedAnswers(newAnswers);
  };

  const handleNextQuestion = () => {
    if (selectedAnswers[currentQuestion] === undefined) {
      Alert.alert('Select Answer', 'Please select an answer before continuing');
      return;
    }

    if (currentQuestion < mockQuiz.questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    } else {
      calculateResults();
    }
  };

  const calculateResults = () => {
    setShowResults(true);
  };

  const getScore = () => {
    let correctCount = 0;
    mockQuiz.questions.forEach((question, index) => {
      if (selectedAnswers[index] === question.correctAnswer) {
        correctCount++;
      }
    });
    return correctCount;
  };

  const renderContentOfTheDay = () => {
    return (
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>📹 Featured Video</Text>
        <Text style={styles.sectionSubtitle}>
          Today's biosecurity essentials
        </Text>
        <YouTubePlayer
          videoId="olBJ5F9nqR0"
        />
      </View>
    );
  };

  const renderFlashCards = () => {
    return (
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>🎴 Flashcards</Text>
            <Text style={styles.sectionSubtitle}>
              Biosecurity Knowledge Check
            </Text>
          </View>
          <View style={styles.cardCounter}>
            <Text style={styles.counterText}>
              {currentFlashCardIndex + 1}/{mockBiosecurityFlashCards.length}
            </Text>
          </View>
        </View>

        {/* Carousel with Peek */}
        <View style={styles.carouselContainer}>
          <FlatList
            ref={flashCardListRef}
            data={mockBiosecurityFlashCards}
            renderItem={({ item, index }) => (
              <View style={styles.flashCardItem}>
                <FlashCard
                  card={item}
                  isActive={index === currentFlashCardIndex}
                />
              </View>
            )}
            keyExtractor={(item) => item.id}
            horizontal
            scrollEnabled={true}
            pagingEnabled={false}
            snapToAlignment="start"
            decelerationRate={0.7}
            scrollEventThrottle={8}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.flashCardScroll}
            onMomentumScrollEnd={(event) => {
              const offsetX = event.nativeEvent.contentOffset.x;
              const cardWidth = width - 100 + 16; // card width + gap
              const index = Math.round(offsetX / cardWidth);
              setCurrentFlashCardIndex(Math.max(0, Math.min(index, mockBiosecurityFlashCards.length - 1)));
            }}
          />
        </View>

        {/* Progress Dots with Swipe */}
        <Animated.View style={styles.progressDotsContainer}>
          {mockBiosecurityFlashCards.map((_, index) => (
            <TouchableOpacity
              key={index}
              onPress={() => {
                setCurrentFlashCardIndex(index);
                flashCardListRef.current?.scrollToIndex({
                  index: index,
                  animated: true,
                  viewPosition: 0,
                });
              }}
              activeOpacity={0.7}
            >
              <Animated.View
                style={[
                  styles.progressDot,
                  index === currentFlashCardIndex && styles.progressDotActive,
                ]}
              />
            </TouchableOpacity>
          ))}
        </Animated.View>

        {/* Navigation Buttons */}
        <View style={styles.flashCardNavigation}>
          <TouchableOpacity
            onPress={() => {
              if (currentFlashCardIndex > 0) {
                const newIndex = currentFlashCardIndex - 1;
                setCurrentFlashCardIndex(newIndex);
                flashCardListRef.current?.scrollToIndex({
                  index: newIndex,
                  animated: true,
                  viewPosition: 0,
                });
              }
            }}
            disabled={currentFlashCardIndex === 0}
            activeOpacity={0.6}
            style={styles.navButtonContainer}
          >
            <Animated.View
              style={{
                opacity: currentFlashCardIndex === 0 ? 0.5 : 1,
                transform: [
                  {
                    scale: currentFlashCardIndex === 0 ? 0.95 : 1,
                  },
                ],
              }}
            >
              <Text style={[styles.navButton, currentFlashCardIndex === 0 && styles.navButtonDisabled]}>
                ← Previous
              </Text>
            </Animated.View>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              if (currentFlashCardIndex < mockBiosecurityFlashCards.length - 1) {
                const newIndex = currentFlashCardIndex + 1;
                setCurrentFlashCardIndex(newIndex);
                flashCardListRef.current?.scrollToIndex({
                  index: newIndex,
                  animated: true,
                  viewPosition: 0,
                });
              }
            }}
            disabled={currentFlashCardIndex === mockBiosecurityFlashCards.length - 1}
            activeOpacity={0.6}
            style={styles.navButtonContainer}
          >
            <Animated.View
              style={{
                opacity: currentFlashCardIndex === mockBiosecurityFlashCards.length - 1 ? 0.5 : 1,
                transform: [
                  {
                    scale: currentFlashCardIndex === mockBiosecurityFlashCards.length - 1 ? 0.95 : 1,
                  },
                ],
              }}
            >
              <Text style={[styles.navButton, currentFlashCardIndex === mockBiosecurityFlashCards.length - 1 && styles.navButtonDisabled]}>
                Next →
              </Text>
            </Animated.View>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderAudioCapsules = () => {
    return (
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>🎙️ Audio Capsules</Text>
            <Text style={styles.sectionSubtitle}>
              Learn in Hindi & English
            </Text>
          </View>
        </View>

        {/* Vertical List of Audio Capsules */}
        <View style={styles.audioCapsulesList}>
          {mockAudioCapsules.map((capsule) => (
            <View key={capsule.id} style={styles.audioCapsuleItem}>
              <AudioCapsule capsule={capsule} />
            </View>
          ))}
        </View>
      </View>
    );
  };

  const renderArticles = () => {
    return (
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>📖 Articles & Resources</Text>
            <Text style={styles.sectionSubtitle}>
              Expert-backed content to improve your knowledge
            </Text>
          </View>
        </View>

        <View style={styles.articlesList}>
          {mockArticles.map((article) => (
            <View key={article.id}>
              <ArticleCard article={article} />
            </View>
          ))}
        </View>
      </View>
    );
  };

  const renderVideoPlaylists = () => {
    return (
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>🎬 Educational Videos</Text>
            <Text style={styles.sectionSubtitle}>
              Learn from curated YouTube playlists
            </Text>
          </View>
        </View>

        <View style={styles.videoPlaylistsList}>
          {mockVideoPlaylists.map((playlist) => (
            <View key={playlist.id}>
              <VideoPlaylistCard playlist={playlist} />
            </View>
          ))}
        </View>
      </View>
    );
  };

  const renderReels = () => {
    return <ReelsScreen reels={mockReels} />;
  };

  const renderContent = () => {
    return (
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {renderContentOfTheDay()}
        {renderFlashCards()}
        {renderAudioCapsules()}
        {renderArticles()}
        {renderVideoPlaylists()}

        <View style={styles.section}>
          <Card style={styles.readyCard}>
            <Text style={styles.readyTitle}>Ready for the Quiz?</Text>
            <Text style={styles.readyText}>
              Test your knowledge on biosecurity practices and earn completion points!
            </Text>
            <Button
              title="Start Quiz Now"
              onPress={() => handleModeChange('quiz')}
              size="large"
              style={{ marginTop: 16 }}
            />
          </Card>
        </View>
      </ScrollView>
    );
  };

  const renderQuiz = () => {
    if (!quizStarted) {
      return (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <Card style={styles.quizIntroCard}>
            <Text style={styles.quizIntroTitle}>{mockQuiz.title}</Text>
            <Text style={styles.quizIntroText}>
              Test your knowledge on biosecurity practices for livestock farming
            </Text>

            <View style={styles.quizStats}>
              <View style={styles.quizStat}>
                <Text style={styles.quizStatValue}>{mockQuiz.questions.length}</Text>
                <Text style={styles.quizStatLabel}>Questions</Text>
              </View>
              <View style={styles.quizStat}>
                <Text style={styles.quizStatValue}>~10 min</Text>
                <Text style={styles.quizStatLabel}>Duration</Text>
              </View>
            </View>

            <Button
              title="Start Quiz"
              onPress={handleStartQuiz}
              size="large"
              style={{ marginTop: 20 }}
            />
          </Card>

          <Text style={styles.sectionTitle}>Why Take This Quiz?</Text>
          <Card style={styles.benefitsCard}>
            <Text style={styles.benefitItem}>✓ Validate your biosecurity knowledge</Text>
            <Text style={styles.benefitItem}>✓ Identify areas for improvement</Text>
            <Text style={styles.benefitItem}>✓ Get personalized recommendations</Text>
            <Text style={styles.benefitItem}>✓ Earn completion certificate</Text>
          </Card>
        </ScrollView>
      );
    }

    if (showResults) {
      const score = getScore();
      const percentage = (score / mockQuiz.questions.length) * 100;

      return (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <Card style={styles.resultsCard}>
            <Text style={styles.resultsTitle}>Quiz Completed!</Text>

            <View style={styles.scoreCircle}>
              <Text style={styles.scorePercentage}>{percentage.toFixed(0)}%</Text>
              <Text style={styles.scoreText}>
                {score} / {mockQuiz.questions.length} Correct
              </Text>
            </View>

            <View style={styles.performanceBadge}>
              {percentage >= 80 && (
                <>
                  <Text style={styles.badgeEmoji}>🏆</Text>
                  <Text style={styles.badgeText}>Excellent Performance!</Text>
                </>
              )}
              {percentage >= 60 && percentage < 80 && (
                <>
                  <Text style={styles.badgeEmoji}>👍</Text>
                  <Text style={styles.badgeText}>Good Job!</Text>
                </>
              )}
              {percentage < 60 && (
                <>
                  <Text style={styles.badgeEmoji}>📚</Text>
                  <Text style={styles.badgeText}>Keep Learning!</Text>
                </>
              )}
            </View>
          </Card>

          <Card style={styles.feedbackCard}>
            <Text style={styles.feedbackTitle}>Review Your Answers</Text>

            {mockQuiz.questions.map((question, index) => {
              const isCorrect = selectedAnswers[index] === question.correctAnswer;
              return (
                <View key={question.id} style={styles.reviewItem}>
                  <View style={styles.reviewHeader}>
                    {isCorrect ? (
                      <CheckCircle2 size={20} color="#10b981" />
                    ) : (
                      <XCircle size={20} color="#ef4444" />
                    )}
                    <Text style={styles.reviewQuestion}>Q{index + 1}: {question.question}</Text>
                  </View>
                  {!isCorrect && (
                    <Text style={styles.correctAnswer}>
                      Correct: {question.options[question.correctAnswer]}
                    </Text>
                  )}
                </View>
              );
            })}
          </Card>

          <Button
            title="Retake Quiz"
            onPress={handleStartQuiz}
            variant="outline"
            style={{ marginTop: 16 }}
          />
          <Button
            title="Back to Content"
            onPress={() => handleModeChange('content')}
            variant="secondary"
            style={{ marginTop: 12 }}
          />
        </ScrollView>
      );
    }

    const question = mockQuiz.questions[currentQuestion];

    return (
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Card style={styles.progressCard}>
          <Text style={styles.progressText}>
            Question {currentQuestion + 1} of {mockQuiz.questions.length}
          </Text>
          <View style={styles.progressBar}>
            <Animated.View
              style={[
                styles.progressFill,
                {
                  width: `${((currentQuestion + 1) / mockQuiz.questions.length) * 100}%`,
                },
              ]}
            />
          </View>
        </Card>

        <Card style={styles.questionCard}>
          <Text style={styles.questionText}>{question.question}</Text>

          <View style={styles.optionsList}>
            {question.options.map((option, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.optionButton,
                  selectedAnswers[currentQuestion] === index && styles.optionButtonSelected,
                ]}
                onPress={() => handleSelectAnswer(index)}
              >
                <View
                  style={[
                    styles.optionCircle,
                    selectedAnswers[currentQuestion] === index && styles.optionCircleSelected,
                  ]}
                >
                  {selectedAnswers[currentQuestion] === index && (
                    <View style={styles.optionDot} />
                  )}
                </View>
                <Text
                  style={[
                    styles.optionText,
                    selectedAnswers[currentQuestion] === index && styles.optionTextSelected,
                  ]}
                >
                  {option}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Button
            title={currentQuestion === mockQuiz.questions.length - 1 ? 'Submit Quiz' : 'Next Question'}
            onPress={handleNextQuestion}
            size="large"
            style={{ marginTop: 20 }}
          />
        </Card>
      </ScrollView>
    );
  };

  const opacity = modeChangeAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1],
  });

  return (
    <View style={styles.container}>
      {/* Tab Bar */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tab, mode === 'content' && styles.tabActive]}
          onPress={() => handleModeChange('content')}
          activeOpacity={0.7}
        >
          <Text style={[styles.tabText, mode === 'content' && styles.tabTextActive]}>
            📚 Content
          </Text>
          {mode === 'content' && <View style={styles.tabIndicator} />}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, mode === 'reels' && styles.tabActive]}
          onPress={() => handleModeChange('reels')}
          activeOpacity={0.7}
        >
          <Text style={[styles.tabText, mode === 'reels' && styles.tabTextActive]}>
            🎬 Reels
          </Text>
          {mode === 'reels' && <View style={styles.tabIndicator} />}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, mode === 'quiz' && styles.tabActive]}
          onPress={() => handleModeChange('quiz')}
          activeOpacity={0.7}
        >
          <Text style={[styles.tabText, mode === 'quiz' && styles.tabTextActive]}>
            ✅ Quiz
          </Text>
          {mode === 'quiz' && <View style={styles.tabIndicator} />}
        </TouchableOpacity>
      </View>

      {/* Content */}
      <Animated.View style={[styles.content, { opacity }]}>
        {mode === 'content' ? renderContent() : mode === 'reels' ? renderReels() : renderQuiz()}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    paddingHorizontal: 16,
  },
  tab: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabActive: {
    borderBottomWidth: 3,
    borderBottomColor: '#2563eb',
  },
  tabText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#6b7280',
  },
  tabTextActive: {
    color: '#2563eb',
  },
  tabIndicator: {
    position: 'absolute',
    bottom: 0,
    height: 3,
    backgroundColor: '#2563eb',
    left: 0,
    right: 0,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: '#6b7280',
  },
  cardCounter: {
    backgroundColor: '#eff6ff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  capsuleCounter: {
    backgroundColor: '#fef3c7',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  counterText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1e40af',
  },
  flashCardContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    width: width - 32,
  },
  carouselContainer: {
    height: 320,
    marginHorizontal: -16,
    marginBottom: 0,
    overflow: 'hidden',
  },
  flashCardItem: {
    width: width - 100 + 32,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  flashCardScroll: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 16,
  },
  flashCardNavigation: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    marginTop: 12,
  },
  navButton: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3b82f6',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: 'rgba(59, 130, 246, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.2)',
  },
  navButtonContainer: {
    flex: 1,
    marginHorizontal: 4,
  },
  navButtonDisabled: {
    color: '#cbd5e1',
    backgroundColor: 'rgba(203, 213, 225, 0.05)',
    borderColor: 'rgba(203, 213, 225, 0.1)',
  },
  progressDotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginVertical: 12,
  },
  progressDots: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginVertical: 12,
  },
  progressDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#cbd5e1',
  },
  progressDotActive: {
    width: 24,
    backgroundColor: '#3b82f6',
    shadowColor: '#3b82f6',
    shadowOpacity: 0.5,
    shadowRadius: 4,
  },
  audioCapsuleWrapper: {
    marginBottom: 16,
  },
  audioCapsuleHidden: {
    display: 'none',
  },
  audioCapsulesList: {
    gap: 2,
  },
  audioCapsuleItem: {
    marginBottom: 0,
  },
  noCapsuleContainer: {
    paddingVertical: 32,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noCapsuleText: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
  },
  readyCard: {
    alignItems: 'center',
    paddingTop: 24,
    paddingBottom: 24,
  },
  readyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  readyText: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  quizIntroCard: {
    marginBottom: 16,
    alignItems: 'center',
  },
  quizIntroTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 8,
  },
  quizIntroText: {
    fontSize: 15,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 22,
  },
  quizStats: {
    flexDirection: 'row',
    gap: 40,
    marginTop: 24,
  },
  quizStat: {
    alignItems: 'center',
  },
  quizStatValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#2563eb',
  },
  quizStatLabel: {
    fontSize: 13,
    color: '#6b7280',
    marginTop: 4,
  },
  benefitsCard: {
    marginBottom: 16,
  },
  benefitItem: {
    fontSize: 15,
    color: '#374151',
    marginBottom: 12,
    lineHeight: 22,
  },
  progressCard: {
    marginBottom: 16,
  },
  progressText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
    marginBottom: 8,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#e5e7eb',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#2563eb',
    borderRadius: 4,
  },
  questionCard: {
    marginBottom: 16,
  },
  questionText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    lineHeight: 26,
    marginBottom: 20,
  },
  optionsList: {
    gap: 12,
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#e5e7eb',
  },
  optionButtonSelected: {
    backgroundColor: '#eff6ff',
    borderColor: '#2563eb',
  },
  optionCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#d1d5db',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  optionCircleSelected: {
    borderColor: '#2563eb',
  },
  optionDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#2563eb',
  },
  optionText: {
    flex: 1,
    fontSize: 15,
    color: '#374151',
    lineHeight: 22,
  },
  optionTextSelected: {
    color: '#1e40af',
    fontWeight: '600',
  },
  resultsCard: {
    marginBottom: 16,
    alignItems: 'center',
  },
  resultsTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 24,
  },
  scoreCircle: {
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: '#eff6ff',
    borderWidth: 8,
    borderColor: '#2563eb',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  scorePercentage: {
    fontSize: 48,
    fontWeight: '700',
    color: '#2563eb',
  },
  scoreText: {
    fontSize: 16,
    color: '#6b7280',
    marginTop: 4,
  },
  performanceBadge: {
    alignItems: 'center',
    marginBottom: 20,
  },
  badgeEmoji: {
    fontSize: 48,
    marginBottom: 8,
  },
  badgeText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  feedbackCard: {
    marginBottom: 16,
  },
  feedbackTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 16,
  },
  reviewItem: {
    marginBottom: 12,
    padding: 12,
    backgroundColor: '#f9fafb',
    borderRadius: 8,
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  reviewQuestion: {
    flex: 1,
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  correctAnswer: {
    fontSize: 13,
    color: '#10b981',
    marginTop: 6,
    marginLeft: 28,
    fontWeight: '600',
  },

  /* Articles Styles */
  articlesList: {
    gap: 4,
  },
  
  /* Video Playlists Styles */
  videoPlaylistsList: {
    gap: 4,
  },

  /* Reels Styles */
  reelsScrollContent: {
    paddingBottom: 40,
  },
  reelsHeader: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    paddingBottom: 12,
  },
  reelsTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  reelsSubtitle: {
    fontSize: 13,
    color: '#6b7280',
  },
  reelsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 12,
    paddingBottom: 16,
  },
});

