import { useState } from 'react';
import {
  BookOpen,
  Youtube,
  CheckCircle,
  Award,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Play,
  Clock,
  FileText,
  Headphones,
  GraduationCap,
  Layers,
  Volume2
} from 'lucide-react';
import {
  mockEducationModules,
  mockBiosecurityFlashCards,
  mockAudioCapsules,
  mockArticles,
  mockVideoPlaylists
} from '../data/mockData';
import type { Quiz } from '../types';
import { GlowCard } from '../components/ui/glow-card';
import { GradientText } from '../components/ui/sparkles-text';
import { cn } from '../lib/utils';

type TabType = 'content' | 'quizzes';

const Education = () => {
  const [activeTab, setActiveTab] = useState<TabType>('content');
  const [selectedQuiz, setSelectedQuiz] = useState<Quiz | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [userAnswers, setUserAnswers] = useState<number[]>([]);
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [quizScore, setQuizScore] = useState(0);
  const [flippedCards, setFlippedCards] = useState<Set<string>>(new Set());
  const [flashcardPage, setFlashcardPage] = useState(0);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [selectedLanguage, setSelectedLanguage] = useState<'english' | 'hindi'>('english');

  const sampleQuiz: Quiz = {
    id: 'quiz-1',
    moduleId: '4',
    title: 'Biosecurity Practices Quiz',
    questions: [
      {
        id: 'q1',
        question: 'What is the recommended minimum gap between farm visits from external visitors?',
        options: ['12 hours', '24 hours', '48 hours', '72 hours'],
        correctAnswer: 1,
      },
      {
        id: 'q2',
        question: 'Which of the following is NOT a critical biosecurity measure?',
        options: [
          'Disinfecting vehicle wheels before entry',
          'QR code scanning for all visitors',
          'Feeding animals twice daily',
          'Maintaining vaccination records',
        ],
        correctAnswer: 2,
      },
      {
        id: 'q3',
        question: 'How often should poultry sheds be thoroughly cleaned and disinfected?',
        options: ['Daily', 'Weekly', 'Between batches', 'Monthly'],
        correctAnswer: 2,
      },
      {
        id: 'q4',
        question: 'What should you do if an animal shows signs of illness?',
        options: [
          'Wait and observe for a week',
          'Isolate immediately and contact vet',
          'Increase feed quantity',
          'Move to a different shed',
        ],
        correctAnswer: 1,
      },
      {
        id: 'q5',
        question: 'Which temperature range is normal for adult poultry?',
        options: ['38-39°C', '40.5-41.5°C', '42-43°C', '39-40°C'],
        correctAnswer: 1,
      },
    ],
  };

  const handleStartQuiz = () => {
    setSelectedQuiz(sampleQuiz);
    setCurrentQuestion(0);
    setUserAnswers([]);
    setQuizCompleted(false);
  };

  const handleAnswerSelect = (answerIndex: number) => {
    const newAnswers = [...userAnswers];
    newAnswers[currentQuestion] = answerIndex;
    setUserAnswers(newAnswers);
  };

  const handleNextQuestion = () => {
    if (currentQuestion < sampleQuiz.questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    } else {
      let score = 0;
      sampleQuiz.questions.forEach((q, idx) => {
        if (userAnswers[idx] === q.correctAnswer) score++;
      });
      setQuizScore(score);
      setQuizCompleted(true);
    }
  };

  const toggleFlashCard = (id: string) => {
    const newFlipped = new Set(flippedCards);
    if (newFlipped.has(id)) {
      newFlipped.delete(id);
    } else {
      newFlipped.add(id);
    }
    setFlippedCards(newFlipped);
  };

  const getCategoryColor = (category: string) => {
    const colors: Record<string, { bg: string; text: string; border: string }> = {
      health: { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200' },
      vaccination: { bg: 'bg-sky-50', text: 'text-sky-700', border: 'border-sky-200' },
      nutrition: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
      biosecurity: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
      records: { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' },
      Biosecurity: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
      Health: { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200' },
      Technology: { bg: 'bg-sky-50', text: 'text-sky-700', border: 'border-sky-200' },
      Poultry: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
      Pig: { bg: 'bg-pink-50', text: 'text-pink-700', border: 'border-pink-200' },
    };
    return colors[category] || { bg: 'bg-slate-50', text: 'text-slate-700', border: 'border-slate-200' };
  };

  // Biosecurity-related images from Picsum with specific IDs for consistency
  const flashcardImages = [
    'https://images.unsplash.com/photo-1584362917165-526a968579e8?w=400&h=300&fit=crop', // Hand washing
    'https://images.unsplash.com/photo-1516467508483-a7212febe31a?w=400&h=300&fit=crop', // Farm/quarantine
    'https://images.unsplash.com/photo-1500595046743-cd271d694d30?w=400&h=300&fit=crop', // Livestock
    'https://images.unsplash.com/photo-1548839140-29a749e1cf4d?w=400&h=300&fit=crop', // Water
    'https://images.unsplash.com/photo-1560493676-04071c5f467b?w=400&h=300&fit=crop', // Farm boots
    'https://images.unsplash.com/photo-1530836369250-ef72a3f5cda8?w=400&h=300&fit=crop', // Cleaning
    'https://images.unsplash.com/photo-1605152276897-4f618f831968?w=400&h=300&fit=crop', // Warning
    'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=400&h=300&fit=crop', // Feed storage
  ];

  const cardsPerPage = 3; // Show 3 cards at a time
  const totalPages = Math.ceil(mockBiosecurityFlashCards.length / cardsPerPage);

  const renderFlashCards = () => {
    const startIdx = flashcardPage * cardsPerPage;
    const currentCards = mockBiosecurityFlashCards.slice(startIdx, startIdx + cardsPerPage);

    return (
      <GlowCard glowColor="green" className="mb-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <Layers className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-slate-800">Biosecurity Flashcards</h3>
              <p className="text-xs text-slate-500">Tap any card to reveal the answer</p>
            </div>
          </div>
          <div className="px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200">
            <span className="text-sm font-semibold text-emerald-700">
              Page {flashcardPage + 1} of {totalPages}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {currentCards.map((card, idx) => {
            const globalIdx = startIdx + idx;
            const isFlipped = flippedCards.has(card.id);
            return (
              <div
                key={card.id}
                onClick={() => toggleFlashCard(card.id)}
                className="relative h-72 cursor-pointer perspective-1000"
              >
                <div className={cn(
                  "absolute inset-0 transition-all duration-500 preserve-3d",
                  isFlipped && "rotate-y-180"
                )}>
                  {/* Front - Full Image with Question Overlay */}
                  <div className={cn(
                    "absolute inset-0 backface-hidden rounded-2xl overflow-hidden",
                    "border-2 border-slate-200 hover:border-emerald-400 hover:shadow-xl transition-all"
                  )}>
                    {/* Full Height Image */}
                    <img
                      src={flashcardImages[globalIdx] || flashcardImages[0]}
                      onError={(event) => {
                        // Offline or blocked: use the picture that ships with the app
                        if (!event.currentTarget.src.endsWith('/Broiler.jpg')) event.currentTarget.src = '/Broiler.jpg';
                      }}
                      alt="Flashcard illustration"
                      className="w-full h-full object-cover"
                    />
                    {/* Dark Gradient Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
                    {/* Question Text */}
                    <div className="absolute bottom-0 left-0 right-0 p-4">
                      <p className="text-white font-semibold text-sm leading-snug line-clamp-4 drop-shadow-lg">
                        {card.question}
                      </p>
                    </div>
                  </div>

                  {/* Back - Answer */}
                  <div className={cn(
                    "absolute inset-0 backface-hidden rounded-2xl p-5 flex flex-col rotate-y-180",
                    "bg-gradient-to-br from-emerald-500 to-teal-600"
                  )}>
                    <div className="flex-1 flex flex-col items-center justify-center overflow-y-auto">
                      <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center mb-4">
                        <CheckCircle className="w-6 h-6 text-white" />
                      </div>
                      <p className="text-white font-medium text-center text-sm leading-relaxed">
                        {card.answer}
                      </p>
                    </div>
                    <div className="pt-3 border-t border-white/20 mt-2">
                      <p className="text-xs text-emerald-100 text-center font-medium">Tap to flip back</p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-between mt-6 pt-4 border-t border-slate-100">
          <button
            onClick={() => setFlashcardPage(prev => Math.max(0, prev - 1))}
            disabled={flashcardPage === 0}
            className={cn(
              "flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium transition-all",
              flashcardPage === 0
                ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            )}
          >
            <ChevronLeft className="w-4 h-4" />
            Previous
          </button>

          <div className="flex gap-2">
            {Array.from({ length: totalPages }).map((_, idx) => (
              <button
                key={idx}
                onClick={() => setFlashcardPage(idx)}
                className={cn(
                  "w-3 h-3 rounded-full transition-all",
                  idx === flashcardPage
                    ? "bg-emerald-500 scale-110"
                    : "bg-slate-300 hover:bg-slate-400"
                )}
              />
            ))}
          </div>

          <button
            onClick={() => setFlashcardPage(prev => Math.min(totalPages - 1, prev + 1))}
            disabled={flashcardPage === totalPages - 1}
            className={cn(
              "flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium transition-all",
              flashcardPage === totalPages - 1
                ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                : "bg-gradient-to-r from-emerald-500 to-teal-500 text-white hover:shadow-lg hover:shadow-emerald-500/30"
            )}
          >
            Next
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </GlowCard>
    );
  };

  /** Reads the capsule aloud with the browser's voice; a second click stops it */
  const playCapsule = (capsule: (typeof mockAudioCapsules)[number]) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    if (playingId === capsule.id) return setPlayingId(null);
    const isHindi = selectedLanguage === 'hindi';
    const utterance = new SpeechSynthesisUtterance(isHindi ? capsule.contentHindi : capsule.content);
    utterance.lang = isHindi ? 'hi-IN' : 'en-IN';
    utterance.onend = () => setPlayingId(null);
    window.speechSynthesis.speak(utterance);
    setPlayingId(capsule.id);
  };

  const renderAudioCapsules = () => (
    <GlowCard glowColor="green" className="mb-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center shadow-lg shadow-amber-500/20">
            <Headphones className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="font-bold text-slate-800">Audio Capsules</h3>
            <p className="text-xs text-slate-500">Learn in Hindi & English</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setSelectedLanguage('english')}
            className={cn(
              "px-3 py-1.5 rounded-lg text-sm font-medium transition-all",
              selectedLanguage === 'english'
                ? "bg-emerald-500 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            )}
          >
            English
          </button>
          <button
            onClick={() => setSelectedLanguage('hindi')}
            className={cn(
              "px-3 py-1.5 rounded-lg text-sm font-medium transition-all",
              selectedLanguage === 'hindi'
                ? "bg-emerald-500 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            )}
          >
            हिंदी
          </button>
        </div>
      </div>
      <div className="space-y-3">
        {mockAudioCapsules.map((capsule) => (
          <button
            type="button"
            key={capsule.id}
            onClick={() => playCapsule(capsule)}
            aria-pressed={playingId === capsule.id}
            className="w-full text-left flex items-center gap-4 p-4 rounded-xl bg-slate-50 hover:bg-slate-100 transition-all group cursor-pointer border border-slate-200"
          >
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center shadow-lg shadow-amber-500/20 group-hover:scale-105 transition-transform">
              <Volume2 className="w-5 h-5 text-white" />
            </div>
            <div className="flex-1">
              <h4 className="font-semibold text-slate-800">
                {selectedLanguage === 'english' ? capsule.title : capsule.titleHindi}
              </h4>
              <p className="text-sm text-slate-500 line-clamp-1">
                {selectedLanguage === 'english' ? capsule.content : capsule.contentHindi}
              </p>
            </div>
            <div className="flex items-center gap-2 text-slate-500">
              <Clock className="w-4 h-4" />
              <span className="text-sm">{capsule.duration}s</span>
            </div>
          </button>
        ))}
      </div>
    </GlowCard>
  );

  const renderArticles = () => (
    <GlowCard glowColor="green" className="mb-8">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 to-blue-500 flex items-center justify-center shadow-lg shadow-sky-500/20">
          <FileText className="w-5 h-5 text-white" />
        </div>
        <div>
          <h3 className="font-bold text-slate-800">Articles & Resources</h3>
          <p className="text-xs text-slate-500">Expert-backed content</p>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {mockArticles.map((article) => {
          const categoryStyle = getCategoryColor(article.category);
          return (
            <a
              key={article.id}
              href={article.articleUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group p-4 rounded-xl bg-white border-2 border-slate-200 hover:border-emerald-300 hover:shadow-lg transition-all"
            >
              <div className="flex items-center gap-2 mb-3">
                <span className={cn("px-2 py-1 rounded-lg text-xs font-medium", categoryStyle.bg, categoryStyle.text)}>
                  {article.category}
                </span>
                <span className="text-xs text-slate-500 flex items-center gap-1">
                  <Clock className="w-3 h-3" /> {article.readTime} min
                </span>
              </div>
              <h4 className="font-semibold text-slate-800 mb-2 group-hover:text-emerald-600 transition-colors line-clamp-2">
                {article.title}
              </h4>
              <p className="text-sm text-slate-500 line-clamp-2 mb-3">{article.summary}</p>
              <div className="flex items-center gap-1 text-emerald-600 text-sm font-medium">
                Read Article <ExternalLink className="w-3.5 h-3.5" />
              </div>
            </a>
          );
        })}
      </div>
    </GlowCard>
  );

  const renderVideoPlaylists = () => (
    <GlowCard glowColor="green" className="mb-8">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-500 to-rose-500 flex items-center justify-center shadow-lg shadow-red-500/20">
          <Youtube className="w-5 h-5 text-white" />
        </div>
        <div>
          <h3 className="font-bold text-slate-800">Video Playlists</h3>
          <p className="text-xs text-slate-500">Curated YouTube content</p>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {mockVideoPlaylists.map((playlist) => {
          const categoryStyle = getCategoryColor(playlist.category);
          return (
            <a
              key={playlist.id}
              href={playlist.playlistUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative overflow-hidden rounded-xl bg-slate-900 hover:scale-[1.02] transition-all"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-slate-800 to-slate-900" />
              <div className="relative p-5">
                <div className="text-4xl mb-4">{playlist.thumbnailEmoji}</div>
                <div className="flex items-center gap-2 mb-2">
                  <span className={cn("px-2 py-0.5 rounded text-xs font-medium", categoryStyle.bg, categoryStyle.text)}>
                    {playlist.category}
                  </span>
                  <span className="text-xs text-slate-400">{playlist.language}</span>
                </div>
                <h4 className="font-bold text-white mb-1">{playlist.title}</h4>
                <p className="text-sm text-slate-400 mb-3">{playlist.description}</p>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-400">{playlist.videoCount} videos</span>
                  <span className="text-slate-400">{playlist.duration}</span>
                </div>
                <div className="absolute top-4 right-4 w-10 h-10 rounded-full bg-red-600 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <Play className="w-5 h-5 text-white ml-0.5" />
                </div>
              </div>
            </a>
          );
        })}
      </div>
    </GlowCard>
  );

  const renderLearningModules = () => (
    <GlowCard glowColor="green" className="mb-8">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
          <BookOpen className="w-5 h-5 text-white" />
        </div>
        <div>
          <h3 className="font-bold text-slate-800">Learning Modules</h3>
          <p className="text-xs text-slate-500">Comprehensive courses</p>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {mockEducationModules.map((module) => {
          const categoryStyle = getCategoryColor(module.category);
          return (
            <div
              key={module.id}
              className="p-5 rounded-xl bg-white border-2 border-slate-200 hover:border-emerald-300 hover:shadow-lg transition-all group"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/20 group-hover:scale-105 transition-transform">
                  <BookOpen className="text-white" size={24} />
                </div>
                {module.completed && (
                  <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 text-emerald-600">
                    <CheckCircle className="w-4 h-4" />
                    <span className="text-xs font-medium">Done</span>
                  </div>
                )}
              </div>
              <h4 className="font-bold text-slate-800 mb-2">{module.title}</h4>
              <p className="text-sm text-slate-500 mb-4 line-clamp-2">{module.description}</p>
              <div className="flex items-center gap-2 mb-4">
                <span className={cn("px-2 py-1 rounded-lg text-xs font-medium capitalize", categoryStyle.bg, categoryStyle.text)}>
                  {module.category}
                </span>
              </div>
              {module.youtubePlaylist ? (
                <a
                  href={module.youtubePlaylist}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-500 text-white py-2.5 px-4 rounded-xl font-medium hover:shadow-lg hover:shadow-emerald-500/30 transition-all"
                >
                  <Youtube size={18} />
                  <span>Start Learning</span>
                </a>
              ) : (
                <button className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-500 text-white py-2.5 px-4 rounded-xl font-medium hover:shadow-lg hover:shadow-emerald-500/30 transition-all">
                  <Youtube size={18} />
                  <span>Start Learning</span>
                </button>
              )}
            </div>
          );
        })}
      </div>
    </GlowCard>
  );

  return (
    <div className="min-h-screen pt-5">
      <div className="space-y-8 pb-8">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/30">
              <GraduationCap className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-slate-800 tracking-tight">
                <GradientText>Education Center</GradientText>
              </h1>
              <p className="text-slate-500 mt-1">
                Learn best practices for livestock management
              </p>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex gap-2 p-1 bg-slate-100 rounded-xl w-fit">
          {[
            { id: 'content', label: 'Learning Content', icon: BookOpen },
            { id: 'quizzes', label: 'Quizzes & Tests', icon: Award },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as TabType)}
                className={cn(
                  "flex items-center gap-2 px-5 py-2.5 rounded-lg font-medium transition-all",
                  activeTab === tab.id
                    ? "bg-white text-emerald-600 shadow-sm"
                    : "text-slate-600 hover:text-slate-800"
                )}
              >
                <Icon size={18} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content Tab */}
        {activeTab === 'content' && (
          <div>
            {renderFlashCards()}
            {renderAudioCapsules()}
            {renderArticles()}
            {renderVideoPlaylists()}
            {renderLearningModules()}

            {/* CTA to Quiz */}
            <div className="rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 border-2 border-emerald-200 p-8 text-center">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-emerald-500/30">
                <Award className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-slate-800 mb-2">Ready for the Quiz?</h3>
              <p className="text-slate-600 mb-6 max-w-lg mx-auto">
                Test your knowledge on biosecurity practices and earn completion points!
              </p>
              <button
                onClick={() => setActiveTab('quizzes')}
                className="px-8 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl font-semibold hover:shadow-lg hover:shadow-emerald-500/30 transition-all"
              >
                Start Quiz Now
              </button>
            </div>
          </div>
        )}

        {/* Quizzes Tab */}
        {activeTab === 'quizzes' && !selectedQuiz && (
          <div className="space-y-8">
            <div className="rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 p-8 text-center border-2 border-emerald-200">
              <div className="w-16 h-16 rounded-full bg-white flex items-center justify-center mx-auto mb-6 shadow-lg">
                <Award className="w-8 h-8 text-emerald-600" />
              </div>
              <h3 className="text-2xl font-bold text-slate-800 mb-3">Test Your Knowledge</h3>
              <p className="text-slate-600 max-w-2xl mx-auto">
                Challenge yourself with interactive quizzes and track your progress in livestock management
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[
                { title: 'Biosecurity Practices', questions: 5, duration: '5 min', category: 'biosecurity', difficulty: 'Beginner' },
                { title: 'Animal Health Basics', questions: 8, duration: '8 min', category: 'health', difficulty: 'Intermediate' },
                { title: 'Vaccination Schedule', questions: 6, duration: '6 min', category: 'vaccination', difficulty: 'Beginner' },
                { title: 'Nutrition & Feeding', questions: 7, duration: '7 min', category: 'nutrition', difficulty: 'Advanced' },
              ].map((quiz, idx) => {
                const categoryStyle = getCategoryColor(quiz.category);
                return (
                  <GlowCard key={idx} glowColor="green">
                    <div className="flex items-start justify-between mb-4">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                        <Award className="w-6 h-6 text-white" />
                      </div>
                      <span className={cn("px-3 py-1 text-xs font-medium rounded-full", categoryStyle.bg, categoryStyle.text)}>
                        {quiz.difficulty}
                      </span>
                    </div>
                    <h4 className="text-lg font-bold text-slate-800 mb-4">{quiz.title}</h4>
                    <div className="grid grid-cols-2 gap-4 mb-6">
                      <div className="text-center p-3 bg-slate-50 rounded-xl">
                        <div className="text-xl font-bold text-slate-800">{quiz.questions}</div>
                        <div className="text-sm text-slate-500">Questions</div>
                      </div>
                      <div className="text-center p-3 bg-slate-50 rounded-xl">
                        <div className="text-xl font-bold text-slate-800">{quiz.duration}</div>
                        <div className="text-sm text-slate-500">Duration</div>
                      </div>
                    </div>
                    <button
                      onClick={handleStartQuiz}
                      className="w-full py-3 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl font-semibold hover:shadow-lg hover:shadow-emerald-500/30 transition-all"
                    >
                      Start Quiz
                    </button>
                  </GlowCard>
                );
              })}
            </div>
          </div>
        )}

        {/* Quiz In Progress */}
        {activeTab === 'quizzes' && selectedQuiz && !quizCompleted && (
          <div className="max-w-3xl mx-auto space-y-6">
            <GlowCard glowColor="green">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-slate-800">{selectedQuiz.title}</h3>
                <div className="flex items-center gap-3">
                  <span className="text-sm text-slate-600">
                    {currentQuestion + 1} of {selectedQuiz.questions.length}
                  </span>
                  <div className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-sm font-semibold">
                    {Math.round(((currentQuestion + 1) / selectedQuiz.questions.length) * 100)}%
                  </div>
                </div>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all duration-500"
                  style={{ width: `${((currentQuestion + 1) / selectedQuiz.questions.length) * 100}%` }}
                />
              </div>
            </GlowCard>

            <div className="rounded-2xl bg-gradient-to-br from-slate-50 to-emerald-50 border-2 border-slate-200 p-8">
              <div className="text-center mb-8">
                <div className="w-14 h-14 rounded-full bg-white flex items-center justify-center mx-auto mb-4 shadow-lg">
                  <span className="text-xl font-bold text-emerald-600">Q{currentQuestion + 1}</span>
                </div>
                <h4 className="text-lg font-semibold text-slate-800 leading-relaxed">
                  {selectedQuiz.questions[currentQuestion].question}
                </h4>
              </div>

              <div className="space-y-3">
                {selectedQuiz.questions[currentQuestion].options.map((option, idx) => {
                  const isSelected = userAnswers[currentQuestion] === idx;
                  const optionLabels = ['A', 'B', 'C', 'D'];
                  return (
                    <button
                      key={idx}
                      onClick={() => handleAnswerSelect(idx)}
                      className={cn(
                        "w-full p-4 text-left border-2 rounded-xl transition-all",
                        isSelected
                          ? "border-emerald-400 bg-emerald-50"
                          : "border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50 bg-white"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <div className={cn(
                          "w-9 h-9 border-2 rounded-full flex items-center justify-center text-sm font-semibold transition-all",
                          isSelected
                            ? "border-emerald-500 bg-emerald-500 text-white"
                            : "border-slate-300 text-slate-600"
                        )}>
                          {optionLabels[idx]}
                        </div>
                        <span className={cn(isSelected ? "text-emerald-900 font-medium" : "text-slate-700")}>
                          {option}
                        </span>
                        {isSelected && <CheckCircle className="w-5 h-5 text-emerald-600 ml-auto" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-between items-center">
              <button
                onClick={() => setSelectedQuiz(null)}
                className="px-6 py-2.5 bg-slate-100 text-slate-700 rounded-xl font-medium hover:bg-slate-200 transition-all"
              >
                Exit Quiz
              </button>
              <div className="flex items-center gap-4">
                <span className="text-sm text-slate-500">
                  {userAnswers[currentQuestion] !== undefined ? 'Answer selected' : 'Select an answer'}
                </span>
                <button
                  onClick={handleNextQuestion}
                  disabled={userAnswers[currentQuestion] === undefined}
                  className={cn(
                    "px-6 py-2.5 rounded-xl font-semibold transition-all",
                    userAnswers[currentQuestion] !== undefined
                      ? "bg-gradient-to-r from-emerald-500 to-teal-500 text-white hover:shadow-lg hover:shadow-emerald-500/30"
                      : "bg-slate-200 text-slate-400 cursor-not-allowed"
                  )}
                >
                  {currentQuestion < selectedQuiz.questions.length - 1 ? 'Next Question' : 'Finish Quiz'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Quiz Completed */}
        {activeTab === 'quizzes' && selectedQuiz && quizCompleted && (
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="text-center">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-emerald-100 to-teal-100 flex items-center justify-center mx-auto mb-4">
                <Award className="w-10 h-10 text-emerald-600" />
              </div>
              <h3 className="text-2xl font-bold text-slate-800 mb-2">Quiz Completed!</h3>
              <p className="text-slate-600">Great job on completing the {selectedQuiz.title}</p>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 p-8 text-center border-2 border-emerald-200">
              <div className="text-5xl font-bold text-slate-800 mb-2">
                {quizScore}/{selectedQuiz.questions.length}
              </div>
              <div className="text-xl font-semibold text-slate-700 mb-4">
                {Math.round((quizScore / selectedQuiz.questions.length) * 100)}% Score
              </div>
              <div className="flex justify-center gap-8 text-sm">
                <div className="text-center">
                  <div className="font-bold text-emerald-600 text-lg">{quizScore}</div>
                  <div className="text-slate-500">Correct</div>
                </div>
                <div className="text-center">
                  <div className="font-bold text-rose-500 text-lg">{selectedQuiz.questions.length - quizScore}</div>
                  <div className="text-slate-500">Incorrect</div>
                </div>
              </div>
            </div>

            <div className="flex gap-4">
              <button
                onClick={handleStartQuiz}
                className="flex-1 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl font-semibold hover:shadow-lg hover:shadow-emerald-500/30 transition-all"
              >
                Retake Quiz
              </button>
              <button
                onClick={() => {
                  setSelectedQuiz(null);
                  setQuizCompleted(false);
                }}
                className="flex-1 py-3 bg-slate-100 text-slate-700 rounded-xl font-semibold hover:bg-slate-200 transition-all"
              >
                Back to Quizzes
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Education;
