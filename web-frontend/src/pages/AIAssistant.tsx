import { useState, useRef } from 'react';
import { Send, Mic, MessageSquare, Cloud, Activity, Newspaper, Shield, Lightbulb, Bot, CheckCircle2, Circle, FileText } from 'lucide-react';
import { Document, Page, pdfjs } from 'react-pdf';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { ChatMessage } from '../types';
import { GlowCard } from '../components/ui/glow-card';
import { GradientText } from '../components/ui/sparkles-text';
import { cn } from '../lib/utils';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';
pdfjs.GlobalWorkerOptions.workerSrc = pdfWorker;

const AIAssistant = () => {
  type AnalysisStatus = 'pending' | 'in_progress' | 'done';
  type AnalysisIcon = 'cloud' | 'activity' | 'shield' | 'file' | 'news' | 'lightbulb' | 'message';
  interface AnalysisStep {
    id: string;
    label: string;
    status: AnalysisStatus;
    icon: AnalysisIcon;
  }
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      role: 'assistant',
      content: 'Hello! I\'m your PashuMitra AI Assistant. I can help you with weather monitoring, animal health analysis, biosecurity compliance, and farm management. What would you like to know?',
      agentType: 'context',
      timestamp: new Date().toISOString(),
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState('english');
  const [isLoading, setIsLoading] = useState(false);
  const [currentAnalyzingAgent, setCurrentAnalyzingAgent] = useState<string>('');
  const [analysisSteps, setAnalysisSteps] = useState<AnalysisStep[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const pdfUrl = new URL('../../test.pdf', import.meta.url).href;
  const highlightTerms = ['Head of the Information Technology Department', 'Leading a team'];
  const highlightPage = 1; // 1-based page number
  const highlightFollowingItems = 2; // approximate additional text items to highlight after the phrase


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

  const handleSendMessage = () => {
    if (!inputText.trim()) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: inputText,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputText('');
    setIsLoading(true);

    // Determine which agent to use based on input
    let agentType: string;
    let agentLabel: string;

    if (inputText.toLowerCase().includes('weather')) {
      agentType = 'weather';
      agentLabel = 'Weather Agent';
    } else if (inputText.toLowerCase().includes('health') || inputText.toLowerCase().includes('illness')) {
      agentType = 'health';
      agentLabel = 'Health Agent';
    } else if (inputText.toLowerCase().includes('biosecurity') || inputText.toLowerCase().includes('protocol')) {
      agentType = 'compliance';
      agentLabel = 'Compliance Agent';
    } else if (inputText.toLowerCase().includes('what if') || inputText.toLowerCase().includes('temperature')) {
      agentType = 'digital_twin';
      agentLabel = 'What-If Agent';
    } else if (inputText.toLowerCase().includes('news')) {
      agentType = 'news';
      agentLabel = 'News Agent';
    } else {
      agentType = 'context';
      agentLabel = 'Context Agent';
    }

    setCurrentAnalyzingAgent(agentLabel);
    const buildSteps = (type: string): AnalysisStep[] => {
      const base = (items: Array<{ label: string; icon: AnalysisIcon }>) =>
        items.map((it, idx) => ({ id: `${Date.now()}-${idx}`, label: it.label, status: 'pending' as AnalysisStatus, icon: it.icon }));
      if (type === 'weather') {
        return base([
          { label: 'Fetching localized weather data', icon: 'cloud' },
          { label: 'Analyzing heat–humidity index', icon: 'activity' },
          { label: 'Assessing shed ventilation needs', icon: 'file' },
          { label: 'Checking rainfall impact on operations', icon: 'cloud' },
          { label: 'Compiling recommendations', icon: 'message' },
        ]);
      }
      if (type === 'health') {
        return base([
          { label: 'Aggregating ear-tag sensor readings', icon: 'activity' },
          { label: 'Detecting anomalies and trends', icon: 'activity' },
          { label: 'Cross-referencing recent health alerts', icon: 'file' },
          { label: 'Prioritizing animals needing attention', icon: 'file' },
          { label: 'Drafting veterinary actions', icon: 'message' },
        ]);
      }
      if (type === 'compliance') {
        return base([
          { label: 'Checking visitor & vehicle logs', icon: 'shield' },
          { label: 'Verifying disinfection & isolation', icon: 'shield' },
          { label: 'Reviewing vaccination & tasks', icon: 'file' },
          { label: 'Computing compliance score', icon: 'shield' },
          { label: 'Preparing action checklist', icon: 'message' },
        ]);
      }
      if (type === 'digital_twin') {
        return base([
          { label: 'Loading current farm baseline', icon: 'lightbulb' },
          { label: 'Applying temperature delta scenario', icon: 'lightbulb' },
          { label: 'Estimating heat-stress risk', icon: 'activity' },
          { label: 'Projecting feed/water impacts', icon: 'file' },
          { label: 'Generating mitigation plan', icon: 'message' },
        ]);
      }
      if (type === 'news') {
        return base([
          { label: 'Fetching latest livestock updates', icon: 'news' },
          { label: 'Filtering poultry/pig relevance', icon: 'file' },
          { label: 'Summarizing key developments', icon: 'news' },
          { label: 'Highlighting actionable alerts', icon: 'message' },
        ]);
      }
      // context
      return base([
        { label: 'Compiling farm overview', icon: 'file' },
        { label: 'Checking pending tasks', icon: 'file' },
        { label: 'Reviewing recent activity logs', icon: 'file' },
        { label: 'Summarizing current risks', icon: 'message' },
      ]);
    };

    const steps = buildSteps(agentType);
    setAnalysisSteps(steps);

    const stepDurationMs = 600;
    steps.forEach((_, idx) => {
      setTimeout(() => {
        setAnalysisSteps(prev => prev.map((s, i) => {
          if (i < idx) return { ...s, status: 'done' };
          if (i === idx) return { ...s, status: 'in_progress' };
          return { ...s, status: 'pending' };
        }));
      }, idx * stepDurationMs);
    });

    const finalizeAt = steps.length * stepDurationMs + 400;
    setTimeout(() => {
      setAnalysisSteps(prev => prev.map(s => ({ ...s, status: 'done' })));
      let response = '';
      if (agentType === 'weather') {
        response = 'Based on the Weather Agent analysis: Current temperature is 29°C with 66% humidity. Forecast shows mild conditions for the next 3 days, ideal for poultry. Heat stress risk is low. Recommend maintaining adequate ventilation in sheds.';
      } else if (agentType === 'health') {
        response = 'Health Agent Alert: Animal ET-003 shows abnormal vitals - temperature at 38.5°C (below normal range) and significantly reduced activity. Recommend immediate veterinary inspection. ET-002 also showing slightly reduced activity levels - monitor closely for next 24 hours.';
      } else if (agentType === 'compliance') {
        response = 'Compliance Agent: Key biosecurity protocols - 1) All visitors must scan QR code at entry, 2) Vehicle disinfection mandatory before entry, 3) Maintain 24-hour gap between farm visits, 4) Weekly health inspections required, 5) Vaccination records must be up to date. Current compliance: 87%. Review missed tasks in Logs section.';
      } else if (agentType === 'digital_twin') {
        response = 'Digital Twin Simulation: If temperature rises by 3°C (to 32°C), heat stress risk increases significantly for your poultry flock. Recommendations: 1) Increase ventilation by 30%, 2) Provide additional water stations, 3) Consider misting systems for cooling, 4) Monitor birds every 2 hours for panting/lethargy. Estimated impact: 15-20% reduction in feed intake, potential 5% increase in mortality if unmanaged.';
      } else if (agentType === 'news') {
        response = 'News Agent Update: Latest in Kerala livestock sector - 1) New subsidy scheme announced for poultry farmers, 2) Avian influenza outbreak reported in neighboring state - heighten biosecurity, 3) Feed prices stable this quarter, 4) Government launching digital health tracking initiative.';
      } else {
        response = 'Context Agent: Your farm currently has 3 animals being monitored. 1 is in critical condition, 1 shows warning signs, and 1 is healthy. You have 2 tasks pending for today. Recent activity: Feed delivery logged 2 hours ago, Vet visit completed yesterday. Weather is favorable with no immediate risks. Recommend addressing the critical health alert for ET-003 immediately.';
      }

      const aiMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response,
        agentType: agentType as any,
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, aiMessage]);
      setIsLoading(false);
      setCurrentAnalyzingAgent('');
    }, finalizeAt);
  };

  const handleQuestionClick = (question: string) => {
    setInputText(question);
  };

  return (
    <div className="min-h-screen">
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
                      <option value="english">🇺🇸 English</option>
                      <option value="hindi">🇮🇳 Hindi</option>
                      <option value="malayalam">🇮🇳 Malayalam</option>
                      <option value="punjabi">🇮🇳 Punjabi</option>
                      <option value="tamil">🇮🇳 Tamil</option>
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
                        {message.role === 'assistant' && message.agentType && (
                          <div className="flex items-center gap-2 mb-2 pb-2 border-b border-slate-100">
                            <div className={cn(
                              'w-6 h-6 rounded-lg flex items-center justify-center',
                              message.agentType === 'weather' && 'bg-sky-100',
                              message.agentType === 'health' && 'bg-rose-100',
                              message.agentType === 'news' && 'bg-emerald-100',
                              message.agentType === 'compliance' && 'bg-purple-100',
                              message.agentType === 'context' && 'bg-teal-100',
                              message.agentType === 'digital_twin' && 'bg-amber-100'
                            )}>
                              {message.agentType === 'weather' && <Cloud className="w-3.5 h-3.5 text-sky-600" />}
                              {message.agentType === 'health' && <Activity className="w-3.5 h-3.5 text-rose-600" />}
                              {message.agentType === 'news' && <Newspaper className="w-3.5 h-3.5 text-emerald-600" />}
                              {message.agentType === 'compliance' && <Shield className="w-3.5 h-3.5 text-purple-600" />}
                              {message.agentType === 'context' && <MessageSquare className="w-3.5 h-3.5 text-teal-600" />}
                              {message.agentType === 'digital_twin' && <Lightbulb className="w-3.5 h-3.5 text-amber-600" />}
                            </div>
                            <span className={cn(
                              'text-xs font-semibold',
                              message.agentType === 'weather' && 'text-sky-600',
                              message.agentType === 'health' && 'text-rose-600',
                              message.agentType === 'news' && 'text-emerald-600',
                              message.agentType === 'compliance' && 'text-purple-600',
                              message.agentType === 'context' && 'text-teal-600',
                              message.agentType === 'digital_twin' && 'text-amber-600'
                            )}>
                              {agentInfo.find(a => a.type === message.agentType)?.label}
                            </span>
                          </div>
                        )}
                        <p className="text-sm whitespace-pre-line leading-relaxed">{message.content}</p>
                        <p className={cn(
                          'text-xs mt-3',
                          message.role === 'user' ? 'text-emerald-200' : 'text-slate-400'
                        )}>
                          {new Date(message.timestamp).toLocaleTimeString()}
                        </p>
                      </div>
                    </div>
                  ))}

                  {/* Loading State */}
                  {isLoading && (
                    <div className="flex justify-start">
                      <div className="max-w-[85%] rounded-2xl p-5 bg-white border border-slate-200 shadow-sm w-full">
                        <div className="flex items-center gap-3 mb-4">
                          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center">
                            <Bot className="w-4 h-4 text-white animate-pulse" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-slate-800">{currentAnalyzingAgent}</p>
                            <p className="text-xs text-slate-500">Analyzing your query...</p>
                          </div>
                        </div>
                        {analysisSteps.length > 0 && (
                          <div className="space-y-2">
                            {analysisSteps.map((step) => (
                              <div key={step.id} className="flex items-center gap-3">
                                {step.status === 'done' ? (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                                ) : step.status === 'in_progress' ? (
                                  <div className="w-4 h-4 border-2 border-emerald-200 border-t-emerald-500 rounded-full animate-spin flex-shrink-0" />
                                ) : (
                                  <Circle className="w-4 h-4 text-slate-300 flex-shrink-0" />
                                )}
                                <span className={cn(
                                  'text-sm',
                                  step.status === 'done' && 'text-emerald-700',
                                  step.status === 'in_progress' && 'text-slate-700 font-medium',
                                  step.status === 'pending' && 'text-slate-400'
                                )}>
                                  {step.label}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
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
                      onKeyPress={(e) => e.key === 'Enter' && !isLoading && handleSendMessage()}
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

        {/* PDF Viewer - Full Width Below */}
        <div className="mt-8">
          <GlowCard glowColor="blue">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
                <FileText className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="font-bold text-slate-800">Reference Document</h3>
                <p className="text-xs text-slate-500">test.pdf</p>
              </div>
            </div>
            <div className="relative border border-slate-200 rounded-xl bg-white overflow-hidden">
              <Document file={pdfUrl} loading={<div className="p-6 text-slate-500">Loading PDF...</div>}>
                <div className="relative w-full flex justify-center bg-slate-50 py-4">
                  <div className="relative shadow-md">
                    {(() => {
                      // Track text item indices so we can highlight a span after the trigger phrase.
                      let textItemCounter = -1;
                      let highlightStartIndex: number | null = null;
                      return (
                        <Page
                          pageNumber={highlightPage}
                          renderTextLayer
                          renderAnnotationLayer={false}
                          customTextRenderer={(textItem) => {
                            textItemCounter += 1;
                            const text = textItem.str;
                            const lowerText = text.toLowerCase();

                            // If we've already started highlighting, continue for the configured span.
                            let shouldHighlight =
                              highlightStartIndex !== null &&
                              textItemCounter <= highlightStartIndex + highlightFollowingItems;

                            // If the current text contains any trigger term, start highlighting from here.
                            const hitsTerm = highlightTerms.some(term => {
                              const lowerTerm = term.toLowerCase();
                              if (lowerText.includes(lowerTerm)) return true;
                              // Also match if this text item is exactly one of the words in the term (in case the PDF splits words).
                              return lowerTerm.split(' ').some(word => word && lowerText === word);
                            });

                            if (hitsTerm) {
                              highlightStartIndex = textItemCounter;
                              shouldHighlight = true;
                            }

                            return shouldHighlight
                              ? `<span class="pdf-highlight">${text}</span>`
                              : text;
                          }}
                          width={1200}
                        />
                      );
                    })()}
                  </div>
                </div>
              </Document>
              <div className="p-3 text-xs text-slate-500 border-t border-slate-200 flex items-center justify-between">
                <span>Highlighting snippet: "{highlightTerms[0]}" on page {highlightPage}</span>
                <span className="text-amber-600">Highlight uses text matching; exact positioning depends on PDF text spans.</span>
              </div>
            </div>
          </GlowCard>
        </div>
      </div>
    </div>
  );
};

export default AIAssistant;
