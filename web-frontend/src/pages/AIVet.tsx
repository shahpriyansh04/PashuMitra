import { useEffect, useState, useRef } from 'react';
import { Mic, MicOff, MessageCircle, Star, Sparkles, MapPin, Phone, Video, Send, Heart, MessageSquare, X, Calendar, Clock, Stethoscope, Users, AlertTriangle, Loader2 } from 'lucide-react';
import StreamingAvatar, {
  AvatarQuality,
  StreamingEvents,
  STTProvider,
} from '@heygen/streaming-avatar';
import api from '../services/api';
import { GlowCard } from '../components/ui/glow-card';
import { StatCard } from '../components/ui/stat-card';
import { GradientText } from '../components/ui/sparkles-text';
import { cn } from '../lib/utils';

type Vet = {
  id: string;
  name: string;
  specialty: string;
  location: string;
  distance: string;
  available: boolean;
  rating: number;
};

type ApiVet = {
  _id: string;
  name: string;
  lName?: string;
  email: string;
  contactNumber: string;
  address?: string | null;
  city?: string;
  role: string;
  createdAt: string;
};

const AIVet = () => {
  const [isAvatarVisible, setIsAvatarVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isMicEnabled, setIsMicEnabled] = useState(true);
  // Video is always enabled
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const streamingAvatarRef = useRef<StreamingAvatar | null>(null);
  const videoContainerRef = useRef<HTMLDivElement>(null);

  // Chat state
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [selectedVet, setSelectedVet] = useState<Vet | null>(null);
  const [chatMessages, setChatMessages] = useState<Array<{ id: string; text: string; sender: 'user' | 'vet'; timestamp: Date }>>([]);
  const [chatInput, setChatInput] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const [isSendingMessage, setIsSendingMessage] = useState(false);

  // Vets state
  const [nearbyVets, setNearbyVets] = useState<Vet[]>([]);
  const [isLoadingVets, setIsLoadingVets] = useState(true);

  // HeyGen Configuration
  // TODO: Set your HeyGen access token here or via environment variable
  // You can get a token by calling: curl -X POST https://api.heygen.com/v1/streaming.create_token -H "x-api-key: <api-key>"
  const HEYGEN_TOKEN = "sk_V2_hgu_kqDHWHu8BAL_5E6SmQ09MJWOKiiwwyEaxDvuZhqp2akv";
  const AVATAR_NAME = 'Thaddeus_ProfessionalLook_public'; // From the original embed URL
  const KNOWLEDGE_BASE_ID = '342288c56d7d491495fa9936abcefac6'; // From the original embed URL

  // TODO: Get pincode from database
  const pincode = '462022'; // Random pincode for now, will come from database

  // Transform API vet data to UI Vet format
  const transformVetData = (apiVet: ApiVet): Vet => {
    const fullName = apiVet.lName ? `${apiVet.name} ${apiVet.lName}` : apiVet.name;
    const specialties = ['Poultry Specialist', 'Livestock Veterinarian', 'Farm Animal Health', 'Veterinary Surgeon', 'Animal Health Expert'];
    const randomSpecialty = specialties[Math.floor(Math.random() * specialties.length)];

    // Generate random distance (5-25 km) and rating (4.5-5.0)
    const distance = `${Math.floor(Math.random() * 20) + 5} km`;
    const rating = parseFloat((Math.random() * 0.5 + 4.5).toFixed(1));

    return {
      id: apiVet._id,
      name: `Dr. ${fullName}`,
      specialty: randomSpecialty,
      location: apiVet.city || apiVet.address || 'Location not specified',
      distance,
      available: Math.random() > 0.3, // 70% chance of being available
      rating,
    };
  };

  // Fetch vets from API
  const fetchVets = async () => {
    try {
      setIsLoadingVets(true);
      const response = await api.get('/vet/get-all');
      const apiVets: ApiVet[] = response.data?.data || [];

      // Transform API vets to UI format
      const transformedVets = apiVets.map(transformVetData);
      setNearbyVets(transformedVets);
    } catch (error) {
      console.error('Error fetching vets:', error);
      // Keep empty array on error, UI will show no vets
      setNearbyVets([]);
    } finally {
      setIsLoadingVets(false);
    }
  };

  // Mock next appointment data
  const nextAppointment = {
    date: new Date('2024-12-20'),
    vet: 'Dr. Rajesh Kumar',
    time: '10:30 AM',
    specialty: 'Poultry Specialist',
  };

  // Google Maps embed URL for veterinarians near the pincode
  // Using Google Maps embed format that works without API key
  // This dynamically updates when pincode changes
  const googleMapsUrl = `https://www.google.com/maps?q=veterinarians+near+${pincode}+India&output=embed&zoom=13`;

  // Fetch vets on component mount
  useEffect(() => {
    fetchVets();
  }, []);

  useEffect(() => {
    return () => {
      // Cleanup: Stop avatar session when component unmounts
      if (streamingAvatarRef.current) {
        try {
          streamingAvatarRef.current.stopAvatar();
        } catch (err) {
          console.error('Error stopping avatar:', err);
        }
        streamingAvatarRef.current = null;
      }
    };
  }, []);

  // Poll for new chat messages every 5 seconds when chat is open
  useEffect(() => {
    if (!isChatOpen || !selectedVet) {
      // Clear interval if chat is closed
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }
      return;
    }

    // Get farmer ID from localStorage
    const storedFarmer = localStorage.getItem('farmer');
    if (!storedFarmer) {
      return;
    }

    const farmerData = JSON.parse(storedFarmer);
    const farmerId = farmerData.id;

    if (!farmerId) {
      return;
    }

    // Fetch messages immediately
    fetchChatMessages(farmerId, selectedVet.id);

    // Set up polling every 5 seconds
    pollingIntervalRef.current = setInterval(() => {
      fetchChatMessages(farmerId, selectedVet.id);
    }, 5000);

    // Cleanup interval on unmount or when dependencies change
    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }
    };
  }, [isChatOpen, selectedVet]);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages]);

  const startConsultation = async () => {
    if (!HEYGEN_TOKEN) {
      setError('HeyGen token is not configured. Please set VITE_HEYGEN_TOKEN environment variable.');
      return;
    }

    setIsLoading(true);
    setLoadingProgress(0);
    setError(null);

    try {
      // Create StreamingAvatar instance
      const streamingAvatar = new StreamingAvatar({ token: HEYGEN_TOKEN });
      streamingAvatarRef.current = streamingAvatar;

      // Set up event listeners
      streamingAvatar.on(StreamingEvents.STREAM_READY, (event) => {
        console.log('Stream ready:', event);
        setLoadingProgress(66.66);
      });

      streamingAvatar.on(StreamingEvents.AVATAR_START_TALKING, () => {
        console.log('Avatar started talking');
      });

      streamingAvatar.on(StreamingEvents.AVATAR_STOP_TALKING, (event) => {
        console.log('Avatar stopped talking:', event);
      });

      streamingAvatar.on(StreamingEvents.STREAM_DISCONNECTED, () => {
        console.log('Stream disconnected');
        setIsAvatarVisible(false);
        setIsLoading(false);
      });

      // Update progress
      setLoadingProgress(33.33);

      // Create and start avatar session
      const sessionInfo = await streamingAvatar.createStartAvatar({
        quality: AvatarQuality.High,
        avatarName: AVATAR_NAME,
        knowledgeId: KNOWLEDGE_BASE_ID,
        sttSettings: {
          provider: STTProvider.DEEPGRAM,
          confidence: 0.55,
        },
        language: 'en',
        // voiceChatTransport: VoiceChatTransport.LIVEKIT, // Use LIVEKIT for video support - COMMENTED OUT to stop /api/live/ws calls
        activityIdleTimeout: 300, // 5 minutes
      });

      console.log('Session info:', sessionInfo);
      setLoadingProgress(66.66);

      // Send an intrusion alert when an unexpected device/participant joins
      const sendDeviceJoinAlert = async (participantIdentity?: string) => {
        try {
          await api.post('/cctvalert/create', {
            alertType: 'Intrusion Detection',
            alertDesc: participantIdentity
              ? `New device joined the call: ${participantIdentity}. Please verify this participant.`
              : 'New device joined the call. Please verify the participant identity.',
            riskImpactScore: 8,
          });
          console.log('Intrusion alert sent for participant:', participantIdentity);
        } catch (error) {
          console.error('Error creating intrusion alert:', error);
        }
      };

      // Function to attach video and audio tracks
      const attachTracks = () => {
        if (!streamingAvatar.room || !videoContainerRef.current) {
          console.log('Room or container not available');
          return;
        }

        console.log('Attempting to attach tracks, room state:', streamingAvatar.room.state);
        console.log('Remote participants:', streamingAvatar.room.remoteParticipants.size);

        // Get video element or create one
        let videoElement = videoContainerRef.current.querySelector('video') as HTMLVideoElement;
        if (!videoElement) {
          videoElement = document.createElement('video');
          videoElement.autoplay = true;
          videoElement.playsInline = true;
          videoElement.muted = false; // Enable audio
          videoElement.style.width = '100%';
          videoElement.style.height = '100%';
          videoElement.style.objectFit = 'contain'; // Show full video without cropping
          videoElement.style.objectPosition = 'center';
          videoElement.className = 'w-full h-full';
          videoContainerRef.current.innerHTML = '';
          videoContainerRef.current.appendChild(videoElement);
          console.log('Created new video element');
        } else {
          // Update existing video element styling
          videoElement.style.objectFit = 'contain';
          videoElement.style.objectPosition = 'center';
        }

        // Get remote participants
        const remoteParticipants = Array.from(streamingAvatar.room.remoteParticipants.values());

        if (remoteParticipants.length === 0) {
          console.log('No remote participants yet');
          return;
        }

        let videoAttached = false;
        let audioAttached = false;

        for (const participant of remoteParticipants) {
          console.log('Processing participant:', participant.identity);
          console.log('Video publications:', participant.videoTrackPublications.size);
          console.log('Audio publications:', participant.audioTrackPublications.size);

          // Attach video tracks
          participant.videoTrackPublications.forEach((publication) => {
            console.log('Video publication:', {
              trackSid: publication.trackSid,
              isSubscribed: publication.isSubscribed,
              track: !!publication.track
            });

            if (publication.track && publication.isSubscribed) {
              const track = publication.track;
              if (track.kind === 'video') {
                track.attach(videoElement);
                videoAttached = true;
                console.log('✅ Video track attached:', track.sid);
              }
            } else if (publication.track) {
              // Track exists but not subscribed, try to subscribe
              console.log('Track exists but not subscribed, attempting to subscribe');
              publication.setSubscribed(true);
            }
          });

          // Attach audio tracks
          participant.audioTrackPublications.forEach((publication) => {
            console.log('Audio publication:', {
              trackSid: publication.trackSid,
              isSubscribed: publication.isSubscribed,
              track: !!publication.track
            });

            if (publication.track && publication.isSubscribed) {
              const track = publication.track;
              if (track.kind === 'audio') {
                track.attach(videoElement);
                audioAttached = true;
                console.log('✅ Audio track attached:', track.sid);
              }
            } else if (publication.track) {
              // Track exists but not subscribed, try to subscribe
              console.log('Audio track exists but not subscribed, attempting to subscribe');
              publication.setSubscribed(true);
            }
          });
        }

        if (videoAttached || audioAttached) {
          console.log('Tracks attached - Video:', videoAttached, 'Audio:', audioAttached);
          // Try to play the video
          videoElement.play().catch(err => {
            console.error('Error playing video:', err);
          });
        } else {
          console.log('No tracks attached yet');
        }
      };

      // Set up room event listeners for participants and tracks
      if (streamingAvatar.room) {
        console.log('Setting up room event listeners, room state:', streamingAvatar.room.state);

        // Wait for room to be connected
        if (streamingAvatar.room.state === 'connected') {
          console.log('Room already connected');
        } else {
          streamingAvatar.room.on('connected', () => {
            console.log('Room connected');
            attachTracks();
          });
        }

        // Listen for remote participants joining
        streamingAvatar.room.on('participantConnected', (participant) => {
          console.log('Participant connected:', participant.identity);
          // Trigger intrusion detection alert for any new device joining the call
          void sendDeviceJoinAlert(participant.identity);

          // Listen for track subscriptions
          participant.on('trackSubscribed', (track, publication) => {
            console.log('Participant track subscribed:', track.kind, publication.trackSid);
            attachTracks();
          });

          // Listen for track publications
          participant.on('trackPublished', (publication) => {
            console.log('Participant track published:', publication.kind, publication.trackSid);
            // Try to subscribe to the track
            if (!publication.isSubscribed) {
              publication.setSubscribed(true);
            }
            attachTracks();
          });

          // Check existing tracks
          attachTracks();
        });

        // Listen for existing participants
        streamingAvatar.room.remoteParticipants.forEach((participant) => {
          console.log('Setting up listener for existing participant:', participant.identity);

          participant.on('trackSubscribed', (track) => {
            console.log('Existing participant track subscribed:', track.kind);
            attachTracks();
          });

          participant.on('trackPublished', (publication) => {
            console.log('Existing participant track published:', publication.kind);
            if (!publication.isSubscribed) {
              publication.setSubscribed(true);
            }
            attachTracks();
          });

          attachTracks();
        });

        // Listen for track subscriptions on the room level
        streamingAvatar.room.on('trackSubscribed', (track, _publication, participant) => {
          console.log('Room-level track subscribed:', track.kind, 'from', participant.identity);
          attachTracks();
        });

        // Listen for track published on the room level
        streamingAvatar.room.on('trackPublished', (publication, participant) => {
          console.log('Room-level track published:', publication.kind, 'from', participant.identity);
          if (!publication.isSubscribed) {
            publication.setSubscribed(true);
          }
          attachTracks();
        });
      }

      // Set up video attachment when stream is ready
      streamingAvatar.on(StreamingEvents.STREAM_READY, () => {
        console.log('Stream ready event fired, attempting to attach tracks');
        setTimeout(attachTracks, 500);
        setTimeout(attachTracks, 1500);
        setTimeout(attachTracks, 3000);
      });

      // Start voice chat
      await streamingAvatar.startVoiceChat({
        isInputAudioMuted: !isMicEnabled,
      });

      console.log('Voice chat started, room state:', streamingAvatar.room?.state);

      // Try attaching tracks multiple times with delays
      setTimeout(attachTracks, 1000);
      setTimeout(attachTracks, 2500);
      setTimeout(attachTracks, 4000);

      setLoadingProgress(100);
      setIsLoading(false);
      setIsAvatarVisible(true);
    } catch (err) {
      console.error('Error starting consultation:', err);
      setError(err instanceof Error ? err.message : 'Failed to start consultation');
      setIsLoading(false);
      if (streamingAvatarRef.current) {
        try {
          streamingAvatarRef.current.stopAvatar();
        } catch (stopErr) {
          console.error('Error stopping avatar after error:', stopErr);
        }
        streamingAvatarRef.current = null;
      }
    }
  };

  const endConsultation = () => {
    if (streamingAvatarRef.current) {
      try {
        streamingAvatarRef.current.closeVoiceChat();
        streamingAvatarRef.current.stopAvatar();
      } catch (err) {
        console.error('Error ending consultation:', err);
      }
      streamingAvatarRef.current = null;
    }
    setIsAvatarVisible(false);
    if (videoContainerRef.current) {
      videoContainerRef.current.innerHTML = '';
    }
  };

  const toggleMic = () => {
    const newMicState = !isMicEnabled;
    setIsMicEnabled(newMicState);

    if (streamingAvatarRef.current) {
      try {
        if (newMicState) {
          streamingAvatarRef.current.unmuteInputAudio();
        } else {
          streamingAvatarRef.current.muteInputAudio();
        }
      } catch (err) {
        console.error('Error toggling mic:', err);
      }
    }
  };

  // Transform API chat message to UI format
  const transformChatMessage = (apiMessage: any, farmerId: string): { id: string; text: string; sender: 'user' | 'vet'; timestamp: Date } => {
    const isUser = apiMessage.senderId === farmerId;
    return {
      id: apiMessage._id || `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      text: apiMessage.messageContent || '',
      sender: isUser ? 'user' : 'vet',
      timestamp: apiMessage.sentTime ? new Date(apiMessage.sentTime) : new Date(),
    };
  };

  // Fetch chat messages from API
  const fetchChatMessages = async (farmerId: string, vetId: string) => {
    try {
      const response = await api.get(`/chat/get-my-chat/${farmerId}/${vetId}`);
      const apiMessages = response.data?.data || [];

      // Transform API messages to UI format
      const transformedMessages = apiMessages.map((msg: any) => transformChatMessage(msg, farmerId));

      // Sort by timestamp
      transformedMessages.sort((a: any, b: any) => a.timestamp.getTime() - b.timestamp.getTime());

      setChatMessages(transformedMessages);
    } catch (error) {
      console.error('Error fetching chat messages:', error);
    }
  };

  const openChat = async (vet: Vet) => {
    setSelectedVet(vet);
    setIsChatOpen(true);

    // Get farmer ID from localStorage
    const storedFarmer = localStorage.getItem('farmer');
    if (!storedFarmer) {
      console.error('Farmer not found in localStorage');
      return;
    }

    const farmerData = JSON.parse(storedFarmer);
    const farmerId = farmerData.id;

    if (!farmerId) {
      console.error('Farmer ID not found');
      return;
    }

    // Fetch initial messages
    await fetchChatMessages(farmerId, vet.id);
  };

  const closeChat = () => {
    // Clear polling interval
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }

    setIsChatOpen(false);
    setSelectedVet(null);
    setChatMessages([]);
    setChatInput('');
  };

  const sendMessage = async () => {
    if (!chatInput.trim() || !selectedVet || isSendingMessage) return;

    // Get farmer ID from localStorage
    const storedFarmer = localStorage.getItem('farmer');
    if (!storedFarmer) {
      console.error('Farmer not found in localStorage');
      return;
    }

    const farmerData = JSON.parse(storedFarmer);
    const farmerId = farmerData.id;
    const farmerName = farmerData.name || 'Farmer';

    if (!farmerId) {
      console.error('Farmer ID not found');
      return;
    }

    setIsSendingMessage(true);

    try {
      // Send message to API
      await api.post('/chat/send-chat', {
        senderName: farmerName,
        messageContent: chatInput.trim(),
        receiverId: selectedVet.id,
        senderId: farmerId,
      });

      // Clear input
      setChatInput('');

      // Fetch updated messages
      await fetchChatMessages(farmerId, selectedVet.id);
    } catch (error) {
      console.error('Error sending message:', error);
      // Optionally show error toast
    } finally {
      setIsSendingMessage(false);
    }
  };

  useEffect(() => {
    if (isChatOpen) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages, isChatOpen]);


  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="max-w-lg mx-auto text-center p-8">
          <div className="relative mb-8">
            <div className="w-32 h-32 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-3xl flex items-center justify-center mx-auto shadow-2xl shadow-emerald-500/30 animate-pulse">
              <Stethoscope className="w-16 h-16 text-white" />
            </div>
            <div className="absolute -top-2 -right-2 w-10 h-10 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-xl flex items-center justify-center animate-bounce shadow-lg">
              <Heart className="w-5 h-5 text-white" />
            </div>
          </div>

          <h2 className="text-3xl font-bold text-slate-800 mb-3">
            <GradientText>Initializing AI Veterinarian</GradientText>
          </h2>
          <p className="text-slate-600 mb-8">Connecting you to your personal livestock health expert...</p>

          <div className="w-full bg-slate-100 rounded-full h-3 mb-6 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all duration-1000 ease-out"
              style={{ width: `${loadingProgress}%` }}
            ></div>
          </div>

          <div className="flex justify-center gap-6 text-sm">
            {[
              { label: 'Loading Avatar', threshold: 33.33 },
              { label: 'Connecting AI', threshold: 66.66 },
              { label: 'Ready to Chat', threshold: 100 },
            ].map((step) => (
              <div
                key={step.label}
                className={cn(
                  'flex items-center gap-2 transition-colors',
                  loadingProgress >= step.threshold ? 'text-emerald-600' : 'text-slate-400'
                )}
              >
                <div className={cn(
                  'w-2.5 h-2.5 rounded-full transition-colors',
                  loadingProgress >= step.threshold ? 'bg-emerald-500' : 'bg-slate-300'
                )} />
                <span className="font-medium">{step.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {isAvatarVisible ? (
        <div className="fixed inset-0 z-[10000] bg-slate-900 flex flex-col">
          {/* Controls Bar - Fixed at top */}
          <div className="flex justify-between items-center px-6 py-4 bg-white/95 backdrop-blur-md border-b border-slate-200 z-10">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/30">
                <Stethoscope className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-800">AI Veterinarian Consultation</h3>
                <div className="flex items-center gap-2 mt-0.5">
                  <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                  <p className="text-sm text-slate-500">Session Active</p>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={toggleMic}
                className={cn(
                  'w-12 h-12 rounded-xl flex items-center justify-center transition-all shadow-lg',
                  isMicEnabled
                    ? 'bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-emerald-500/30 hover:shadow-emerald-500/50'
                    : 'bg-gradient-to-br from-red-500 to-rose-500 text-white shadow-red-500/30 hover:shadow-red-500/50'
                )}
              >
                {isMicEnabled ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
              </button>
              <button
                onClick={endConsultation}
                className="px-6 py-3 bg-gradient-to-r from-red-500 to-rose-500 text-white rounded-xl font-semibold hover:shadow-xl hover:shadow-red-500/30 transition-all flex items-center gap-2"
              >
                <X className="w-4 h-4" />
                End Consultation
              </button>
            </div>
          </div>

          {/* Video Container - Takes up remaining space */}
          <div className="flex-1 w-full bg-gradient-to-b from-slate-900 to-slate-800 relative overflow-hidden">
            <div
              ref={videoContainerRef}
              className="w-full h-full flex items-center justify-center relative"
            />
          </div>

          {error && (
            <div className="absolute top-24 left-6 right-6 bg-red-50 border border-red-200 rounded-2xl p-5 z-20 shadow-xl">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center flex-shrink-0">
                  <AlertTriangle className="w-5 h-5 text-red-600" />
                </div>
                <div>
                  <p className="font-semibold text-red-800">Connection Error</p>
                  <p className="text-sm text-red-700 mt-1">{error}</p>
                </div>
              </div>
            </div>
          )}

          {/* Info Overlay - Bottom right */}
          <div className="absolute bottom-6 right-6 bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200 p-5 max-w-sm shadow-2xl z-10">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="font-semibold text-slate-800">AI Veterinarian Ready</p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                  <span className="text-xs text-emerald-600">Listening</span>
                </div>
              </div>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              Speak naturally to describe your livestock's symptoms or health concerns. I'm here to help!
            </p>
          </div>
        </div>
      ) : (
        <div className="min-h-screen pt-5">
          <div className="space-y-8 pb-8">
            {/* Header */}
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/30">
                    <Stethoscope className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h1 className="text-3xl font-bold text-slate-800 tracking-tight">
                      <GradientText>Veterinary Consultation</GradientText>
                    </h1>
                    <p className="text-slate-500 mt-1">
                      Connect with experienced veterinarians for expert advice
                    </p>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 shadow-sm">
                  <MapPin className="w-4 h-4 text-emerald-500" />
                  <span className="text-sm font-medium text-slate-600">{pincode}</span>
                </div>
              </div>
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <StatCard
                title="Available Vets"
                value={2}
                icon={Users}
                color="green"
                trend={{ value: nearbyVets.length, label: 'total registered', positive: true }}
              />
              <StatCard
                title="AI Consultations"
                value={24}
                suffix="/7"
                icon={Sparkles}
                color="green"
                trend={{ value: 2, label: 'Always available', positive: true }}
              />
              <StatCard
                title="Avg Response Time"
                value={5}
                suffix=" min"
                icon={Clock}
                color="purple"
              />
            </div>

            {/* Next Appointment Card */}
            <GlowCard glowColor="green">
              <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                <div className="flex items-start gap-5">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/20 flex-shrink-0">
                    <Calendar className="w-7 h-7 text-white" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-emerald-600 mb-1">Next Appointment</p>
                    <h3 className="text-xl font-bold text-slate-800 mb-3">{nextAppointment.vet}</h3>
                    <div className="flex flex-wrap gap-3">
                      <div className="flex items-center gap-2 bg-slate-100 px-3 py-1.5 rounded-lg">
                        <Calendar className="w-4 h-4 text-slate-500" />
                        <span className="text-sm text-slate-700">{nextAppointment.date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</span>
                      </div>
                      <div className="flex items-center gap-2 bg-slate-100 px-3 py-1.5 rounded-lg">
                        <Clock className="w-4 h-4 text-slate-500" />
                        <span className="text-sm text-slate-700">{nextAppointment.time}</span>
                      </div>
                      <span className="px-3 py-1.5 bg-emerald-100 text-emerald-700 rounded-lg text-sm font-medium">{nextAppointment.specialty}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 px-4 py-2 rounded-xl">
                    <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse" />
                    <span className="font-semibold text-emerald-700 text-sm">Confirmed</span>
                  </div>
                  <button className="px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl text-sm font-semibold hover:shadow-lg hover:shadow-emerald-500/25 transition-all">
                    View Details →
                  </button>
                </div>
              </div>
            </GlowCard>

            {/* Main Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
              {/* Map Section */}
              <div className="lg:col-span-3">
                <GlowCard glowColor="green">
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                        <MapPin className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <h2 className="text-lg font-semibold text-slate-800">Find Nearby Veterinarians</h2>
                        <p className="text-sm text-slate-500">Click on map markers or contact directly</p>
                      </div>
                    </div>
                  </div>
                  <div className="rounded-2xl overflow-hidden border border-slate-200" style={{ height: '500px' }}>
                    <iframe
                      key={pincode}
                      src={googleMapsUrl}
                      width="100%"
                      height="100%"
                      style={{ border: 0 }}
                      allowFullScreen
                      referrerPolicy="no-referrer-when-downgrade"
                      title="Veterinarians Near Me"
                      sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms"
                    />
                  </div>
                </GlowCard>
              </div>

              {/* Right Sidebar */}
              <div className="space-y-6">
                {/* AI Veterinarian Card */}
                <div className="rounded-2xl p-6 bg-gradient-to-br from-emerald-50 to-teal-50 border-2 border-emerald-200 hover:border-emerald-300 hover:shadow-lg hover:shadow-emerald-500/10 transition-all">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/25">
                      <Sparkles className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg text-slate-800">AI Veterinarian</h3>
                      <p className="text-sm text-emerald-600">24/7 Instant consultation</p>
                    </div>
                  </div>
                  <p className="text-sm text-slate-600 mb-5 leading-relaxed">
                    Get instant AI-powered veterinary advice anytime, anywhere. Our AI is trained on extensive livestock health data.
                  </p>
                  <button
                    onClick={startConsultation}
                    className="w-full px-4 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl font-semibold transition-all flex items-center justify-center gap-2 hover:shadow-lg hover:shadow-emerald-500/30 hover:-translate-y-0.5"
                  >
                    <MessageCircle className="w-5 h-5" />
                    <span>Start Consultation</span>
                  </button>
                </div>

                {/* Veterinarians List */}
                <GlowCard glowColor="green">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                      <Users className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-800">Nearby Veterinarians</h3>
                      <p className="text-xs text-slate-500">{nearbyVets.length} registered in your area</p>
                    </div>
                  </div>

                  <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
                    {isLoadingVets ? (
                      <div className="flex flex-col items-center justify-center py-8">
                        <Loader2 className="w-8 h-8 text-emerald-500 animate-spin mb-3" />
                        <p className="text-sm text-slate-500">Loading veterinarians...</p>
                      </div>
                    ) : nearbyVets.length === 0 ? (
                      <div className="text-center py-8">
                        <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                        <p className="text-sm text-slate-500">No veterinarians found</p>
                      </div>
                    ) : (
                      nearbyVets.map((vet) => (
                        <div
                          key={vet.id}
                          className="p-4 rounded-xl bg-gradient-to-br from-slate-50 to-slate-100/50 border border-slate-200 hover:border-emerald-300 hover:shadow-md transition-all"
                        >
                          <div className="flex items-start gap-3">
                            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white font-bold flex items-center justify-center text-sm shadow-lg shadow-emerald-500/20 flex-shrink-0">
                              {vet.name.split(' ').slice(1).map(n => n[0]).join('')}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <h4 className="font-semibold text-slate-800 text-sm truncate">{vet.name}</h4>
                                {vet.available && (
                                  <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-[10px] font-medium rounded-full flex-shrink-0">
                                    Available
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-500 mt-0.5">{vet.specialty}</p>
                              <div className="flex items-center justify-between mt-2">
                                <span className="text-xs text-slate-400 flex items-center">
                                  <MapPin className="w-3 h-3 mr-1" /> {vet.distance}
                                </span>
                                <span className="text-xs text-amber-500 flex items-center font-medium">
                                  <Star className="w-3 h-3 mr-1 fill-amber-400" /> {vet.rating}
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="mt-3 grid grid-cols-3 gap-2">
                            <button className="p-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl hover:shadow-lg hover:shadow-emerald-500/20 flex items-center justify-center transition-all">
                              <Phone className="w-4 h-4" />
                            </button>
                            <a
                              href="/video-conference?code=mmw-qwdc-mex"
                              target="_blank"
                              className="p-2.5 bg-gradient-to-r from-teal-500 to-cyan-500 text-white rounded-xl hover:shadow-lg hover:shadow-teal-500/20 flex items-center justify-center transition-all"
                            >
                              <Video className="w-4 h-4" />
                            </a>
                            <button
                              onClick={() => openChat(vet)}
                              className="p-2.5 bg-gradient-to-r from-slate-600 to-slate-700 text-white rounded-xl hover:shadow-lg hover:shadow-slate-500/20 flex items-center justify-center transition-all"
                            >
                              <MessageSquare className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </GlowCard>
              </div>
            </div>

            {/* Emergency Services */}
            <GlowCard glowColor="orange">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center shadow-lg shadow-amber-500/20">
                  <AlertTriangle className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-800">Emergency Veterinary Services</h3>
                  <p className="text-sm text-slate-500">24/7 support for urgent situations</p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-5 rounded-xl bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200">
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center flex-shrink-0">
                      <Phone className="w-5 h-5 text-amber-600" />
                    </div>
                    <div>
                      <p className="font-semibold text-amber-900">24/7 Emergency Hotline</p>
                      <p className="text-lg font-bold text-amber-700 mt-1">1800-XXX-XXXX</p>
                      <p className="text-xs text-amber-600 mt-1">Toll Free</p>
                    </div>
                  </div>
                </div>
                <div className="p-5 rounded-xl bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200">
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center flex-shrink-0">
                      <MessageSquare className="w-5 h-5 text-amber-600" />
                    </div>
                    <div>
                      <p className="font-semibold text-amber-900">Disease Outbreak Reporting</p>
                      <p className="text-lg font-bold text-amber-700 mt-1">+91-9876543210</p>
                      <p className="text-xs text-amber-600 mt-1">WhatsApp Available</p>
                    </div>
                  </div>
                </div>
              </div>
            </GlowCard>
          </div>
        </div>
      )}

      {/* Chat Interface */}
      {isChatOpen && selectedVet && (
        <div className="fixed bottom-4 right-4 w-[400px] h-[650px] bg-white rounded-2xl shadow-2xl shadow-emerald-500/10 border border-slate-200 flex flex-col z-50 overflow-hidden">
          {/* Chat Header */}
          <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 text-white p-5 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center font-bold text-lg shadow-lg">
                {selectedVet.name.split(' ').slice(1).map(n => n[0]).join('')}
              </div>
              <div>
                <h3 className="font-bold">{selectedVet.name}</h3>
                <div className="flex items-center gap-2 mt-0.5">
                  <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
                  <p className="text-sm text-emerald-100">{selectedVet.specialty}</p>
                </div>
              </div>
            </div>
            <button
              onClick={closeChat}
              className="w-8 h-8 flex items-center justify-center hover:bg-white/20 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Chat Messages */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-gradient-to-b from-slate-50 to-white">
            {chatMessages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center">
                <div className="w-16 h-16 rounded-2xl bg-emerald-100 flex items-center justify-center mb-4">
                  <MessageSquare className="w-8 h-8 text-emerald-500" />
                </div>
                <p className="text-slate-600 font-medium">Start a conversation</p>
                <p className="text-sm text-slate-400 mt-1">Send a message to {selectedVet.name}</p>
              </div>
            ) : (
              chatMessages.map((message) => (
                <div
                  key={message.id}
                  className={cn('flex', message.sender === 'user' ? 'justify-end' : 'justify-start')}
                >
                  <div
                    className={cn(
                      'max-w-[80%] rounded-2xl p-4 shadow-sm',
                      message.sender === 'user'
                        ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-br-md'
                        : 'bg-white text-slate-800 border border-slate-200 rounded-bl-md'
                    )}
                  >
                    <p className="text-sm leading-relaxed">{message.text}</p>
                    <p className={cn(
                      'text-xs mt-2',
                      message.sender === 'user' ? 'text-emerald-200' : 'text-slate-400'
                    )}>
                      {message.timestamp.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              ))
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Chat Input */}
          <div className="border-t border-slate-100 p-4 bg-white">
            <div className="flex items-center gap-3">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    sendMessage();
                  }
                }}
                placeholder="Type your message..."
                className="flex-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400 transition-all"
              />
              <button
                onClick={sendMessage}
                disabled={!chatInput.trim() || isSendingMessage}
                className={cn(
                  'w-12 h-12 rounded-xl flex items-center justify-center transition-all',
                  chatInput.trim() && !isSendingMessage
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg shadow-emerald-500/30 hover:shadow-xl hover:shadow-emerald-500/40'
                    : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                )}
              >
                {isSendingMessage ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Send className="w-5 h-5" />
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default AIVet;