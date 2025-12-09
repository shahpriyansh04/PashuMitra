import { useMemo, useRef, useState } from 'react';
import {
  Send,
  Mic,
  MessageSquare,
  Cloud,
  Activity,
  Newspaper,
  Shield,
  Lightbulb,
  Bot,
  Volume2,
  AlertTriangle,
  Droplets,
  Wind,
  Eye,
  FileText,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { Document, Page, pdfjs } from 'react-pdf';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import ReactMarkdown from 'react-markdown';
import { ChatMessage } from '../types';
import { GlowCard } from '../components/ui/glow-card';
import { GradientText } from '../components/ui/sparkles-text';
import { cn } from '../lib/utils';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';
pdfjs.GlobalWorkerOptions.workerSrc = pdfWorker;

const AIAssistant = () => {
  const API_BASE_URL = 'http://localhost:8000';
  const FARMER_ID = '6931e9d27dfdee2a44375e15';

  type WeatherData = {
    type: 'weather';
    main: {
      temp: number;
      feels_like: number;
      humidity: number;
      pressure: number;
    };
    weather: Array<{ description: string; main: string }>;
    wind: { speed: number };
    visibility: number;
    name: string;
  };

  type WeatherWeeklyData = {
    type: 'weather_weekly';
    [date: string]:
    | Array<{
      time: string;
      temp: number;
      description: string;
      humidity: number;
    }>
    | 'weather_weekly';
  };

  type RAGResponse = {
    type: 'RAG';
    response: string;
    references: Array<{
      filename: string;
      page_number: number;
      line_number: number;
      keyword: string;
    }>;
  };

  type AlertsResponse = {
    type: 'alerts';
    count: number;
    message: string;
    alerts: Array<{
      problem_reported: string;
      reported_date: string;
      severity: 'low' | 'medium' | 'high' | 'critical';
      distance_km: number;
      days_ago: number;
      pincode: string;
    }>;
  };

  type APIResponse = WeatherData | WeatherWeeklyData | RAGResponse | AlertsResponse;
  type ChatMessageWithData = ChatMessage & { data?: APIResponse };

  const [messages, setMessages] = useState<ChatMessageWithData[]>([
    {
      id: '1',
      role: 'assistant',
      content:
        "Hello! I'm your AI farm assistant. I can help you with weather alerts, animal health monitoring, biosecurity compliance, and farm management. How can I assist you today?",
      agentType: 'context',
      timestamp: new Date().toISOString(),
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState('english');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // PDF Preview Modal State
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  const [currentPdfIndex, setCurrentPdfIndex] = useState(0);
  const [pdfReferences, setPdfReferences] = useState<RAGResponse['references']>([]);


  const agentInfo = [
    { type: 'weather', label: 'Weather Agent', icon: Cloud, color: 'blue', description: 'Real-time weather monitoring' },
    { type: 'health', label: 'Health Agent', icon: Activity, color: 'red', description: 'Animal health analysis' },
    { type: 'news', label: 'News Agent', icon: Newspaper, color: 'green', description: 'Livestock news updates' },
    { type: 'compliance', label: 'Compliance Agent', icon: Shield, color: 'purple', description: 'Biosecurity guidelines' },
    { type: 'context', label: 'Context Agent', icon: MessageSquare, color: 'teal', description: 'Farm status integration' },
    { type: 'digital_twin', label: 'What-If Agent', icon: Lightbulb, color: 'yellow', description: 'Scenario simulation' },
  ];

  const sampleQuestions = [
    'What is the current weather forecast for my farm?',
    'Are any of my animals showing signs of illness?',
    'What are the biosecurity protocols I should follow?',
    'What if temperature rises by 3°C tomorrow?',
    'Show me the latest livestock news',
  ];

  const renderWeatherCard = (data: WeatherData) => (
    <div className="mt-3 rounded-xl border border-slate-200 bg-white shadow-sm p-4 max-w-xl">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-lg bg-sky-100 flex items-center justify-center">
          <Cloud className="w-5 h-5 text-sky-600" />
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-800">{data.name}</p>
          <p className="text-xs text-slate-500">Current conditions</p>
        </div>
      </div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="text-4xl font-bold text-slate-800">{Math.round(data.main.temp)}°C</p>
          <p className="text-sm capitalize text-slate-500">{data.weather[0]?.description}</p>
        </div>
        <div className="flex gap-4 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <Droplets className="w-4 h-4 text-slate-500" />
            <span>{data.main.humidity}%</span>
          </div>
          <div className="flex items-center gap-2">
            <Wind className="w-4 h-4 text-slate-500" />
            <span>{data.wind.speed} m/s</span>
          </div>
          <div className="flex items-center gap-2">
            <Eye className="w-4 h-4 text-slate-500" />
            <span>{data.visibility}m</span>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 text-sm text-slate-600">
        <div className="rounded-lg bg-slate-50 p-3">
          <p className="text-xs text-slate-500">Feels like</p>
          <p className="font-semibold text-slate-800">{Math.round(data.main.feels_like)}°C</p>
        </div>
        <div className="rounded-lg bg-slate-50 p-3">
          <p className="text-xs text-slate-500">Pressure</p>
          <p className="font-semibold text-slate-800">{data.main.pressure} hPa</p>
        </div>
      </div>
    </div>
  );

  const renderWeeklyCard = (data: WeatherWeeklyData) => {
    const dates = Object.keys(data).filter((k) => k !== 'type');
    return (
      <div className="mt-3 rounded-xl border border-slate-200 bg-white shadow-sm p-4 max-w-4xl">
        <div className="flex items-center gap-2 mb-3">
          <Cloud className="w-4 h-4 text-sky-600" />
          <p className="text-sm font-semibold text-slate-800">Weekly forecast</p>
        </div>
        <div className="grid gap-4">
          {dates.map((date) => (
            <div key={date} className="rounded-lg border border-slate-100 p-3">
              <p className="text-xs font-semibold text-slate-600 mb-2">
                {new Date(date).toLocaleDateString('en-US', {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                })}
              </p>
              {Array.isArray(data[date]) && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {data[date].map((slot, idx) => (
                    <div key={`${date}-${idx}`} className="rounded-lg bg-slate-50 p-3">
                      <p className="text-xs text-slate-500">{slot.time}</p>
                      <p className="text-lg font-semibold text-slate-800">{Math.round(slot.temp)}°C</p>
                      <p className="text-xs text-slate-500 capitalize">{slot.description}</p>
                      <p className="text-[11px] text-slate-400 mt-1">Humidity {slot.humidity}%</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  };

  const handleOpenPdfPreview = (references: RAGResponse['references'], index: number = 0) => {
    setPdfReferences(references);
    setCurrentPdfIndex(index);
    setIsPdfModalOpen(true);
  };

  const handleNextPdf = () => {
    if (currentPdfIndex < pdfReferences.length - 1) {
      setCurrentPdfIndex(currentPdfIndex + 1);
    }
  };

  const handlePreviousPdf = () => {
    if (currentPdfIndex > 0) {
      setCurrentPdfIndex(currentPdfIndex - 1);
    }
  };

  const getPdfUrl = (filename: string) => {
    // Load PDF directly from frontend public folder
    // Remove 'docs_for_rag/' prefix if present
    const cleanFilename = filename.replace(/^docs_for_rag\//, '');
    return `/docs_for_rag/${cleanFilename}`;
  };

  const renderRAGCard = (data: RAGResponse) => (
    <div className="mt-3 rounded-xl border border-slate-200 bg-white shadow-sm p-4 max-w-4xl">
      <div className="text-sm text-slate-800 leading-relaxed markdown-content">
        <ReactMarkdown
          components={{
            h1: ({ children }) => <h1 className="text-xl font-bold text-slate-800 mt-4 mb-2">{children}</h1>,
            h2: ({ children }) => <h2 className="text-lg font-bold text-slate-800 mt-3 mb-2">{children}</h2>,
            h3: ({ children }) => <h3 className="text-base font-semibold text-slate-800 mt-3 mb-2">{children}</h3>,
            p: ({ children }) => <p className="mb-2 text-slate-800">{children}</p>,
            ul: ({ children }) => <ul className="list-disc list-inside mb-2 space-y-1 ml-4">{children}</ul>,
            ol: ({ children }) => <ol className="list-decimal list-inside mb-2 space-y-1 ml-4">{children}</ol>,
            li: ({ children }) => <li className="text-slate-800">{children}</li>,
            strong: ({ children }) => <strong className="font-semibold text-slate-900">{children}</strong>,
            em: ({ children }) => <em className="italic">{children}</em>,
            code: ({ children }) => (
              <code className="bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded text-xs font-mono">
                {children}
              </code>
            ),
            pre: ({ children }) => (
              <pre className="bg-slate-100 border border-slate-200 rounded p-3 overflow-x-auto mb-2">
                {children}
              </pre>
            ),
            blockquote: ({ children }) => (
              <blockquote className="border-l-4 border-emerald-500 pl-4 italic text-slate-600 my-2">
                {children}
              </blockquote>
            ),
            a: ({ href, children }) => (
              <a href={href} className="text-emerald-600 hover:text-emerald-700 underline" target="_blank" rel="noopener noreferrer">
                {children}
              </a>
            ),
          }}
        >
          {data.response}
        </ReactMarkdown>
      </div>
      {data.references.length > 0 && (
        <div className="mt-3 border-t border-slate-100 pt-2">
          <p className="text-xs font-semibold text-slate-500 mb-1">References</p>
          <ul className="space-y-1">
            {data.references.map((ref, idx) => (
              <li
                key={`${ref.filename}-${idx}`}
                className="text-xs text-slate-600 cursor-pointer hover:text-emerald-600 hover:underline transition-colors flex items-center gap-2"
                onClick={() => handleOpenPdfPreview(data.references, idx)}
              >
                <FileText className="w-3 h-3" />
                <span>
                  {ref.filename.replace(/^docs_for_rag\//, '')} (Page {ref.page_number}) — highlight: "{ref.keyword}"
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );

  const renderAlertsCard = (data: AlertsResponse) => {
    const severityColor = (severity: string) => {
      switch (severity) {
        case 'critical':
          return 'bg-red-100 text-red-700 border-red-200';
        case 'high':
          return 'bg-orange-100 text-orange-700 border-orange-200';
        case 'medium':
          return 'bg-amber-100 text-amber-700 border-amber-200';
        default:
          return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      }
    };

    return (
      <div className="mt-3 rounded-xl border border-slate-200 bg-white shadow-sm p-4 max-w-4xl">
        <div className="flex items-center gap-2 mb-3">
          <AlertTriangle className="w-4 h-4 text-amber-600" />
          <p className="text-sm font-semibold text-slate-800">{data.message}</p>
          <span className="text-xs text-slate-500">({data.count} alerts)</span>
        </div>
        <div className="grid gap-3">
          {data.alerts.slice(0, 10).map((alert, idx) => (
            <div key={`${alert.pincode}-${idx}`} className="rounded-lg border border-slate-100 p-3 bg-slate-50">
              <div className="flex items-center justify-between mb-1">
                <span className={`px-2 py-1 rounded-md border text-[11px] font-semibold ${severityColor(alert.severity)}`}>
                  {alert.severity.toUpperCase()}
                </span>
                <span className="text-xs text-slate-500">{alert.distance_km}km away</span>
              </div>
              <p className="text-sm font-semibold text-slate-800">{alert.problem_reported}</p>
              <div className="flex items-center justify-between text-xs text-slate-500 mt-1">
                <span>Pincode: {alert.pincode}</span>
                <span>{alert.days_ago === 0 ? 'Today' : `${alert.days_ago} days ago`}</span>
              </div>
            </div>
          ))}
          {data.count > 10 && (
            <p className="text-xs text-emerald-600 font-semibold">+ {data.count - 10} more alerts</p>
          )}
        </div>
      </div>
    );
  };

  const handleSendMessage = async () => {
    if (!inputText.trim() || isLoading) return;

    const userMessage: ChatMessageWithData = {
      id: Date.now().toString(),
      role: 'user',
      content: inputText,
      timestamp: new Date().toISOString(),
    };

    const query = inputText;
    setMessages((prev) => [...prev, userMessage]);
    setInputText('');
    setIsLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          farmer_id: FARMER_ID,
          language: selectedLanguage,
          query,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to get response from server');
      }

      const data: APIResponse = await response.json();
      let content = '';
      if (data.type === 'weather') {
        content = `Current weather in ${data.name}`;
      } else if (data.type === 'weather_weekly') {
        content = "Here's your weekly weather forecast";
      } else if (data.type === 'alerts') {
        content = `Found ${data.count} disease alerts nearby`;
      } else if (data.type === 'RAG') {
        content = '';
      }

      const assistantMessage: ChatMessageWithData = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content,
        timestamp: new Date().toISOString(),
        data,
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Chat error', error);
      const assistantMessage: ChatMessageWithData = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.',
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuestionClick = (question: string) => {
    setInputText(question);
  };

  // useEffect(() => {
  //   messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  // }, [messages]);

  const handleSpeak = (text: string) => {
    if (!window?.speechSynthesis || !text) return;
    const utterance = new SpeechSynthesisUtterance(text);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  };

  const languageOptions = useMemo(
    () => [
      { value: 'english', label: '🇺🇸 English' },
      { value: 'hindi', label: '🇮🇳 Hindi' },
      { value: 'malayalam', label: '🇮🇳 Malayalam' },
      { value: 'punjabi', label: '🇮🇳 Punjabi' },
      { value: 'tamil', label: '🇮🇳 Tamil' },
      { value: 'telugu', label: '🇮🇳 Telugu' },
    ],
    []
  );

  return (
    <div className="min-h-screen pt-5">
      <div className="space-y-8 pb-8">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/30">
              <Bot className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-slate-800 tracking-tight">
                <GradientText>PashuMitra AI Assistant</GradientText>
              </h1>
              <p className="text-slate-500 mt-1">
                Multi-agent system for comprehensive farm management
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-200">
            <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
            <span className="text-sm font-medium text-emerald-700">6 Agents Online</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Chat Section */}
          <div className="lg:col-span-3">
            <GlowCard glowColor="green" className="p-0 overflow-hidden">
              <div className="flex flex-col h-[700px]">
                {/* Chat Header */}
                <div className="px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                        <MessageSquare className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-800">Chat with AI Agents</h3>
                        <p className="text-xs text-slate-500">Ask anything about your farm</p>
                      </div>
                    </div>
                    <select
                      value={selectedLanguage}
                      onChange={(e) => setSelectedLanguage(e.target.value)}
                      className="px-4 py-2 border-2 border-slate-200 rounded-xl text-sm font-medium text-slate-700 bg-white focus:border-emerald-400 focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all cursor-pointer"
                    >
                      {languageOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Messages Area */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gradient-to-b from-slate-50/50 to-white">
                  {messages.map((message) => (
                    <div
                      key={message.id}
                      className={cn('flex', message.role === 'user' ? 'justify-end' : 'justify-start')}
                    >
                      <div
                        className={cn(
                          'max-w-[80%] rounded-2xl p-4 shadow-sm',
                          message.role === 'user'
                            ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-br-md'
                            : 'bg-white text-slate-800 border border-slate-200 rounded-bl-md'
                        )}
                      >
                        {message.content && (
                          <div className="flex items-start gap-2">
                            <p className="text-sm whitespace-pre-line leading-relaxed flex-1">{message.content}</p>
                            {message.role === 'assistant' && message.content && (
                              <button
                                className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 hover:bg-emerald-50 hover:text-emerald-600 flex items-center justify-center"
                                onClick={() => handleSpeak(message.content)}
                                aria-label="Read message aloud"
                              >
                                <Volume2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        )}
                        {message.role === 'assistant' && message.data && (
                          <div className="pt-3 border-t border-slate-100">
                            {message.data.type === 'weather' && renderWeatherCard(message.data)}
                            {message.data.type === 'weather_weekly' && renderWeeklyCard(message.data)}
                            {message.data.type === 'RAG' && renderRAGCard(message.data)}
                            {message.data.type === 'alerts' && renderAlertsCard(message.data)}
                          </div>
                        )}
                        <p className={cn(
                          'text-xs mt-3',
                          message.role === 'user' ? 'text-emerald-200' : 'text-slate-400'
                        )}>
                          {new Date(message.timestamp).toLocaleTimeString()}
                        </p>
                      </div>
                    </div>
                  ))}

                  {isLoading && (
                    <div className="flex justify-start">
                      <div className="max-w-[85%] rounded-2xl p-5 bg-white border border-slate-200 shadow-sm w-full flex items-center gap-3">
                        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center">
                          <Bot className="w-4 h-4 text-white animate-pulse" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-slate-800">Assistant is thinking...</p>
                          <p className="text-xs text-slate-500">Fetching data from agents</p>
                        </div>
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Input Area with Quick Questions */}
                <div className="px-6 py-4 border-t border-slate-100 bg-white">
                  {/* Quick Question Chips - Show when input is empty and not loading */}
                  {!inputText.trim() && !isLoading && messages.length <= 1 && (
                    <div className="mb-4">
                      <p className="text-xs text-slate-500 mb-2">Try asking:</p>
                      <div className="flex flex-wrap gap-2">
                        {sampleQuestions.map((question, idx) => (
                          <button
                            key={idx}
                            onClick={() => handleQuestionClick(question)}
                            className="px-3 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-emerald-100 hover:text-emerald-700 rounded-full border border-slate-200 hover:border-emerald-300 transition-all"
                          >
                            {question}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setIsRecording(!isRecording)}
                      disabled={isLoading}
                      className={cn(
                        'w-12 h-12 rounded-xl flex items-center justify-center transition-all flex-shrink-0',
                        isRecording
                          ? 'bg-red-500 text-white shadow-lg shadow-red-500/30 animate-pulse'
                          : isLoading
                            ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      )}
                    >
                      <Mic className="w-5 h-5" />
                    </button>
                    <input
                      type="text"
                      value={inputText}
                      onChange={(e) => setInputText(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && !isLoading && handleSendMessage()}
                      placeholder={isLoading ? "AI is analyzing..." : "Ask anything about your farm..."}
                      disabled={isLoading}
                      className={cn(
                        'flex-1 px-4 py-3 border-2 border-slate-200 rounded-xl text-sm focus:border-emerald-400 focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all bg-white',
                        isLoading && 'bg-slate-50 text-slate-400 cursor-not-allowed'
                      )}
                    />
                    <button
                      onClick={handleSendMessage}
                      disabled={isLoading || !inputText.trim()}
                      className={cn(
                        'w-12 h-12 rounded-xl flex items-center justify-center transition-all flex-shrink-0',
                        isLoading || !inputText.trim()
                          ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                          : 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/30 hover:shadow-xl hover:shadow-emerald-500/40'
                      )}
                    >
                      <Send className="w-5 h-5" />
                    </button>
                  </div>
                  {isRecording && (
                    <div className="mt-3 flex items-center gap-2 px-4 py-2 bg-red-50 rounded-lg border border-red-200">
                      <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                      <span className="text-sm font-medium text-red-700">Recording in {selectedLanguage}...</span>
                    </div>
                  )}
                </div>
              </div>
            </GlowCard>
          </div>

          {/* Sidebar - Agents List */}
          <div className="space-y-6">
            {/* Available Agents */}
            <GlowCard glowColor="green">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                  <Bot className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800">AI Agents</h3>
                  <p className="text-xs text-slate-500">6 agents available</p>
                </div>
              </div>
              <div className="space-y-2">
                {agentInfo.map((agent) => {
                  const Icon = agent.icon;
                  const colorStyles = {
                    blue: { gradient: 'from-sky-500 to-blue-500', text: 'text-sky-600' },
                    red: { gradient: 'from-rose-500 to-red-500', text: 'text-rose-600' },
                    green: { gradient: 'from-emerald-500 to-teal-500', text: 'text-emerald-600' },
                    purple: { gradient: 'from-purple-500 to-violet-500', text: 'text-purple-600' },
                    teal: { gradient: 'from-teal-500 to-cyan-500', text: 'text-teal-600' },
                    yellow: { gradient: 'from-amber-500 to-orange-500', text: 'text-amber-600' },
                  };
                  const style = colorStyles[agent.color as keyof typeof colorStyles] || colorStyles.teal;
                  return (
                    <div
                      key={agent.type}
                      className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 hover:bg-slate-100 transition-all cursor-pointer group"
                    >
                      <div className={cn(
                        'w-9 h-9 rounded-lg flex items-center justify-center shadow-sm transition-transform group-hover:scale-105',
                        `bg-gradient-to-br ${style.gradient}`
                      )}>
                        <Icon className="w-4 h-4 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-slate-800 truncate">{agent.label}</p>
                        <p className={cn('text-xs truncate', style.text)}>{agent.description}</p>
                      </div>
                      <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse flex-shrink-0" />
                    </div>
                  );
                })}
              </div>
            </GlowCard>


          </div>
        </div>

        {/* PDF Preview Modal */}
        {isPdfModalOpen && pdfReferences.length > 0 && (
          <div
            className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/50"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setIsPdfModalOpen(false);
              }
            }}
          >
            <div
              className="relative w-full h-full max-w-6xl max-h-[90vh] m-4 bg-white rounded-lg shadow-lg flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-white">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <FileText className="w-5 h-5 text-slate-600 flex-shrink-0" />
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-slate-800 truncate text-sm">
                      {pdfReferences[currentPdfIndex]?.filename.replace(/^docs_for_rag\//, '')}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Page {pdfReferences[currentPdfIndex]?.page_number}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {/* Navigation Buttons */}
                  {pdfReferences.length > 1 && (
                    <>
                      <button
                        onClick={handlePreviousPdf}
                        disabled={currentPdfIndex === 0}
                        className={cn(
                          "w-8 h-8 rounded flex items-center justify-center transition-all",
                          currentPdfIndex === 0
                            ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                        )}
                        aria-label="Previous"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <span className="text-xs text-slate-500 px-1">
                        {currentPdfIndex + 1} / {pdfReferences.length}
                      </span>
                      <button
                        onClick={handleNextPdf}
                        disabled={currentPdfIndex === pdfReferences.length - 1}
                        className={cn(
                          "w-8 h-8 rounded flex items-center justify-center transition-all",
                          currentPdfIndex === pdfReferences.length - 1
                            ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                        )}
                        aria-label="Next"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </>
                  )}
                  <button
                    onClick={() => setIsPdfModalOpen(false)}
                    className="w-8 h-8 rounded bg-slate-100 text-slate-600 hover:bg-slate-200 flex items-center justify-center transition-all"
                    aria-label="Close"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* PDF Content */}
              <div className="flex-1 overflow-auto bg-slate-50 p-4">
                <div className="flex justify-center">
                  <div className="bg-white rounded border border-slate-200">
                    <Document
                      file={getPdfUrl(pdfReferences[currentPdfIndex]?.filename)}
                      loading={
                        <div className="p-12 text-slate-500 text-center">
                          <div>Loading PDF...</div>
                        </div>
                      }
                      error={
                        <div className="p-12 text-red-500 text-center">
                          Failed to load PDF. Please check if the file exists.
                        </div>
                      }
                    >
                      {(() => {
                        const currentRef = pdfReferences[currentPdfIndex];
                        const highlightPage = currentRef?.page_number || 1;
                        const highlightKeyword = currentRef?.keyword || '';
                        const highlightTerms = highlightKeyword ? [highlightKeyword.toLowerCase()] : [];
                        // Increase the number of items to highlight for better visibility
                        const highlightFollowingItems = 10;

                        let textItemCounter = -1;
                        let highlightStartIndex: number | null = null;
                        let highlightEndIndex: number | null = null;

                        return (
                          <Page
                            pageNumber={highlightPage}
                            renderTextLayer
                            renderAnnotationLayer={false}
                            customTextRenderer={(textItem) => {
                              textItemCounter += 1;
                              const text = textItem.str;
                              const lowerText = text.toLowerCase().trim();

                              // Check if this text item contains any part of the keyword
                              const hitsTerm = highlightTerms.some(term => {
                                if (!term) return false;
                                const lowerTerm = term.toLowerCase().trim();

                                // Direct match
                                if (lowerText.includes(lowerTerm)) return true;

                                // Word-by-word match for multi-word phrases
                                const termWords = lowerTerm.split(/\s+/).filter(w => w.length > 0);
                                if (termWords.length > 1) {
                                  // Check if any word from the term matches
                                  return termWords.some(word => {
                                    // Match whole word or part of word
                                    return lowerText === word || lowerText.includes(word);
                                  });
                                } else if (termWords.length === 1) {
                                  // Single word - check if it matches
                                  return lowerText === termWords[0] || lowerText.includes(termWords[0]);
                                }

                                return false;
                              });

                              // If we found a match, set the highlight range
                              if (hitsTerm && highlightStartIndex === null) {
                                highlightStartIndex = Math.max(0, textItemCounter - 2); // Start a bit before
                                highlightEndIndex = textItemCounter + highlightFollowingItems;
                              }

                              // Check if we're in the highlight range
                              const shouldHighlight =
                                highlightStartIndex !== null &&
                                highlightEndIndex !== null &&
                                textItemCounter >= highlightStartIndex &&
                                textItemCounter <= highlightEndIndex;

                              return shouldHighlight
                                ? `<span class="pdf-highlight">${text}</span>`
                                : text;
                            }}
                            width={900}
                            className="border-0"
                          />
                        );
                      })()}
                    </Document>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="px-4 py-2 border-t border-slate-200 bg-white">
                <div className="text-xs text-slate-500">
                  Highlighting: "{pdfReferences[currentPdfIndex]?.keyword}" on page {pdfReferences[currentPdfIndex]?.page_number}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AIAssistant;
