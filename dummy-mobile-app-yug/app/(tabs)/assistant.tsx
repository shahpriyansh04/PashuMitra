import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Send, Mic, Volume2, AlertTriangle, Cloud, Droplets, Wind, Eye } from 'lucide-react-native';
import { ChatMessage } from '@/types';
import { Language, useLanguage } from '@/context/LanguageContext';

const API_BASE_URL = 'https://b01f14b7bcad.ngrok-free.app';

interface WeatherData {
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
}

interface WeatherWeeklyData {
  type: 'weather_weekly';
  [date: string]: Array<{
    time: string;
    temp: number;
    description: string;
    humidity: number;
  }>;
}

interface RAGResponse {
  type: 'RAG';
  response: string;
  references: Array<{
    filename: string;
    page_number: number;
    line_number: number;
    keyword: string;
  }>;
}

interface AlertsResponse {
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
}

type APIResponse = WeatherData | WeatherWeeklyData | RAGResponse | AlertsResponse;

const WeatherCard: React.FC<{ data: WeatherData }> = ({ data }) => (
  <View style={styles.weatherCard}>
    <View style={styles.weatherHeader}>
      <Cloud size={32} color="#3b82f6" />
      <Text style={styles.weatherLocation}>{data.name}</Text>
    </View>
    <View style={styles.weatherMain}>
      <Text style={styles.weatherTemp}>{Math.round(data.main.temp)}°C</Text>
      <Text style={styles.weatherDescription}>{data.weather[0]?.description}</Text>
    </View>
    <View style={styles.weatherDetails}>
      <View style={styles.weatherDetail}>
        <Droplets size={16} color="#6b7280" />
        <Text style={styles.weatherDetailText}>{data.main.humidity}%</Text>
      </View>
      <View style={styles.weatherDetail}>
        <Wind size={16} color="#6b7280" />
        <Text style={styles.weatherDetailText}>{data.wind.speed} m/s</Text>
      </View>
      <View style={styles.weatherDetail}>
        <Eye size={16} color="#6b7280" />
        <Text style={styles.weatherDetailText}>{data.visibility}m</Text>
      </View>
    </View>
  </View>
);

const WeatherWeeklyCard: React.FC<{ data: WeatherWeeklyData }> = ({ data }) => {
  const dates = Object.keys(data).filter(key => key !== 'type');
  
  return (
    <ScrollView style={styles.weatherWeeklyCard} nestedScrollEnabled>
      <Text style={styles.weatherWeeklyTitle}>Weekly Forecast</Text>
      {dates.map(date => (
        <View key={date} style={styles.weatherDaySection}>
          <Text style={styles.weatherDate}>{new Date(date).toLocaleDateString('en-US', { 
            weekday: 'short', 
            month: 'short', 
            day: 'numeric' 
          })}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.weatherTimeSlots}>
            {data[date].map((slot, idx) => (
              <View key={idx} style={styles.weatherTimeSlot}>
                <Text style={styles.weatherTime}>{slot.time}</Text>
                <Text style={styles.weatherSlotTemp}>{Math.round(slot.temp)}°C</Text>
                <Text style={styles.weatherSlotDesc}>{slot.description}</Text>
              </View>
            ))}
          </ScrollView>
        </View>
      ))}
    </ScrollView>
  );
};

const AlertsCard: React.FC<{ data: AlertsResponse }> = ({ data }) => {
  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return '#dc2626';
      case 'high': return '#ea580c';
      case 'medium': return '#f59e0b';
      case 'low': return '#10b981';
      default: return '#6b7280';
    }
  };

  return (
    <View style={styles.alertsCard}>
      <View style={styles.alertsHeader}>
        <AlertTriangle size={24} color="#f59e0b" />
        <Text style={styles.alertsTitle}>{data.message}</Text>
      </View>
      <Text style={styles.alertsCount}>{data.count} alerts found</Text>
      <ScrollView style={styles.alertsList} nestedScrollEnabled>
        {data.alerts.slice(0, 10).map((alert, idx) => (
          <View key={idx} style={styles.alertItem}>
            <View style={styles.alertItemHeader}>
              <View style={[styles.severityBadge, { backgroundColor: getSeverityColor(alert.severity) }]}>
                <Text style={styles.severityText}>{alert.severity.toUpperCase()}</Text>
              </View>
              <Text style={styles.alertDistance}>{alert.distance_km}km away</Text>
            </View>
            <Text style={styles.alertProblem}>{alert.problem_reported}</Text>
            <View style={styles.alertMeta}>
              <Text style={styles.alertMetaText}>Pincode: {alert.pincode}</Text>
              <Text style={styles.alertMetaText}>{alert.days_ago === 0 ? 'Today' : `${alert.days_ago} days ago`}</Text>
            </View>
          </View>
        ))}
      </ScrollView>
      {data.count > 10 && (
        <Text style={styles.alertsMore}>+ {data.count - 10} more alerts</Text>
      )}
    </View>
  );
};

const RAGResponseCard: React.FC<{ data: RAGResponse }> = ({ data }) => (
  <View style={styles.ragCard}>
    <Text style={styles.ragText}>{data.response}</Text>
    {data.references.length > 0 && (
      <View style={styles.ragReferences}>
        <Text style={styles.ragRefTitle}>References:</Text>
        {data.references.map((ref, idx) => (
          <Text key={idx} style={styles.ragRefText}>
            • {ref.filename} (Page {ref.page_number})
          </Text>
        ))}
      </View>
    )}
  </View>
);

export default function AssistantScreen() {
  const [messages, setMessages] = useState<Array<ChatMessage & { data?: APIResponse }>>([
    {
      id: '1',
      role: 'assistant',
      content: "Hello! I'm your AI farm assistant. I can help you with weather alerts, animal health monitoring, biosecurity compliance, and farm management. How can I assist you today?",
      timestamp: new Date().toISOString(),
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { currentLanguage, setLanguage } = useLanguage();
  const scrollViewRef = useRef<ScrollView>(null);

  const languages = ['English', 'Hindi', 'Malayalam', 'Tamil', 'Telugu'];
  const FARMER_ID = '6931e9d27dfdee2a44375e15'; // Replace with actual farmer ID from context/auth

  useEffect(() => {
    scrollViewRef.current?.scrollToEnd({ animated: true });
  }, [messages]);

  const handleSend = async () => {
    if (!inputText.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: inputText,
      timestamp: new Date().toISOString(),
    };

    setMessages(prev => [...prev, userMessage]);
    const query = inputText;
    setInputText('');
    setIsLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          farmer_id: FARMER_ID,
          language: currentLanguage,
          query: query,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to get response from server');
      }

      const data: APIResponse = await response.json();
      
      let content = '';
      if (data.type === 'RAG') {
        // Don't set content - it will be shown in RAGResponseCard only
        content = '';
      } else if (data.type === 'weather') {
        content = `Current weather in ${data.name}`;
      } else if (data.type === 'weather_weekly') {
        content = 'Here\'s your weekly weather forecast';
      } else if (data.type === 'alerts') {
        content = `Found ${data.count} disease alerts nearby`;
      }

      const assistantMessage: ChatMessage & { data?: APIResponse } = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: content,
        timestamp: new Date().toISOString(),
        data: data,
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Error:', error);
      Alert.alert('Error', 'Failed to get response. Please try again.');
      
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.',
        timestamp: new Date().toISOString(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVoiceInput = () => {
    setIsRecording(!isRecording);
    if (!isRecording) {
      Alert.alert('Recording', `Voice input in ${currentLanguage} started`);
      setTimeout(() => {
        setIsRecording(false);
        setInputText('What is the health status of my animals?');
      }, 2000);
    }
  };

  const handleTextToSpeech = (text: string) => {
    Alert.alert('Speaking', `Reading message aloud in ${currentLanguage}`);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      <View style={styles.header}>
        <Text style={styles.headerTitle}>AI Multi-Agent Assistant</Text>
        <View style={styles.languageSelector}>
          <Text style={styles.languageLabel}>Language: </Text>
          <TouchableOpacity
            onPress={() => {
              Alert.alert(
                'Select Language',
                'Choose your preferred language',
                languages.map((lang) => ({
                  text: lang,
                  onPress: () => setLanguage(lang as any as Language),
                }))
              );
            }}
          >
            <Text style={styles.languageValue}>{currentLanguage}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.agentInfo}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.agentsList}>
          {[
            { name: 'Weather', color: '#3b82f6' },
            { name: 'Health', color: '#10b981' },
            { name: 'News', color: '#f59e0b' },
            { name: 'Compliance', color: '#8b5cf6' },
            { name: 'Context', color: '#ec4899' },
            { name: 'What-If', color: '#06b6d4' },
          ].map((agent) => (
            <View key={agent.name} style={[styles.agentBadge, { backgroundColor: agent.color }]}>
              <Text style={styles.agentText}>{agent.name}</Text>
            </View>
          ))}
        </ScrollView>
      </View>

      <ScrollView
        ref={scrollViewRef}
        style={styles.messagesContainer}
        contentContainerStyle={styles.messagesContent}
      >
        {messages.map((message) => (
          <View key={message.id} style={styles.messageWrapper}>
            <View
              style={[
                styles.messageBubble,
                message.role === 'user' ? styles.userMessage : styles.assistantMessage,
              ]}
            >
              {message.content ? (
                <>
                  <Text
                    style={[
                      styles.messageText,
                      message.role === 'user' && styles.userMessageText,
                    ]}
                  >
                    {message.content}
                  </Text>
                  <View style={styles.messageFooter}>
                    <Text style={[
                      styles.messageTime,
                      message.role === 'user' && styles.userMessageTime,
                    ]}>
                      {new Date(message.timestamp).toLocaleTimeString('en-US', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </Text>
                    {message.role === 'assistant' && (
                      <TouchableOpacity
                        style={styles.speakButton}
                        onPress={() => handleTextToSpeech(message.content)}
                      >
                        <Volume2 size={16} color="#6b7280" />
                      </TouchableOpacity>
                    )}
                  </View>
                </>
              ) : (
                <Text style={styles.messageTime}>
                  {new Date(message.timestamp).toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </Text>
              )}
            </View>
            
            {message.role === 'assistant' && message.data && (
              <View style={styles.dataCardWrapper}>
                {message.data.type === 'weather' && <WeatherCard data={message.data} />}
                {message.data.type === 'weather_weekly' && <WeatherWeeklyCard data={message.data} />}
                {message.data.type === 'RAG' && <RAGResponseCard data={message.data} />}
                {message.data.type === 'alerts' && <AlertsCard data={message.data} />}
              </View>
            )}
          </View>
        ))}
        {isLoading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="small" color="#2563eb" />
            <Text style={styles.loadingText}>Thinking...</Text>
          </View>
        )}
      </ScrollView>

      <View style={styles.inputContainer}>
        <TouchableOpacity
          style={[styles.voiceButton, isRecording && styles.voiceButtonActive]}
          onPress={handleVoiceInput}
        >
          <Mic size={24} color="#ffffff" />
        </TouchableOpacity>

        <TextInput
          style={styles.input}
          value={inputText}
          onChangeText={setInputText}
          placeholder="Ask about weather, health, compliance..."
          placeholderTextColor="#9ca3af"
          multiline
          maxLength={500}
          editable={!isLoading}
        />

        <TouchableOpacity
          style={[styles.sendButton, (!inputText.trim() || isLoading) && styles.sendButtonDisabled]}
          onPress={handleSend}
          disabled={!inputText.trim() || isLoading}
        >
          <Send size={24} color="#ffffff" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  languageSelector: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  languageLabel: {
    fontSize: 14,
    color: '#6b7280',
  },
  languageValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2563eb',
    textDecorationLine: 'underline',
  },
  agentInfo: {
    backgroundColor: '#ffffff',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  agentsList: {
    paddingHorizontal: 16,
  },
  agentBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
  },
  agentText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#ffffff',
  },
  messagesContainer: {
    flex: 1,
  },
  messagesContent: {
    padding: 16,
    paddingBottom: 24,
  },
  messageWrapper: {
    marginBottom: 12,
  },
  messageBubble: {
    maxWidth: '80%',
    padding: 12,
    borderRadius: 16,
  },
  userMessage: {
    alignSelf: 'flex-end',
    backgroundColor: '#2563eb',
  },
  assistantMessage: {
    alignSelf: 'flex-start',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  messageText: {
    fontSize: 15,
    color: '#111827',
    lineHeight: 20,
  },
  userMessageText: {
    color: '#ffffff',
  },
  messageFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  messageTime: {
    fontSize: 11,
    color: '#9ca3af',
  },
  userMessageTime: {
    color: '#dbeafe',
  },
  speakButton: {
    padding: 4,
  },
  dataCardWrapper: {
    marginTop: 8,
    alignSelf: 'flex-start',
    maxWidth: '90%',
  },
  weatherCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    minWidth: 280,
  },
  weatherHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  weatherLocation: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 8,
  },
  weatherMain: {
    alignItems: 'center',
    marginBottom: 16,
  },
  weatherTemp: {
    fontSize: 48,
    fontWeight: '700',
    color: '#111827',
  },
  weatherDescription: {
    fontSize: 16,
    color: '#6b7280',
    textTransform: 'capitalize',
  },
  weatherDetails: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  weatherDetail: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  weatherDetailText: {
    fontSize: 14,
    color: '#6b7280',
  },
  weatherWeeklyCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    minWidth: 320,
    maxHeight: 300,
  },
  weatherWeeklyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  weatherDaySection: {
    marginBottom: 12,
  },
  weatherDate: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  weatherTimeSlots: {
    flexDirection: 'row',
    maxHeight: 100,
  },
  weatherTimeSlot: {
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
    padding: 12,
    marginRight: 8,
    alignItems: 'center',
    minWidth: 80,
  },
  weatherTime: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 4,
  },
  weatherSlotTemp: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  weatherSlotDesc: {
    fontSize: 11,
    color: '#6b7280',
    textAlign: 'center',
  },
  alertsCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    minWidth: 320,
    maxHeight: 400,
  },
  alertsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  alertsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 8,
    flex: 1,
  },
  alertsCount: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 12,
  },
  alertsList: {
    maxHeight: 300,
  },
  alertItem: {
    backgroundColor: '#f9fafb',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#f59e0b',
  },
  alertItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  severityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  severityText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#ffffff',
  },
  alertDistance: {
    fontSize: 12,
    color: '#6b7280',
  },
  alertProblem: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  alertMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  alertMetaText: {
    fontSize: 12,
    color: '#6b7280',
  },
  alertsMore: {
    fontSize: 12,
    color: '#2563eb',
    textAlign: 'center',
    marginTop: 8,
    fontWeight: '600',
  },
  ragCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    minWidth: 280,
  },
  ragText: {
    fontSize: 15,
    color: '#111827',
    lineHeight: 22,
    marginBottom: 12,
  },
  ragReferences: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  ragRefTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
    marginBottom: 6,
  },
  ragRefText: {
    fontSize: 11,
    color: '#6b7280',
    marginBottom: 2,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  loadingText: {
    fontSize: 14,
    color: '#6b7280',
    marginLeft: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    gap: 8,
  },
  voiceButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#10b981',
    justifyContent: 'center',
    alignItems: 'center',
  },
  voiceButtonActive: {
    backgroundColor: '#ef4444',
  },
  input: {
    flex: 1,
    backgroundColor: '#f3f4f6',
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    color: '#111827',
    maxHeight: 100,
  },
  sendButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#2563eb',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: '#9ca3af',
  },
});