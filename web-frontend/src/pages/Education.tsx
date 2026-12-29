import { ReactNode, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Clock, ExternalLink, Square, Volume2, Youtube } from 'lucide-react';
import {
  mockEducationModules,
  mockBiosecurityFlashCards,
  mockAudioCapsules,
  mockArticles,
  mockVideoPlaylists
} from '../data/mockData';
import type { Quiz } from '../types';
import { PageHead } from '../components/shared/PageHead';
import { Tabs } from '../components/shared/Tabs';
import { cn } from '../lib/utils';

type TabType = 'content' | 'quizzes';

const TABS = [
  { id: 'content', label: 'Learning Content' },
  { id: 'quizzes', label: 'Quizzes & Tests' },
] as const;

const QUIZZES = [
  { title: 'Biosecurity Practices', questions: 5, duration: '5 min', difficulty: 'Beginner' },
  { title: 'Animal Health Basics', questions: 8, duration: '8 min', difficulty: 'Intermediate' },
  { title: 'Vaccination Schedule', questions: 6, duration: '6 min', difficulty: 'Beginner' },
  { title: 'Nutrition & Feeding', questions: 7, duration: '7 min', difficulty: 'Advanced' },
];

const SectionHead = ({ title, note, children }: { title: string; note: string; children?: ReactNode }) => (
  <div className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
    <div>
      <h3 className="font-display text-2xl font-medium leading-tight">{title}</h3>
      <p className="text-stone">{note}</p>
    </div>
    {children}
  </div>
);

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
      <section className="pt-8">
        <SectionHead title="Biosecurity Flashcards" note="Tap any card to reveal the answer">
          <p className="text-stone">Page {flashcardPage + 1} of {totalPages}</p>
        </SectionHead>

        <div className="grid gap-5 sm:grid-cols-2 md:grid-cols-3">
          {currentCards.map((card, idx) => {
            const globalIdx = startIdx + idx;
            const isFlipped = flippedCards.has(card.id);
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => toggleFlashCard(card.id)}
                aria-pressed={isFlipped}
                className={cn('flex min-h-[19rem] flex-col border text-left transition-colors', isFlipped ? 'border-ink bg-brick-wash' : 'border-rule hover:border-ink')}
              >
                {isFlipped ? (
                  <>
                    <span className="flex-1 p-5 text-lg leading-relaxed">{card.answer}</span>
                    <span className="border-t border-rule px-5 py-3 text-stone">Tap to flip back</span>
                  </>
                ) : (
                  <>
                    <img
                      src={flashcardImages[globalIdx] || flashcardImages[0]}
                      onError={(event) => {
                        // Offline or blocked: use the picture that ships with the app
                        if (!event.currentTarget.src.endsWith('/Broiler.jpg')) event.currentTarget.src = '/Broiler.jpg';
                      }}
                      alt="Flashcard illustration"
                      className="h-40 w-full flex-none object-cover"
                    />
                    <span className="flex-1 border-t border-rule p-5 text-lg font-semibold leading-snug">{card.question}</span>
                  </>
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-5 flex items-center justify-between gap-3">
          <button onClick={() => setFlashcardPage(prev => Math.max(0, prev - 1))} disabled={flashcardPage === 0} className="btn-outline">
            <ArrowLeft className="h-[18px] w-[18px]" aria-hidden /> Previous
          </button>
          <div className="flex">
            {Array.from({ length: totalPages }).map((_, idx) => (
              <button
                key={idx}
                onClick={() => setFlashcardPage(idx)}
                aria-label={`Cards page ${idx + 1}`}
                aria-current={idx === flashcardPage ? 'page' : undefined}
                className={cn('min-h-[44px] min-w-[36px] font-display text-xl hover:text-brick', idx === flashcardPage ? 'text-ink underline decoration-2 underline-offset-[6px]' : 'text-stone')}
              >
                {idx + 1}
              </button>
            ))}
          </div>
          <button onClick={() => setFlashcardPage(prev => Math.min(totalPages - 1, prev + 1))} disabled={flashcardPage === totalPages - 1} className="btn-outline">
            Next <ArrowRight className="h-[18px] w-[18px]" aria-hidden />
          </button>
        </div>
      </section>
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
    <section className="pt-12">
      <SectionHead title="Audio Capsules" note="Learn in Hindi & English">
        <div className="flex gap-2">
          {([['english', 'English'], ['hindi', 'हिंदी']] as const).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setSelectedLanguage(id)}
              aria-pressed={selectedLanguage === id}
              className={cn('min-h-[44px] border px-4 font-medium transition-colors', selectedLanguage === id ? 'border-ink bg-ink text-white' : 'border-stone hover:border-ink')}
            >
              {label}
            </button>
          ))}
        </div>
      </SectionHead>
      <ul className="border-b border-rule">
        {mockAudioCapsules.map((capsule) => {
          const isPlaying = playingId === capsule.id;
          return (
            <li key={capsule.id} className="border-t border-rule">
              <button type="button" onClick={() => playCapsule(capsule)} aria-pressed={isPlaying} className="group flex w-full items-start gap-4 py-3.5 text-left">
                {isPlaying ? <Square className="mt-1 h-5 w-5 flex-none fill-current text-brick" aria-hidden /> : <Volume2 className="mt-1 h-5 w-5 flex-none" aria-hidden />}
                <span className="min-w-0 flex-1 leading-snug">
                  <h4 className={cn('text-lg font-semibold group-hover:text-brick', isPlaying && 'text-brick')}>
                    {selectedLanguage === 'english' ? capsule.title : capsule.titleHindi}
                  </h4>
                  <span className={cn('block text-stone', !isPlaying && 'line-clamp-1')}>
                    {selectedLanguage === 'english' ? capsule.content : capsule.contentHindi}
                  </span>
                </span>
                <span className="mt-0.5 flex-none text-stone">{capsule.duration}s</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );

  const renderArticles = () => (
    <section className="pt-12">
      <SectionHead title="Articles & Resources" note="Expert-backed content" />
      <div className="grid border-y border-rule md:grid-cols-3">
        {mockArticles.map((article) => (
          <a
            key={article.id}
            href={article.articleUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex flex-col border-rule py-5 max-md:border-t max-md:first:border-t-0 md:border-l md:px-5 md:first:border-l-0 md:first:pl-0 md:[&:nth-child(3n+1)]:border-l-0 md:[&:nth-child(3n+1)]:pl-0 md:[&:nth-child(n+4)]:border-t"
          >
            <span className="flex items-center gap-1.5 text-stone">{article.category}, <Clock className="h-4 w-4" aria-hidden /> {article.readTime} min</span>
            <h4 className="mt-1 text-lg font-semibold leading-snug group-hover:text-brick">{article.title}</h4>
            <span className="mb-3 mt-1 line-clamp-2 leading-normal">{article.summary}</span>
            <span className="mt-auto flex items-center gap-2 font-medium text-brick">Read Article <ExternalLink className="h-4 w-4" aria-hidden /></span>
          </a>
        ))}
      </div>
    </section>
  );

  const renderVideoPlaylists = () => (
    <section className="pt-12">
      <SectionHead title="Video Playlists" note="Curated YouTube content" />
      <ul className="border-b border-rule">
        {mockVideoPlaylists.map((playlist) => (
          <li key={playlist.id} className="border-t border-rule">
            <a href={playlist.playlistUrl} target="_blank" rel="noopener noreferrer" className="group grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-4 py-4 leading-snug md:grid-cols-[1.75rem_minmax(0,1fr)_auto]">
              <Youtube className="mt-0.5 h-6 w-6" strokeWidth={1.6} aria-hidden />
              <div>
                <h4 className="text-lg font-semibold group-hover:text-brick">{playlist.title}</h4>
                <p>{playlist.description}</p>
                <p className="text-stone">{playlist.category}, {playlist.language}</p>
              </div>
              <p className="text-stone max-md:col-start-2 md:text-right">{playlist.videoCount} videos<span className="md:hidden">, </span><span className="md:block">{playlist.duration}</span></p>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );

  const renderLearningModules = () => (
    <section className="pt-12">
      <SectionHead title="Learning Modules" note="Comprehensive courses" />
      <ul className="border-b border-rule">
        {mockEducationModules.map((module) => {
          const start = <><Youtube className="h-[18px] w-[18px]" aria-hidden /> Start Learning</>;
          return (
            <li key={module.id} className="grid items-center gap-x-8 gap-y-3 border-t border-rule py-4 md:grid-cols-[minmax(0,1fr)_auto]">
              <div className="leading-snug">
                <h4 className="text-lg font-semibold">{module.title}</h4>
                <p className="max-w-[80ch] leading-normal">{module.description}</p>
                <p className="flex items-center gap-3 text-stone">
                  <span className="capitalize">{module.category}</span>
                  {module.completed && <span className="flex items-center gap-1 font-medium text-leaf"><Check className="h-4 w-4" aria-hidden />Done</span>}
                </p>
              </div>
              {module.youtubePlaylist ? (
                <a href={module.youtubePlaylist} target="_blank" rel="noopener noreferrer" className="btn-outline justify-self-start">{start}</a>
              ) : (
                <button className="btn-outline justify-self-start">{start}</button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );

  const progress = selectedQuiz ? Math.round(((currentQuestion + 1) / selectedQuiz.questions.length) * 100) : 0;

  return (
    <div>
      <PageHead title="Education Center" note="Learn best practices for livestock management" />
      <Tabs tabs={TABS} active={activeTab} onChange={setActiveTab} />

      {activeTab === 'content' && (
        <>
          {renderFlashCards()}
          {renderAudioCapsules()}
          {renderArticles()}
          {renderVideoPlaylists()}
          {renderLearningModules()}

          <section className="mt-12 flex flex-wrap items-center justify-between gap-x-10 gap-y-4 bg-brick-wash px-5 py-7 sm:px-8">
            <div>
              <h3 className="font-display text-[26px] font-medium leading-tight">Ready for the Quiz?</h3>
              <p className="mt-1 max-w-[60ch] leading-normal">Test your knowledge on biosecurity practices and earn completion points!</p>
            </div>
            <button onClick={() => setActiveTab('quizzes')} className="btn-primary">Start Quiz Now</button>
          </section>
        </>
      )}

      {activeTab === 'quizzes' && !selectedQuiz && (
        <section className="pt-8">
          <SectionHead title="Test Your Knowledge" note="Challenge yourself with interactive quizzes and track your progress in livestock management" />
          <ul className="border-b border-rule">
            {QUIZZES.map((quiz) => (
              <li key={quiz.title} className="grid items-center gap-x-8 gap-y-3 border-t border-rule py-4 sm:grid-cols-[minmax(0,1fr)_7rem_7rem_auto]">
                <div className="leading-snug">
                  <h4 className="text-lg font-semibold">{quiz.title}</h4>
                  <p className="text-stone">{quiz.difficulty}</p>
                </div>
                <p><span className="font-display text-[22px] font-medium">{quiz.questions}</span> <span className="text-stone">Questions</span></p>
                <p><span className="font-display text-[22px] font-medium">{quiz.duration}</span> <span className="text-stone sm:sr-only">Duration</span></p>
                <button onClick={handleStartQuiz} className="btn-primary justify-self-start">Start Quiz</button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {activeTab === 'quizzes' && selectedQuiz && !quizCompleted && (
        <section className="mx-auto max-w-3xl pt-8">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <h3 className="section-title">{selectedQuiz.title}</h3>
            <p className="text-stone">{currentQuestion + 1} of {selectedQuiz.questions.length}, {progress}%</p>
          </div>
          <div aria-hidden className="mt-3 h-[3px] bg-rule"><div className="h-full bg-ink transition-[width] duration-200" style={{ width: `${progress}%` }} /></div>

          <h4 className="mt-8 max-w-[34ch] font-display text-[27px] font-medium leading-tight">
            <span className="sr-only">Q{currentQuestion + 1} </span>{selectedQuiz.questions[currentQuestion].question}
          </h4>
          <div className="mt-6 border-b border-rule">
            {selectedQuiz.questions[currentQuestion].options.map((option, idx) => {
              const isSelected = userAnswers[currentQuestion] === idx;
              return (
                <button
                  key={idx}
                  onClick={() => handleAnswerSelect(idx)}
                  aria-pressed={isSelected}
                  className={cn('flex min-h-[56px] w-full items-center gap-4 border-t border-rule px-3 py-3 text-left text-lg leading-snug transition-colors', isSelected ? 'bg-brick-wash font-semibold' : 'hover:bg-brick-wash')}
                >
                  <span className="w-6 flex-none font-display text-xl">{['A', 'B', 'C', 'D'][idx]}</span>
                  <span className="flex-1">{option}</span>
                  {isSelected && <Check className="h-5 w-5 flex-none" aria-hidden />}
                </button>
              );
            })}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <button onClick={() => setSelectedQuiz(null)} className="btn-outline">Exit Quiz</button>
            <div className="flex flex-wrap items-center gap-4">
              <span className="text-stone">{userAnswers[currentQuestion] !== undefined ? 'Answer selected' : 'Select an answer'}</span>
              <button onClick={handleNextQuestion} disabled={userAnswers[currentQuestion] === undefined} className="btn-primary">
                {currentQuestion < selectedQuiz.questions.length - 1 ? 'Next Question' : 'Finish Quiz'}
              </button>
            </div>
          </div>
        </section>
      )}

      {activeTab === 'quizzes' && selectedQuiz && quizCompleted && (
        <section className="mx-auto max-w-3xl pt-10">
          <h3 className="font-display text-[34px] font-medium leading-tight">Quiz Completed!</h3>
          <p className="mt-1 text-lg">Great job on completing the {selectedQuiz.title}</p>
          <div className="mt-7 grid border-b border-t-[1.5px] border-b-rule border-t-ink sm:grid-cols-[1.4fr_1fr_1fr]">
            <div className="py-5">
              <p className="font-display text-[52px] leading-none">{quizScore}/{selectedQuiz.questions.length}</p>
              <p className="mt-2 text-lg font-semibold">{Math.round((quizScore / selectedQuiz.questions.length) * 100)}% Score</p>
            </div>
            <div className="border-rule py-5 max-sm:border-t sm:border-l sm:pl-5"><p className="font-display text-[32px] leading-tight text-leaf">{quizScore}</p><p className="text-stone">Correct</p></div>
            <div className="border-rule py-5 max-sm:border-t sm:border-l sm:pl-5"><p className="font-display text-[32px] leading-tight text-brick">{selectedQuiz.questions.length - quizScore}</p><p className="text-stone">Incorrect</p></div>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <button onClick={handleStartQuiz} className="btn-primary">Retake Quiz</button>
            <button onClick={() => { setSelectedQuiz(null); setQuizCompleted(false); }} className="btn-outline">Back to Quizzes</button>
          </div>
        </section>
      )}
    </div>
  );
};

export default Education;
