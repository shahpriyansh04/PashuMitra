import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Dimensions,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { API_ENDPOINTS, API_BASE_URL } from '@/lib/config';
import { Send, ArrowLeft, Phone, MapPin } from 'lucide-react-native';

interface ChatMessage {
  _id?: string;
  senderId: string;
  receiverId: string;
  messageContent: string;
  senderName: string;
  sentTime: string | Date;
  image?: string;
}

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'farmer';
  timestamp: Date;
}

const { width } = Dimensions.get('window');

export default function ChatDetailScreen() {
  const params = useLocalSearchParams<{
    id: string; // This is the farmer's ID (chatContactId)
    name: string;
    phone: string;
    location: string;
  }>();
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Map API chat messages to UI messages
  const mapChatToMessage = useCallback((chat: ChatMessage): Message => {
    const isFromUser = chat.senderId === user?.id;
    return {
      id: chat._id || Date.now().toString(),
      text: chat.messageContent || '',
      sender: isFromUser ? 'user' : 'farmer',
      timestamp: chat.sentTime ? new Date(chat.sentTime) : new Date(),
    };
  }, [user?.id]);

  // Fetch messages from API
  const fetchMessages = useCallback(async () => {
    if (!user?.id || !params.id) return;

    try {
      setIsLoading(true);
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };

      if (user?.token) {
        headers['Authorization'] = `Bearer ${user.token}`;
      }

      const url = API_ENDPOINTS.chat.getChat(user.id, params.id);
      const response = await fetch(url, {
        method: 'GET',
        headers,
      });

      const data = await response.json();

      if (data.success && data.data && Array.isArray(data.data)) {
        // Sort messages by timestamp
        const sortedChats = [...data.data].sort((a, b) => {
          const timeA = new Date(a.sentTime).getTime();
          const timeB = new Date(b.sentTime).getTime();
          return timeA - timeB;
        });

        const mappedMessages = sortedChats.map(mapChatToMessage);
        setMessages(mappedMessages);
      } else {
        console.error('Failed to fetch messages:', data.message);
      }
    } catch (error: any) {
      console.error('Error fetching messages:', error);
    } finally {
      setIsLoading(false);
    }
  }, [user?.id, user?.token, params.id, mapChatToMessage]);

  // Poll messages every 5 seconds
  useEffect(() => {
    // Fetch immediately
    fetchMessages();

    // Set up polling interval
    pollIntervalRef.current = setInterval(() => {
      fetchMessages();
    }, 5000); // 5 seconds

    // Cleanup interval on unmount
    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
    };
  }, [fetchMessages]);

  // Scroll to bottom when new message is added
  useEffect(() => {
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, [messages]);

  const handleSend = async () => {
    if (!inputText.trim() || !user?.id || !params.id) return;
    if (isSending) return;

    const messageText = inputText.trim();
    setInputText('');
    setIsSending(true);

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };

      if (user?.token) {
        headers['Authorization'] = `Bearer ${user.token}`;
      }

      const requestBody = {
        senderName: user.name || 'User', // from storage
        messageContent: messageText, // typed message
        receiverId: params.id, // the person whose chat is opened (farmer)
        senderId: user.id, // my id from storage
      };

      const response = await fetch(API_ENDPOINTS.chat.sendChat, {
        method: 'POST',
        headers,
        body: JSON.stringify(requestBody),
      });

      const data = await response.json();

      if (data.success) {
        // Message sent successfully, fetch messages again to get updated list
        // This will happen automatically via polling, but we can trigger it immediately
        await fetchMessages();
      } else {
        Alert.alert('Error', data.message || 'Failed to send message');
        // Restore input text if send failed
        setInputText(messageText);
      }
    } catch (error: any) {
      console.error('Error sending message:', error);
      Alert.alert('Error', 'Failed to send message. Please try again.');
      // Restore input text if send failed
      setInputText(messageText);
    } finally {
      setIsSending(false);
    }
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <ArrowLeft size={24} color="#ffffff" />
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={styles.headerName} numberOfLines={1}>
            {params.name || 'Farmer'}
          </Text>
          {params.location && (
            <View style={styles.locationRow}>
              <MapPin size={12} color="#d1d5db" />
              <Text style={styles.headerLocation} numberOfLines={1}>
                {params.location}
              </Text>
            </View>
          )}
        </View>
        {params.phone && (
          <TouchableOpacity
            style={styles.phoneButton}
            onPress={() => {
              // Handle phone call
              // You can integrate with expo-phone-caller or Linking
            }}
          >
            <Phone size={20} color="#ffffff" />
          </TouchableOpacity>
        )}
      </View>

      {/* Messages */}
      <ScrollView
        ref={scrollViewRef}
        style={styles.messagesContainer}
        contentContainerStyle={styles.messagesContent}
        showsVerticalScrollIndicator={false}
      >
        {isLoading && messages.length === 0 ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#2563eb" />
            <Text style={styles.loadingText}>Loading messages...</Text>
          </View>
        ) : (
          messages.map((message) => (
          <View
            key={message.id}
            style={[
              styles.messageBubble,
              message.sender === 'user'
                ? styles.userMessage
                : styles.farmerMessage,
            ]}
          >
            <Text
              style={[
                styles.messageText,
                message.sender === 'user'
                  ? styles.userMessageText
                  : styles.farmerMessageText,
              ]}
            >
              {message.text}
            </Text>
            <Text
              style={[
                styles.messageTime,
                message.sender === 'user'
                  ? styles.userMessageTime
                  : styles.farmerMessageTime,
              ]}
            >
              {formatTime(message.timestamp)}
            </Text>
          </View>
          ))
        )}
      </ScrollView>

      {/* Input Area */}
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="Type a message..."
          placeholderTextColor="#9ca3af"
          value={inputText}
          onChangeText={setInputText}
          multiline
          maxLength={500}
        />
        <TouchableOpacity
          style={[
            styles.sendButton,
            (!inputText.trim() || isSending) && styles.sendButtonDisabled,
          ]}
          onPress={handleSend}
          disabled={!inputText.trim() || isSending}
        >
          {isSending ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <Send size={20} color="#ffffff" />
          )}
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
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2563eb',
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingTop: Platform.OS === 'ios' ? 50 : 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1e40af',
  },
  backButton: {
    marginRight: 12,
    padding: 4,
  },
  headerInfo: {
    flex: 1,
  },
  headerName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 2,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  headerLocation: {
    fontSize: 12,
    color: '#d1d5db',
  },
  phoneButton: {
    padding: 8,
  },
  messagesContainer: {
    flex: 1,
  },
  messagesContent: {
    padding: 16,
    paddingBottom: 8,
  },
  messageBubble: {
    maxWidth: width * 0.75,
    padding: 12,
    borderRadius: 16,
    marginBottom: 12,
  },
  userMessage: {
    alignSelf: 'flex-end',
    backgroundColor: '#2563eb',
    borderBottomRightRadius: 4,
  },
  farmerMessage: {
    alignSelf: 'flex-start',
    backgroundColor: '#ffffff',
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  messageText: {
    fontSize: 15,
    lineHeight: 20,
    marginBottom: 4,
  },
  userMessageText: {
    color: '#ffffff',
  },
  farmerMessageText: {
    color: '#111827',
  },
  messageTime: {
    fontSize: 11,
    alignSelf: 'flex-end',
  },
  userMessageTime: {
    color: '#dbeafe',
  },
  farmerMessageTime: {
    color: '#9ca3af',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    paddingBottom: Platform.OS === 'ios' ? 20 : 12,
  },
  input: {
    flex: 1,
    maxHeight: 100,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#f3f4f6',
    borderRadius: 20,
    fontSize: 15,
    color: '#111827',
    marginRight: 8,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#2563eb',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: '#d1d5db',
    opacity: 0.5,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6b7280',
  },
});

