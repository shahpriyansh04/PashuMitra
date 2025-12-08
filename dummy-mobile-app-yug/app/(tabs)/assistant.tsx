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
} from 'react-native';
import { Send, Mic, Volume2 } from 'lucide-react-native';
import { ChatMessage } from '@/types';
import { Language, useLanguage } from '@/context/LanguageContext';

const systemMessages = [
  "Hello! I'm your AI farm assistant. I can help you with weather alerts, animal health monitoring, biosecurity compliance, and farm management. How can I assist you today?",
  "Based on current weather data, I recommend activating cooling systems as temperature is rising above 28°C.",
  "Bird PT002 shows reduced activity. I suggest checking the feed distribution in that area.",
  "Your farm compliance score is 87%. Would you like me to explain which areas need improvement?",
  "According to the vaccination schedule, Batch B-104 is due for ND vaccine in 3 days.",
];

export default function AssistantScreen() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      role: 'assistant',
      content: systemMessages[0],
      timestamp: new Date().toISOString(),
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const { currentLanguage, setLanguage } = useLanguage();
  const scrollViewRef = useRef<ScrollView>(null);

  const languages = ['English', 'Hindi', 'Malayalam', 'Tamil', 'Telugu'];

  useEffect(() => {
    scrollViewRef.current?.scrollToEnd({ animated: true });
  }, [messages]);

  const handleSend = () => {
    if (!inputText.trim()) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: inputText,
      timestamp: new Date().toISOString(),
    };

    setMessages([...messages, userMessage]);
    setInputText('');

    setTimeout(() => {
      const responseIndex = Math.floor(Math.random() * systemMessages.length);
      const assistantMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: systemMessages[responseIndex],
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMessage]);
    }, 1000);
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
          <View
            key={message.id}
            style={[
              styles.messageBubble,
              message.role === 'user' ? styles.userMessage : styles.assistantMessage,
            ]}
          >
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
          </View>
        ))}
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
        />

        <TouchableOpacity
          style={[styles.sendButton, !inputText.trim() && styles.sendButtonDisabled]}
          onPress={handleSend}
          disabled={!inputText.trim()}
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
  messageBubble: {
    maxWidth: '80%',
    padding: 12,
    borderRadius: 16,
    marginBottom: 12,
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
