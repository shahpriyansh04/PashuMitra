import { useState } from 'react';
import { BookOpen, Youtube, FileText, CheckCircle, Award, ExternalLink } from 'lucide-react';
import { mockEducationModules } from '../data/mockData';
import type { Quiz } from '../types';

type TabType = 'modules' | 'quizzes';

const Education = () => {
  const [activeTab, setActiveTab] = useState<TabType>('modules');
  const [selectedQuiz, setSelectedQuiz] = useState<Quiz | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [userAnswers, setUserAnswers] = useState<number[]>([]);
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [quizScore, setQuizScore] = useState(0);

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
      sampleQuiz.questions.forEach((
        q: Quiz['questions'][number],
        idx: number
      ) => {
        if (userAnswers[idx] === q.correctAnswer) score++;
      });
      setQuizScore(score);
      setQuizCompleted(true);
    }
  };

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      health: 'red',
      vaccination: 'blue',
      nutrition: 'orange',
      biosecurity: 'green',
      records: 'purple',
    };
    return colors[category] || 'slate';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-800">Education Center</h1>
        <p className="text-slate-600 mt-1">Learn best practices for livestock management</p>
      </div>

      <div className="bg-white rounded-lg shadow-md">
        <div className="border-b border-gray-200">
          <div className="flex space-x-4 px-6">
            {[
              { id: 'modules', label: 'Learning Modules', icon: BookOpen },
              { id: 'quizzes', label: 'Quizzes & Tests', icon: Award },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as TabType)}
                  className={`flex items-center space-x-2 px-4 py-4 border-b-2 font-medium transition-colors ${activeTab === tab.id
                    ? 'border-green-600 text-green-600'
                    : 'border-transparent text-gray-600 hover:text-gray-900'
                    }`}
                >
                  <Icon size={20} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-6">
          {activeTab === 'modules' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {mockEducationModules.map((module) => (
                <div
                  key={module.id}
                  className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-lg transition-shadow"
                >
                  <div className="bg-green-100 w-12 h-12 rounded-full flex items-center justify-center mb-4">
                    <BookOpen className="text-green-600" size={24} />
                  </div>
                  <h3 className="font-semibold text-gray-900 mb-2">{module.title}</h3>
                  <p className="text-sm text-gray-600 mb-4">{module.description}</p>
                  <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
                    <span>12 lessons</span>
                    <span>2 hours</span>
                  </div>
                  <div className="flex items-center space-x-2 mb-4">
                    {module.completed && (
                      <CheckCircle className="w-5 h-5 text-green-600" />
                    )}
                    <span className={`px-3 py-1 text-sm rounded-full capitalize ${getCategoryColor(module.category) === 'red' ? 'bg-red-100 text-red-700' :
                      getCategoryColor(module.category) === 'blue' ? 'bg-blue-100 text-blue-700' :
                        getCategoryColor(module.category) === 'orange' ? 'bg-orange-100 text-orange-700' :
                          getCategoryColor(module.category) === 'green' ? 'bg-green-100 text-green-700' :
                            getCategoryColor(module.category) === 'purple' ? 'bg-purple-100 text-purple-700' :
                              'bg-slate-100 text-slate-700'
                      }`}>
                      {module.category}
                    </span>
                  </div>
                  {module.youtubePlaylist ? (
                    <a
                      href={module.youtubePlaylist}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full flex items-center justify-center space-x-2 bg-green-600 text-white py-2 px-4 rounded-md hover:bg-green-700 transition-colors"
                    >
                      <Youtube size={18} />
                      <span>Start Learning</span>
                    </a>
                  ) : (
                    <button className="w-full flex items-center justify-center space-x-2 bg-green-600 text-white py-2 px-4 rounded-md hover:bg-green-700 transition-colors">
                      <Youtube size={18} />
                      <span>Start Learning</span>
                    </button>
                  )}
                  {module.articles && module.articles.length > 0 && (
                    <div className="mt-3 space-y-1">
                      {module.articles.map((article, idx) => (
                        <a
                          key={idx}
                          href={article.url}
                          className="flex items-center space-x-2 text-sm text-blue-600 hover:text-blue-800"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>{article.title}</span>
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              <div className="bg-gradient-to-br from-blue-50 to-green-50 border-2 border-dashed border-blue-300 rounded-lg p-6 flex flex-col items-center justify-center">
                <FileText className="text-blue-600 mb-4" size={48} />
                <p className="text-center text-gray-700 font-medium mb-2">More Coming Soon</p>
                <p className="text-center text-sm text-gray-600">
                  New modules are added regularly
                </p>
              </div>
            </div>
          )}

          {activeTab === 'quizzes' && !selectedQuiz && (
            <div className="space-y-8">
              <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-8 text-center border border-green-100">
                <div className="bg-white w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm">
                  <Award className="w-8 h-8 text-green-600" />
                </div>
                <h3 className="text-2xl font-bold text-gray-800 mb-3">Test Your Knowledge</h3>
                <p className="text-gray-600 max-w-2xl mx-auto">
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
                  return (
                    <div
                      key={idx}
                      className="bg-white border border-gray-200 rounded-xl p-6 hover:shadow-lg transition-all duration-300"
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-green-100 text-green-700">
                          <Award className="w-5 h-5" />
                        </div>
                        <span className="px-3 py-1 text-xs font-medium rounded-full bg-green-50 text-green-700">
                          {quiz.difficulty}
                        </span>
                      </div>
                      <h4 className="text-lg font-semibold text-gray-800 mb-2">{quiz.title}</h4>
                      <div className="grid grid-cols-2 gap-4 mb-6">
                        <div className="text-center p-3 bg-gray-50 rounded-lg">
                          <div className="text-xl font-semibold text-gray-700">{quiz.questions}</div>
                          <div className="text-sm text-gray-500">Questions</div>
                        </div>
                        <div className="text-center p-3 bg-gray-50 rounded-lg">
                          <div className="text-xl font-semibold text-gray-700">{quiz.duration}</div>
                          <div className="text-sm text-gray-500">Duration</div>
                        </div>
                      </div>
                      <button
                        onClick={handleStartQuiz}
                        className="w-full px-6 py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-all duration-200"
                      >
                        Start Quiz
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="bg-gradient-to-r from-yellow-50 to-orange-50 border border-yellow-100 rounded-xl p-6">
                <div className="flex items-center space-x-4">
                  <div className="bg-yellow-100 p-3 rounded-lg">
                    <Award className="w-5 h-5 text-yellow-600" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-800 mb-1">Track Your Progress</h4>
                    <p className="text-sm text-gray-600">Complete quizzes to earn badges and improve your knowledge</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'quizzes' && selectedQuiz && !quizCompleted && (
            <div className="max-w-3xl mx-auto space-y-6">
              {/* Header with Progress */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-semibold text-gray-800">{selectedQuiz.title}</h3>
                  <div className="flex items-center space-x-3">
                    <span className="text-sm text-gray-600">
                      {currentQuestion + 1} of {selectedQuiz.questions.length}
                    </span>
                    <div className="bg-green-50 text-green-700 px-3 py-1 rounded-full text-sm font-medium">
                      {Math.round(((currentQuestion + 1) / selectedQuiz.questions.length) * 100)}%
                    </div>
                  </div>
                </div>

                <div className="w-full bg-gray-100 rounded-full h-2">
                  <div
                    className="h-full bg-gradient-to-r from-green-500 to-emerald-500 rounded-full transition-all duration-500"
                    style={{
                      width: `${((currentQuestion + 1) / selectedQuiz.questions.length) * 100}%`,
                    }}
                  ></div>
                </div>
              </div>

              {/* Question Card */}
              <div className="bg-gradient-to-br from-slate-50 to-green-50 border border-slate-200 rounded-xl p-8">
                <div className="text-center mb-8">
                  <div className="bg-white w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm">
                    <span className="text-lg font-semibold text-green-600">Q{currentQuestion + 1}</span>
                  </div>
                  <h4 className="text-lg font-medium text-gray-800 leading-relaxed">
                    {selectedQuiz.questions[currentQuestion].question}
                  </h4>
                </div>

                <div className="space-y-3">
                  {selectedQuiz.questions[currentQuestion].options.map((option: string, idx: number) => {
                    const isSelected = userAnswers[currentQuestion] === idx;
                    const optionLabels = ['A', 'B', 'C', 'D'];
                    return (
                      <button
                        key={idx}
                        onClick={() => handleAnswerSelect(idx)}
                        className={`w-full p-4 text-left border rounded-lg transition-all duration-200 ${isSelected
                          ? 'border-green-300 bg-green-50'
                          : 'border-gray-200 hover:border-green-200 hover:bg-green-50 bg-white'
                          }`}
                      >
                        <div className="flex items-center space-x-3">
                          <div
                            className={`w-8 h-8 border rounded-full flex items-center justify-center text-sm font-medium transition-all ${isSelected
                              ? 'border-green-500 bg-green-500 text-white'
                              : 'border-gray-300 text-gray-600'
                              }`}
                          >
                            {optionLabels[idx]}
                          </div>
                          <span className={`${isSelected ? 'text-green-900' : 'text-gray-700'
                            }`}>
                            {option}
                          </span>
                          {isSelected && (
                            <CheckCircle className="w-5 h-5 text-green-600 ml-auto" />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Navigation */}
              <div className="flex justify-between items-center">
                <button
                  onClick={() => setSelectedQuiz(null)}
                  className="px-6 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-all duration-200"
                >
                  Exit Quiz
                </button>

                <div className="flex items-center space-x-4">
                  <div className="text-sm text-gray-500">
                    {userAnswers[currentQuestion] !== undefined ? 'Answer selected' : 'Select an answer'}
                  </div>
                  <button
                    onClick={handleNextQuestion}
                    disabled={userAnswers[currentQuestion] === undefined}
                    className={`px-6 py-2 rounded-lg font-medium transition-all duration-200 ${userAnswers[currentQuestion] !== undefined
                      ? 'bg-green-600 text-white hover:bg-green-700'
                      : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                      }`}
                  >
                    {currentQuestion < selectedQuiz.questions.length - 1 ? 'Next Question' : 'Finish Quiz'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'quizzes' && selectedQuiz && quizCompleted && (
            <div className="max-w-3xl mx-auto space-y-6">
              {/* Header */}
              <div className="text-center">
                <div className="bg-gradient-to-br from-green-100 to-emerald-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Award className="w-8 h-8 text-green-600" />
                </div>
                <h3 className="text-2xl font-semibold text-gray-800 mb-2">Quiz Completed!</h3>
                <p className="text-gray-600">Great job on completing the {selectedQuiz.title}</p>
              </div>

              {/* Score Display */}
              <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-8 text-center border border-green-100">
                <div className="text-5xl font-bold text-gray-800 mb-2">
                  {quizScore}/{selectedQuiz.questions.length}
                </div>
                <div className="text-xl font-medium text-gray-700 mb-4">
                  {Math.round((quizScore / selectedQuiz.questions.length) * 100)}% Score
                </div>
                <div className="flex justify-center space-x-8 text-sm">
                  <div className="text-center">
                    <div className="font-semibold text-green-600">{quizScore}</div>
                    <div className="text-gray-500">Correct</div>
                  </div>
                  <div className="text-center">
                    <div className="font-semibold text-rose-500">{selectedQuiz.questions.length - quizScore}</div>
                    <div className="text-gray-500">Incorrect</div>
                  </div>
                </div>
              </div>

              {/* Performance Analysis */}
              <div className="grid md:grid-cols-2 gap-4">
                <div className={`rounded-xl p-6 ${quizScore === selectedQuiz.questions.length
                  ? 'bg-green-50 border border-green-100'
                  : quizScore >= selectedQuiz.questions.length * 0.7
                    ? 'bg-emerald-50 border border-emerald-100'
                    : 'bg-orange-50 border border-orange-100'
                  }`}>
                  <div className="flex items-center space-x-3 mb-3">
                    {quizScore === selectedQuiz.questions.length ? (
                      <div className="bg-green-100 p-2 rounded-lg">
                        <CheckCircle className="w-5 h-5 text-green-600" />
                      </div>
                    ) : quizScore >= selectedQuiz.questions.length * 0.7 ? (
                      <div className="bg-emerald-100 p-2 rounded-lg">
                        <Award className="w-5 h-5 text-emerald-600" />
                      </div>
                    ) : (
                      <div className="bg-orange-100 p-2 rounded-lg">
                        <FileText className="w-5 h-5 text-orange-600" />
                      </div>
                    )}
                    <h4 className="font-semibold text-gray-800">Performance</h4>
                  </div>
                  <div className="space-y-2 text-sm">
                    {quizScore === selectedQuiz.questions.length && (
                      <>
                        <div className="text-green-700">Perfect Score! You've mastered this topic</div>
                        <div className="text-green-700">Ready for advanced topics</div>
                      </>
                    )}
                    {quizScore >= selectedQuiz.questions.length * 0.7 && quizScore < selectedQuiz.questions.length && (
                      <>
                        <div className="text-emerald-700">Good understanding of the material</div>
                        <div className="text-emerald-700">Review missed questions for improvement</div>
                      </>
                    )}
                    {quizScore < selectedQuiz.questions.length * 0.7 && (
                      <>
                        <div className="text-orange-700">Review the learning modules for this topic</div>
                        <div className="text-orange-700">Practice makes perfect - keep learning!</div>
                      </>
                    )}
                  </div>
                </div>

                <div className="bg-green-50 border border-green-100 rounded-xl p-6">
                  <div className="flex items-center space-x-3 mb-3">
                    <div className="bg-green-100 p-2 rounded-lg">
                      <Award className="w-5 h-5 text-green-600" />
                    </div>
                    <h4 className="font-semibold text-gray-800">Achievements</h4>
                  </div>
                  <div className="space-y-2 text-sm">
                    {quizScore >= selectedQuiz.questions.length * 0.8 && (
                      <div className="text-green-700">Expert Level Performance</div>
                    )}
                    {quizScore >= selectedQuiz.questions.length * 0.6 && (
                      <div className="text-green-700">Knowledge Builder</div>
                    )}
                    <div className="text-green-700">Quiz Completed</div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex space-x-4">
                <button
                  onClick={handleStartQuiz}
                  className="flex-1 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium transition-all duration-200"
                >
                  Retake Quiz
                </button>
                <button
                  onClick={() => {
                    setSelectedQuiz(null);
                    setQuizCompleted(false);
                  }}
                  className="flex-1 px-6 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 font-medium transition-all duration-200"
                >
                  Back to Quizzes
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Education;
