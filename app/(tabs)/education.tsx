import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Linking,
} from 'react-native';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { mockEducationModules, mockQuiz } from '@/data/mockData';
import { CirclePlay as PlayCircle, BookOpen, CircleCheck as CheckCircle2, Circle as XCircle } from 'lucide-react-native';

type Mode = 'modules' | 'quiz';

export default function EducationScreen() {
  const [mode, setMode] = useState<Mode>('modules');
  const [selectedModule, setSelectedModule] = useState<string | null>(null);
  const [quizStarted, setQuizStarted] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<number[]>([]);
  const [showResults, setShowResults] = useState(false);

  const handleModuleClick = (moduleId: string, playlistUrl?: string) => {
    if (playlistUrl) {
      Alert.alert(
        'Open YouTube',
        'This will open the YouTube playlist for this module',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open', onPress: () => Linking.openURL(playlistUrl) },
        ]
      );
    } else {
      Alert.alert('Info', 'Module content will be available soon');
    }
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
    let correctCount = 0;
    mockQuiz.questions.forEach((question, index) => {
      if (selectedAnswers[index] === question.correctAnswer) {
        correctCount++;
      }
    });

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

  const renderModules = () => {
    return (
      <View>
        <Text style={styles.sectionTitle}>Learning Modules</Text>
        <Text style={styles.sectionSubtitle}>
          Comprehensive courses on livestock and poultry management
        </Text>

        {mockEducationModules.map((module) => (
          <Card key={module.id} style={styles.moduleCard}>
            <View style={styles.moduleHeader}>
              <BookOpen size={32} color="#2563eb" />
              <View style={styles.moduleInfo}>
                <Text style={styles.moduleTitle}>{module.title}</Text>
                <Text style={styles.moduleDescription}>{module.description}</Text>
              </View>
            </View>

            <Button
              title="Start Learning"
              onPress={() => handleModuleClick(module.id, module.youtubePlaylistUrl)}
              variant="secondary"
              size="small"
              style={styles.moduleButton}
            />
          </Card>
        ))}
      </View>
    );
  };

  const renderQuiz = () => {
    if (!quizStarted) {
      return (
        <View>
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
        </View>
      );
    }

    if (showResults) {
      const score = getScore();
      const percentage = (score / mockQuiz.questions.length) * 100;

      return (
        <View>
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
            <Text style={styles.feedbackTitle}>Areas for Improvement</Text>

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
                      Correct answer: {question.options[question.correctAnswer]}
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
        </View>
      );
    }

    const question = mockQuiz.questions[currentQuestion];

    return (
      <View>
        <Card style={styles.progressCard}>
          <Text style={styles.progressText}>
            Question {currentQuestion + 1} of {mockQuiz.questions.length}
          </Text>
          <View style={styles.progressBar}>
            <View
              style={[
                styles.progressFill,
                { width: `${((currentQuestion + 1) / mockQuiz.questions.length) * 100}%` },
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
                <View style={[
                  styles.optionCircle,
                  selectedAnswers[currentQuestion] === index && styles.optionCircleSelected,
                ]}>
                  {selectedAnswers[currentQuestion] === index && (
                    <View style={styles.optionDot} />
                  )}
                </View>
                <Text style={[
                  styles.optionText,
                  selectedAnswers[currentQuestion] === index && styles.optionTextSelected,
                ]}>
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
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tab, mode === 'modules' && styles.tabActive]}
          onPress={() => setMode('modules')}
        >
          <Text style={[styles.tabText, mode === 'modules' && styles.tabTextActive]}>
            Modules
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, mode === 'quiz' && styles.tabActive]}
          onPress={() => setMode('quiz')}
        >
          <Text style={[styles.tabText, mode === 'quiz' && styles.tabTextActive]}>
            Quiz
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {mode === 'modules' ? renderModules() : renderQuiz()}
      </ScrollView>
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
  },
  tab: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: '#2563eb',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
  },
  tabTextActive: {
    color: '#2563eb',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 16,
  },
  moduleCard: {
    marginBottom: 16,
  },
  moduleHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 16,
    marginBottom: 16,
  },
  moduleInfo: {
    flex: 1,
  },
  moduleTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  moduleDescription: {
    fontSize: 14,
    color: '#6b7280',
    lineHeight: 20,
  },
  moduleButton: {
    alignSelf: 'flex-start',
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
  benefitsCard: {},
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
});
