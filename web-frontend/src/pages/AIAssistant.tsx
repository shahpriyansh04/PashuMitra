import { useState, useEffect, useRef } from 'react';
import { Send, Mic, MessageSquare, Cloud, Activity, FileText, Newspaper, Shield, Lightbulb } from 'lucide-react';
import { ChatMessage } from '../types';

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

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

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

  const getAgentColor = (agentType?: string) => {
    const agent = agentInfo.find(a => a.type === agentType);
    return agent ? agent.color : 'teal';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-800">AI Assistant</h1>
        <p className="text-slate-600 mt-1">Multi-agent system for comprehensive farm management</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {agentInfo.map((agent) => {
          const Icon = agent.icon;
          const pastelColors = {
            blue: { bg: 'bg-blue-50', border: 'border-blue-100', icon: 'text-blue-400', text: 'text-blue-600' },
            red: { bg: 'bg-rose-50', border: 'border-rose-100', icon: 'text-rose-400', text: 'text-rose-600' },
            green: { bg: 'bg-emerald-50', border: 'border-emerald-100', icon: 'text-emerald-400', text: 'text-emerald-600' },
            purple: { bg: 'bg-purple-50', border: 'border-purple-100', icon: 'text-purple-400', text: 'text-purple-600' },
            teal: { bg: 'bg-teal-50', border: 'border-teal-100', icon: 'text-teal-400', text: 'text-teal-600' },
            yellow: { bg: 'bg-amber-50', border: 'border-amber-100', icon: 'text-amber-400', text: 'text-amber-600' },
          };
          const colors = pastelColors[agent.color as keyof typeof pastelColors] || pastelColors.teal;
          return (
            <div
              key={agent.type}
              className={`${colors.bg} ${colors.border} border rounded-lg p-3 text-center hover:shadow-sm transition-all duration-200`}
            >
              <Icon className={`w-6 h-6 ${colors.icon} mx-auto mb-1`} />
              <p className="text-xs font-medium text-slate-700">{agent.label}</p>
              <p className="text-xs text-slate-500 mt-1">{agent.description}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3">
          <div className="bg-white rounded-lg shadow-md border border-slate-200 flex flex-col h-[600px]">
            <div className="p-4 border-b border-slate-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <MessageSquare className="w-5 h-5 text-green-600" />
                  <span className="font-semibold text-slate-800">Chat</span>
                </div>
                <select
                  value={selectedLanguage}
                  onChange={(e) => setSelectedLanguage(e.target.value)}
                  className="px-3 py-1 border border-slate-300 rounded-lg text-sm"
                >
                  <option value="english">English</option>
                  <option value="hindi">Hindi</option>
                  <option value="malayalam">Malayalam</option>
                  <option value="punjabi">Punjabi</option>
                  <option value="tamil">Tamil</option>
                </select>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[80%] rounded-lg p-4 ${message.role === 'user'
                      ? 'bg-green-600 text-white'
                      : `bg-${getAgentColor(message.agentType)}-50 text-slate-800 border border-${getAgentColor(message.agentType)}-200`
                      }`}
                  >
                    {message.role === 'assistant' && message.agentType && (
                      <p className={`text-xs font-medium text-${getAgentColor(message.agentType)}-600 mb-2`}>
                        {agentInfo.find(a => a.type === message.agentType)?.label}
                      </p>
                    )}
                    <p className="text-sm whitespace-pre-line">{message.content}</p>
                    <p className={`text-xs mt-2 ${message.role === 'user' ? 'text-green-100' : 'text-slate-500'}`}>
                      {new Date(message.timestamp).toLocaleTimeString()}
                    </p>
                  </div>
                </div>
              ))}

              {isLoading && (
                <div className="flex justify-start">
                  <div className="max-w-[80%] rounded-lg p-4 bg-slate-50 text-slate-800 border border-slate-200 w-full">
                    <div className="flex items-center space-x-2">
                      <div className="w-4 h-4 border-2 border-slate-300 border-t-blue-500 rounded-full animate-spin"></div>
                      <p className="text-sm text-slate-700 font-medium">
                        {currentAnalyzingAgent} analyzing...
                      </p>
                    </div>
                    {analysisSteps.length > 0 && (
                      <div className="mt-2 flex items-center space-x-2">
                        <FileText className="w-4 h-4 text-blue-500" />
                        <p className="text-sm text-slate-600">
                          {analysisSteps.find(s => s.status === 'in_progress')?.label || analysisSteps[0]?.label}
                        </p>
                      </div>
                    )}
                    <div className="mt-3 flex items-center space-x-3">
                      <div className={`w-2 h-2 rounded-full bg-${getAgentColor(messages[messages.length - 1]?.agentType)}-500`}></div>
                      <span className={`text-xs underline text-${getAgentColor(messages[messages.length - 1]?.agentType)}-700`}>{currentAnalyzingAgent} Analysis</span>
                      <span className="text-xs text-slate-500">{new Date().toLocaleTimeString()}</span>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="p-4 border-t border-slate-200">
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setIsRecording(!isRecording)}
                  disabled={isLoading}
                  className={`p-3 rounded-lg transition-colors ${isRecording
                    ? 'bg-red-600 text-white'
                    : isLoading
                      ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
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
                  className={`flex-1 px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent ${isLoading ? 'bg-slate-50 text-slate-400 cursor-not-allowed' : ''
                    }`}
                />
                <button
                  onClick={handleSendMessage}
                  disabled={isLoading || !inputText.trim()}
                  className={`p-3 rounded-lg transition-colors ${isLoading || !inputText.trim()
                    ? 'bg-slate-300 text-slate-400 cursor-not-allowed'
                    : 'bg-green-600 text-white hover:bg-green-700'
                    }`}
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
              {isRecording && (
                <div className="mt-2 flex items-center space-x-2 text-sm text-red-600">
                  <div className="w-2 h-2 bg-red-600 rounded-full animate-pulse"></div>
                  <span>Recording in {selectedLanguage}...</span>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-white rounded-lg shadow-md border border-slate-200 p-4">
            <h3 className="font-semibold text-slate-800 mb-3">Quick Questions</h3>
            <div className="space-y-2">
              {sampleQuestions.map((question, idx) => (
                <button
                  key={idx}
                  onClick={() => handleQuestionClick(question)}
                  className="w-full text-left p-3 bg-slate-50 hover:bg-green-50 rounded-lg text-sm text-slate-700 hover:text-green-700 transition-colors border border-slate-200 hover:border-green-300"
                >
                  {question}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-lg border border-blue-200 p-4">
            <h3 className="font-semibold text-blue-800 mb-2">Agent Capabilities</h3>
            <ul className="space-y-2 text-sm text-blue-700">
              <li>• Real-time weather alerts</li>
              <li>• Health anomaly detection</li>
              <li>• Compliance checking</li>
              <li>• Scenario simulations</li>
              <li>• Latest news updates</li>
              <li>• Holistic farm insights</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIAssistant;
