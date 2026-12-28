import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Cloud,
  FileText,
  Lightbulb,
  MessageSquare,
  Mic,
  Newspaper,
  Send,
  Shield,
  Volume2,
  X,
} from 'lucide-react';
import { Document, Page, pdfjs } from 'react-pdf';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import ReactMarkdown from 'react-markdown';
import { ChatMessage } from '../types';
import { cn } from '../lib/utils';
import { escapeHtml, isQuotedLine } from '../lib/pdfHighlight';
import { aiApi, currentFarmerId, errorMessage } from '../services/api';
import { FarmAlert } from '../services/farmApi';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { Loading } from '../components/shared/Loading';
import { PageHead } from '../components/shared/PageHead';
import { SeverityLabel } from '../components/shared/SeverityLabel';
import { DemoBadge } from '../components/shared/DemoBadge';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';
pdfjs.GlobalWorkerOptions.workerSrc = pdfWorker;

const SPEECH_LANGUAGES: Record<string, string> = {
  english: 'en-IN', hindi: 'hi-IN', malayalam: 'ml-IN', punjabi: 'pa-IN', tamil: 'ta-IN', telugu: 'te-IN',
};

const AIAssistant = () => {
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

  type APIResponse = (WeatherData | WeatherWeeklyData | RAGResponse | AlertsResponse) & { demo?: boolean };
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
  const [selectedLanguage, setSelectedLanguage] = useState('english');
  const [isLoading, setIsLoading] = useState(false);
  const [speechError, setSpeechError] = useState('');
  const { isRecording, start, stop } = useSpeechRecognition(SPEECH_LANGUAGES[selectedLanguage], setInputText, setSpeechError);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // PDF Preview Modal State
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  const [currentPdfIndex, setCurrentPdfIndex] = useState(0);
  const [pdfReferences, setPdfReferences] = useState<RAGResponse['references']>([]);


  const agentInfo = [
    { type: 'weather', label: 'Weather Agent', icon: Cloud, description: 'Real-time weather monitoring' },
    { type: 'health', label: 'Health Agent', icon: Activity, description: 'Animal health analysis' },
    { type: 'news', label: 'News Agent', icon: Newspaper, description: 'Livestock news updates' },
    { type: 'compliance', label: 'Compliance Agent', icon: Shield, description: 'Biosecurity guidelines' },
    { type: 'context', label: 'Context Agent', icon: MessageSquare, description: 'Farm status integration' },
    { type: 'digital_twin', label: 'What-If Agent', icon: Lightbulb, description: 'Scenario simulation' },
  ];

  const sampleQuestions = [
    'What is the current weather forecast for my farm?',
    'Are any of my animals showing signs of illness?',
    'What are some of the biosecurity features ?',
    'What if temperature rises by 3°C tomorrow?',
    'Show me the latest livestock news',
  ];

  const renderWeatherCard = (data: WeatherData) => (
    <div className="mt-2 max-w-xl">
      <p className="text-stone">Current conditions</p>
      <p className="font-semibold">{data.name}</p>
      <p className="mt-1 flex flex-wrap items-baseline gap-x-3">
        <span className="font-display text-[40px] font-medium leading-tight">{Math.round(data.main.temp)}°C</span>
        <span className="capitalize">{data.weather[0]?.description}</span>
      </p>
      <dl className="mt-2 grid grid-cols-2 gap-x-6 sm:grid-cols-3">
        {[
          ['Feels like', `${Math.round(data.main.feels_like)}°C`],
          ['Pressure', `${data.main.pressure} hPa`],
          ['Humidity', `${data.main.humidity}%`],
          ['Wind', `${data.wind.speed} m/s`],
          ['Visibility', `${data.visibility}m`],
        ].map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3 border-t border-rule py-1.5"><dt className="text-stone">{label}</dt><dd className="font-medium">{value}</dd></div>
        ))}
      </dl>
    </div>
  );

  const renderWeeklyCard = (data: WeatherWeeklyData) => {
    const dates = Object.keys(data).filter((key) => Array.isArray(data[key]));
    return (
      <div className="mt-2">
        <p className="mb-2 font-semibold">Weekly forecast</p>
        {dates.map((date) => (
          <div key={date} className="grid gap-x-4 gap-y-1 border-t border-rule py-2.5 md:grid-cols-[7rem_minmax(0,1fr)]">
            <p className="font-medium">
              {new Date(date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
            </p>
            {Array.isArray(data[date]) && (
              <ul className="grid grid-cols-2 gap-x-4 gap-y-2 md:grid-cols-4">
                {data[date].map((slot, idx) => (
                  <li key={`${date}-${idx}`} className="leading-snug">
                    <p className="text-stone">{slot.time}</p>
                    <p className="font-display text-xl font-medium">{Math.round(slot.temp)}°C</p>
                    <p className="capitalize">{slot.description}</p>
                    <p className="text-sm text-stone">Humidity {slot.humidity}%</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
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
    <div className="mt-2">
      <div className="markdown-content max-w-[72ch] leading-relaxed">
        <ReactMarkdown
          components={{
            h1: ({ children }) => <h1 className="mb-2 mt-4 font-display text-2xl font-medium">{children}</h1>,
            h2: ({ children }) => <h2 className="mb-2 mt-4 font-display text-xl font-medium">{children}</h2>,
            h3: ({ children }) => <h3 className="mb-1.5 mt-3 font-semibold">{children}</h3>,
            p: ({ children }) => <p className="mb-2">{children}</p>,
            ul: ({ children }) => <ul className="mb-2 list-disc space-y-1 pl-5">{children}</ul>,
            ol: ({ children }) => <ol className="mb-2 list-decimal space-y-1 pl-5">{children}</ol>,
            strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
            code: ({ children }) => <code className="bg-brick-wash px-1 font-mono text-[0.9em]">{children}</code>,
            pre: ({ children }) => <pre className="mb-2 overflow-x-auto border border-rule p-3">{children}</pre>,
            blockquote: ({ children }) => <blockquote className="my-2 bg-brick-wash px-4 py-2">{children}</blockquote>,
            a: ({ href, children }) => <a href={href} className="text-link" target="_blank" rel="noopener noreferrer">{children}</a>,
          }}
        >
          {data.response}
        </ReactMarkdown>
      </div>
      {data.references.length > 0 && (
        <div className="mt-3">
          <p className="mb-1 font-semibold">References</p>
          <ul>
            {data.references.map((ref, idx) => (
              <li key={`${ref.filename}-${idx}`} className="border-t border-rule">
                <button onClick={() => handleOpenPdfPreview(data.references, idx)} className="flex min-h-[44px] w-full items-start gap-2.5 py-2 text-left leading-snug hover:text-brick">
                  <FileText className="mt-0.5 h-[18px] w-[18px] flex-none" aria-hidden />
                  <span className="min-w-0 break-words">
                    {ref.filename.replace(/^docs_for_rag\//, '')} (Page {ref.page_number}) — highlight: "{ref.keyword}"
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );

  const renderAlertsCard = (data: AlertsResponse) => (
    <div className="mt-2">
      <p className="mb-2 font-semibold">{data.message} <span className="font-normal text-stone">({data.count} alerts)</span></p>
      <ul>
        {data.alerts.slice(0, 10).map((alert, idx) => (
          <li key={`${alert.pincode}-${idx}`} className="border-t border-rule py-2.5 leading-snug">
            <div className="flex flex-wrap items-start justify-between gap-x-4">
              <p className="font-medium">{alert.problem_reported}</p>
              <SeverityLabel severity={(alert.severity.charAt(0).toUpperCase() + alert.severity.slice(1)) as FarmAlert['severity']} />
            </div>
            <p className="text-stone">
              {alert.distance_km}km away, Pincode: {alert.pincode}, {alert.days_ago === 0 ? 'Today' : `${alert.days_ago} days ago`}
            </p>
          </li>
        ))}
      </ul>
      {data.count > 10 && <p className="border-t border-rule pt-2 font-medium">+ {data.count - 10} more alerts</p>}
    </div>
  );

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
      const { data } = await aiApi.post<APIResponse>('/chat', {
        farmer_id: currentFarmerId(),
        language: selectedLanguage,
        query,
      });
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
        content: `Sorry, I could not answer that. ${errorMessage(error)}`,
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

  // Scroll only inside the chat box, not the whole page
  useEffect(() => {
    const box = messagesEndRef.current?.parentElement;
    box?.scrollTo({ top: box.scrollHeight, behavior: 'smooth' });
  }, [messages, isLoading]);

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
    <div>
      <PageHead title="PashuMitra AI Assistant" note="Multi-agent system for comprehensive farm management">
        <p className="font-medium text-leaf">6 Agents Online</p>
      </PageHead>

      <div className="grid lg:grid-cols-[minmax(0,1fr)_19rem]">
        <section className="flex h-[max(34rem,calc(100dvh-13rem))] min-w-0 flex-col border-rule lg:border-r lg:pr-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rule py-3.5">
            <div>
              <h3 className="section-title">Chat with AI Agents</h3>
              <p className="text-stone">Ask anything about your farm</p>
            </div>
            <select value={selectedLanguage} onChange={(e) => setSelectedLanguage(e.target.value)} aria-label="Answer language" className="field w-auto cursor-pointer">
              {languageOptions.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>

          <div className="flex-1 space-y-6 overflow-y-auto py-5 pr-1" aria-live="polite">
            {messages.map((message) => {
              const isUser = message.role === 'user';
              return (
                <div key={message.id} className={isUser ? 'flex flex-col items-end' : ''}>
                  <p className="mb-1 text-sm text-stone">{isUser ? 'You' : 'Assistant'}, {new Date(message.timestamp).toLocaleTimeString()}</p>
                  <div className={isUser ? 'max-w-[85%] bg-ink px-4 py-3 text-white' : 'border border-rule px-4 py-3'}>
                    {message.content && (
                      <div className="flex items-start gap-3">
                        <p className="min-w-0 max-w-[72ch] flex-1 whitespace-pre-line break-words leading-relaxed">{message.content}</p>
                        {!isUser && (
                          <button className="icon-btn -my-2 -mr-2" onClick={() => handleSpeak(message.content)} aria-label="Read message aloud">
                            <Volume2 className="h-5 w-5" />
                          </button>
                        )}
                      </div>
                    )}
                    {!isUser && message.data && (
                      <div className={message.content ? 'mt-2 border-t border-rule pt-3' : ''}>
                        {message.data.demo && (
                          <DemoBadge>
                            {message.data.type === 'RAG'
                              ? 'Demo: matching sentences from the guides, in English. Add an OpenAI key for a full answer.'
                              : 'Demo: sample weather, not a real reading'}
                          </DemoBadge>
                        )}
                        {message.data.type === 'weather' && renderWeatherCard(message.data)}
                        {message.data.type === 'weather_weekly' && renderWeeklyCard(message.data)}
                        {message.data.type === 'RAG' && renderRAGCard(message.data)}
                        {message.data.type === 'alerts' && renderAlertsCard(message.data)}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {isLoading && <Loading>Assistant is thinking... Fetching data from agents</Loading>}
            <div ref={messagesEndRef} />
          </div>

          <div className="border-t border-rule py-4">
            {!inputText.trim() && !isLoading && messages.length <= 1 && (
              <div className="mb-3">
                <p className="mb-1 text-stone">Try asking:</p>
                <div className="flex flex-wrap gap-x-6">
                  {sampleQuestions.map((question) => (
                    <button key={question} onClick={() => handleQuestionClick(question)} className="min-h-[40px] text-left leading-snug underline decoration-rule decoration-1 underline-offset-4 hover:text-brick hover:decoration-brick">
                      {question}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-2.5">
              <button
                aria-label={isRecording ? 'Stop recording' : 'Speak your question'}
                onClick={() => {
                  setSpeechError('');
                  if (isRecording) stop();
                  else start();
                }}
                disabled={isLoading}
                className={cn(isRecording ? 'btn-primary' : 'btn-outline', 'px-3.5')}
              >
                <Mic className="h-5 w-5" />
              </button>
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !isLoading && handleSendMessage()}
                placeholder={isLoading ? 'AI is analyzing...' : 'Ask anything about your farm...'}
                aria-label="Your question"
                disabled={isLoading}
                className="field min-w-0 flex-1 disabled:opacity-60"
              />
              <button onClick={handleSendMessage} aria-label="Send" disabled={isLoading || !inputText.trim()} className="btn-primary px-3.5">
                <Send className="h-5 w-5" />
              </button>
            </div>
            {speechError && <p role="alert" className="mt-3 text-brick">{speechError}</p>}
            {isRecording && <p role="status" className="mt-3 font-medium text-brick">Recording in {selectedLanguage}...</p>}
          </div>
        </section>

        <aside className="py-5 max-lg:border-t-[1.5px] max-lg:border-ink lg:pl-8">
          <h3 className="section-title">AI Agents</h3>
          <p className="mb-3 text-stone">6 agents available</p>
          <ul className="border-b border-rule">
            {agentInfo.map(({ type, label, icon: Icon, description }) => (
              <li key={type} className="flex gap-3 border-t border-rule py-3 leading-snug">
                <Icon className="mt-0.5 h-5 w-5 flex-none text-stone" strokeWidth={1.7} aria-hidden />
                <div>
                  <p className="font-semibold">{label}</p>
                  <p className="text-stone">{description}</p>
                </div>
              </li>
            ))}
          </ul>
        </aside>
      </div>

      {/* PDF Preview Modal */}
      {isPdfModalOpen && pdfReferences.length > 0 && (
        <div
          className="dialog-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsPdfModalOpen(false);
          }}
        >
          <div role="dialog" aria-modal="true" aria-labelledby="pdf-title" className="dialog h-full max-w-6xl">
            <div className="dialog-head items-center">
              <div className="min-w-0">
                <h3 id="pdf-title" className="break-words font-semibold leading-snug">{pdfReferences[currentPdfIndex]?.filename.replace(/^docs_for_rag\//, '')}</h3>
                <p className="text-stone">Page {pdfReferences[currentPdfIndex]?.page_number}</p>
              </div>
              <div className="-mr-3 flex flex-none items-center">
                {pdfReferences.length > 1 && (
                  <>
                    <button onClick={handlePreviousPdf} disabled={currentPdfIndex === 0} aria-label="Previous" className="icon-btn disabled:opacity-40"><ChevronLeft className="h-5 w-5" /></button>
                    <span className="whitespace-nowrap text-stone">{currentPdfIndex + 1} / {pdfReferences.length}</span>
                    <button onClick={handleNextPdf} disabled={currentPdfIndex === pdfReferences.length - 1} aria-label="Next" className="icon-btn disabled:opacity-40"><ChevronRight className="h-5 w-5" /></button>
                  </>
                )}
                <button onClick={() => setIsPdfModalOpen(false)} aria-label="Close" className="icon-btn"><X className="h-5 w-5" /></button>
              </div>
            </div>

            <div className="flex-1 overflow-auto bg-[#F2F3F4] p-3 sm:p-5">
              <div className="mx-auto w-fit border border-rule bg-white">
                <Document
                  file={getPdfUrl(pdfReferences[currentPdfIndex]?.filename)}
                  loading={<Loading className="p-12">Loading PDF...</Loading>}
                  error={<p className="p-12 text-center text-brick">Failed to load PDF. Please check if the file exists.</p>}
                >
                  <Page
                    pageNumber={pdfReferences[currentPdfIndex]?.page_number || 1}
                    renderTextLayer
                    renderAnnotationLayer={false}
                    customTextRenderer={({ str }) =>
                      isQuotedLine(str, pdfReferences[currentPdfIndex]?.keyword || '') ? `<span class="pdf-highlight">${escapeHtml(str)}</span>` : escapeHtml(str)
                    }
                    width={900}
                  />
                </Document>
              </div>
            </div>

            <p className="line-clamp-2 flex-none border-t border-rule px-5 py-2.5 leading-snug">
              Highlighting: "{pdfReferences[currentPdfIndex]?.keyword}" on page {pdfReferences[currentPdfIndex]?.page_number}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default AIAssistant;
