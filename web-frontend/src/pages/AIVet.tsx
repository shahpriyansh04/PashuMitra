import { useEffect, useState, useRef } from 'react';
import { Mic, MicOff, MessageCircle, Star, Sparkles, MapPin, Phone, Video, Send, Heart, MessageSquare, X, Calendar, Clock } from 'lucide-react';
import StreamingAvatar, {
  AvatarQuality,
  StreamingEvents,
  STTProvider,
} from '@heygen/streaming-avatar';

type Vet = {
  id: string;
  name: string;
  specialty: string;
  location: string;
  distance: string;
  available: boolean;
  rating: number;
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

  // HeyGen Configuration
  // TODO: Set your HeyGen access token here or via environment variable
  // You can get a token by calling: curl -X POST https://api.heygen.com/v1/streaming.create_token -H "x-api-key: <api-key>"
  const HEYGEN_TOKEN = "sk_V2_hgu_kqDHWHu8BAL_5E6SmQ09MJWOKiiwwyEaxDvuZhqp2akv";
  const AVATAR_NAME = 'Thaddeus_ProfessionalLook_public'; // From the original embed URL
  const KNOWLEDGE_BASE_ID = '342288c56d7d491495fa9936abcefac6'; // From the original embed URL

  // TODO: Get pincode from database
  const pincode = '682001'; // Random pincode for now, will come from database

  const nearbyVets: Vet[] = [
    { id: '1', name: 'Dr. Rajesh Kumar', specialty: 'Poultry Specialist', location: 'Wayanad', distance: '5 km', available: true, rating: 4.8 },
    { id: '2', name: 'Dr. Lakshmi Menon', specialty: 'Livestock Veterinarian', location: 'Kalpetta', distance: '12 km', available: true, rating: 4.9 },
    { id: '3', name: 'Dr. Suresh Babu', specialty: 'Farm Animal Health', location: 'Mananthavady', distance: '18 km', available: false, rating: 4.7 },
  ];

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

  const openChat = (vet: Vet) => {
    setSelectedVet(vet);
    setIsChatOpen(true);
    // Initialize with a welcome message
    setChatMessages([
      {
        id: '1',
        text: `Hello! I'm ${vet.name}. How can I help you today?`,
        sender: 'vet',
        timestamp: new Date(),
      },
    ]);
  };

  const closeChat = () => {
    setIsChatOpen(false);
    setSelectedVet(null);
    setChatMessages([]);
    setChatInput('');
  };

  const sendMessage = () => {
    if (!chatInput.trim() || !selectedVet) return;

    const newMessage = {
      id: Date.now().toString(),
      text: chatInput,
      sender: 'user' as const,
      timestamp: new Date(),
    };

    setChatMessages([...chatMessages, newMessage]);
    setChatInput('');

    // Simulate vet response after a delay
    setTimeout(() => {
      const vetResponse = {
        id: (Date.now() + 1).toString(),
        text: 'Thank you for your message. I will get back to you shortly.',
        sender: 'vet' as const,
        timestamp: new Date(),
      };
      setChatMessages((prev) => [...prev, vetResponse]);
    }, 1000);
  };

  useEffect(() => {
    if (isChatOpen) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages, isChatOpen]);


  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-cyan-50 flex items-center justify-center">
        <div className="max-w-md mx-auto text-center p-8">
          <div className="relative mb-8">
            <div className="w-32 h-32 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
              <Sparkles className="w-16 h-16 text-white" />
            </div>
            <div className="absolute -top-2 -right-2 w-8 h-8 bg-green-400 rounded-full flex items-center justify-center animate-bounce">
              <Heart className="w-4 h-4 text-white" />
            </div>
          </div>

          <h2 className="text-2xl font-bold text-slate-800 mb-4">Initializing AI Veterinarian</h2>
          <p className="text-slate-600 mb-6">Connecting you to your personal livestock health expert...</p>

          <div className="w-full bg-gray-200 rounded-full h-3 mb-4 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full transition-all duration-1000 ease-out"
              style={{ width: `${loadingProgress}%` }}
            ></div>
          </div>

          <div className="flex justify-center space-x-4 text-sm text-slate-500">
            <div className={`flex items-center space-x-2 ${loadingProgress >= 33.33 ? 'text-green-600' : ''}`}>
              <div className={`w-2 h-2 rounded-full ${loadingProgress >= 33.33 ? 'bg-green-500' : 'bg-gray-300'}`}></div>
              <span>Loading Avatar</span>
            </div>
            <div className={`flex items-center space-x-2 ${loadingProgress >= 66.66 ? 'text-green-600' : ''}`}>
              <div className={`w-2 h-2 rounded-full ${loadingProgress >= 66.66 ? 'bg-green-500' : 'bg-gray-300'}`}></div>
              <span>Connecting AI</span>
            </div>
            <div className={`flex items-center space-x-2 ${loadingProgress >= 100 ? 'text-green-600' : ''}`}>
              <div className={`w-2 h-2 rounded-full ${loadingProgress >= 100 ? 'bg-green-500' : 'bg-gray-300'}`}></div>
              <span>Ready to Chat</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {isAvatarVisible ? (
        <div className="fixed inset-0 z-[10000] bg-black flex flex-col">
          {/* Controls Bar - Fixed at top */}
          <div className="flex justify-between items-center p-4 bg-white/90 backdrop-blur-sm border-b border-slate-200 z-10">
            <div>
              <h3 className="text-xl font-bold text-slate-800">AI Veterinarian Consultation Active</h3>
              <p className="text-sm text-slate-600">Your AI veterinarian is ready to help</p>
            </div>
            <div className="flex space-x-4">
              <button
                onClick={toggleMic}
                className={`p-3 rounded-full transition-all transform hover:scale-105 ${isMicEnabled
                  ? 'bg-green-100 text-green-600 hover:bg-green-200 shadow-lg'
                  : 'bg-red-100 text-red-600 hover:bg-red-200 shadow-lg'
                  }`}
              >
                {isMicEnabled ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
              </button>
              <button
                onClick={endConsultation}
                className="bg-red-600 text-white px-6 py-3 rounded-xl font-semibold hover:bg-red-700 transition-all transform hover:scale-105 shadow-lg"
              >
                End Consultation
              </button>
            </div>
          </div>

          {/* Video Container - Takes up remaining space */}
          <div className="flex-1 w-full bg-black relative overflow-hidden">
            <div
              ref={videoContainerRef}
              className="w-full h-full flex items-center justify-center relative"
            >
            </div>
          </div>

          {error && (
            <div className="absolute top-20 left-4 right-4 bg-red-50 border border-red-200 rounded-xl p-4 z-20">
              <p className="text-red-800 font-semibold">Error: {error}</p>
            </div>
          )}

          {/* Info Overlay - Bottom right */}
          <div className="absolute bottom-4 right-4 bg-white/90 backdrop-blur-sm rounded-xl border border-blue-200 p-4 max-w-sm shadow-lg z-10">
            <div className="flex items-center space-x-2 mb-2">
              <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse"></div>
              <p className="text-blue-800 font-semibold text-sm">AI Veterinarian is ready</p>
              <Sparkles className="w-4 h-4 text-blue-600 animate-spin" />
            </div>
            <p className="text-blue-700 text-xs">
              Speak naturally to describe your livestock's symptoms or health concerns.
            </p>
          </div>
        </div>
      ) : (
        <div className="min-h-screen bg-slate-50">
          <div className="container mx-auto px-4 py-8">
            <div className="space-y-6">
              {/* Main Header */}
              <div>
                <h1 className="text-3xl font-bold text-slate-800">Veterinary Consultation</h1>
                <p className="text-slate-600 mt-1">Connect with experienced veterinarians near you for expert advice</p>
              </div>

              {/* Next Appointment Section */}
              <div className="bg-gradient-to-r from-blue-600 to-cyan-600 rounded-xl shadow-lg p-6 text-white">
                <div className="flex items-center justify-between">
                  <div className="flex items-start space-x-4">
                    <div className="bg-white/20 rounded-lg p-3">
                      <Calendar className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold mb-1">Next Appointment</h3>
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <Calendar className="w-4 h-4" />
                          <span className="text-sm">{nextAppointment.date.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Clock className="w-4 h-4" />
                          <span className="text-sm">{nextAppointment.time}</span>
                        </div>
                        <div className="flex items-center space-x-2 mt-2">
                          <span className="font-medium">{nextAppointment.vet}</span>
                          <span className="text-xs bg-white/20 px-2 py-1 rounded">{nextAppointment.specialty}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-blue-100 mb-1">Upcoming</p>
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 bg-green-300 rounded-full animate-pulse"></div>
                      <span className="text-sm font-medium">Confirmed</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Veterinary Consultation Section - Main Content */}
              <div className="space-y-6">
                <div className="bg-gradient-to-r from-blue-50 to-cyan-50 border border-blue-200 rounded-lg p-4">
                  <h3 className="font-semibold text-blue-800 mb-2">Find Nearby Veterinarians</h3>
                  <p className="text-sm text-blue-700">Click on map markers or contact directly</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
                  <div className="lg:col-span-3 bg-white rounded-lg border border-slate-200 overflow-hidden" style={{ minHeight: '600px', height: '100%' }}>
                    <div style={{ height: '100%', width: '100%' }}>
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
                      ></iframe>
                    </div>
                  </div>
                  <div className="space-y-3">
                    {/* AI Veterinarian Card - Positioned at top of right column */}
                    <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl shadow-md border-2 border-blue-200 p-4 hover:shadow-lg transition-shadow">
                      <div className="flex items-center mb-3">
                        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center mr-3">
                          <Sparkles className="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <h3 className="font-bold text-slate-800 text-sm">AI Veterinarian</h3>
                          <p className="text-xs text-slate-600">Instant consultation</p>
                        </div>
                      </div>
                      <p className="text-xs text-blue-700 mb-3">
                        Get instant AI-powered veterinary advice anytime
                      </p>
                      <button
                        onClick={startConsultation}
                        className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 text-white px-4 py-2 rounded-lg font-semibold hover:from-blue-700 hover:to-cyan-700 transition-all duration-300 transform hover:scale-[1.02] shadow-md flex items-center justify-center space-x-2 text-xs"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>Start AI Consultation</span>
                      </button>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-lg p-3">
                      <h4 className="font-semibold text-slate-800 mb-3 text-sm flex items-center">
                        <MapPin className="w-4 h-4 mr-2 text-blue-600" />
                        Nearby Veterinarians
                      </h4>
                      <p className="text-xs text-slate-600 mb-3">Click on map markers or contact directly</p>
                    </div>
                    {nearbyVets.map((vet) => (
                      <div key={vet.id} className="bg-white border border-slate-200 rounded-xl p-4 hover:shadow-md transition-shadow">
                        <div className="flex items-start space-x-3">
                          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-400 to-cyan-500 text-white font-bold flex items-center justify-center">
                            {vet.name.charAt(0)}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center justify-between">
                              <h4 className="font-semibold text-slate-800 text-sm">{vet.name}</h4>
                              {vet.available && (
                                <span className="px-2 py-0.5 bg-green-100 text-green-700 text-[10px] rounded">Available</span>
                              )}
                            </div>
                            <p className="text-xs text-slate-600">{vet.specialty}</p>
                            <div className="flex items-center justify-between mt-2">
                              <span className="text-xs text-slate-500 flex items-center">
                                <MapPin className="w-3 h-3 mr-1" /> {vet.location} • {vet.distance}
                              </span>
                              <span className="text-xs text-amber-500 flex items-center"><Star className="w-3 h-3 mr-1" /> {vet.rating}</span>
                            </div>
                          </div>
                        </div>
                        <div className="mt-3 grid grid-cols-3 gap-2">
                          <button className="px-2 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center justify-center text-xs transition-colors">
                            <Phone className="w-4 h-4" />
                          </button>
                          <a
                            href={`/video-conference?code=mmw-qwdc-mex`}
                            target='_blank'
                            className="px-2 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center justify-center text-xs transition-colors"
                          >
                            <Video className="w-4 h-4" />
                          </a>
                          <button
                            onClick={() => openChat(vet)}
                            className="px-2 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center justify-center text-xs transition-colors"
                          >
                            <MessageSquare className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                  <h4 className="font-semibold text-amber-800 mb-2 text-sm">Emergency Veterinary Services</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-amber-700 font-medium">24/7 Emergency Hotline</p>
                      <p className="text-amber-600">📞 1800-XXX-XXXX (Toll Free)</p>
                    </div>
                    <div>
                      <p className="text-amber-700 font-medium">Disease Outbreak Reporting</p>
                      <p className="text-amber-600">📱 +91-9876543210 (WhatsApp)</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Chat Interface */}
      {isChatOpen && selectedVet && (
        <div className="fixed bottom-4 right-4 w-96 h-[600px] bg-white rounded-xl shadow-2xl border border-slate-200 flex flex-col z-50">
          {/* Chat Header */}
          <div className="bg-gradient-to-r from-purple-600 to-purple-700 text-white p-4 rounded-t-xl flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center font-bold">
                {selectedVet.name.charAt(0)}
              </div>
              <div>
                <h3 className="font-semibold text-sm">{selectedVet.name}</h3>
                <p className="text-xs text-purple-100">{selectedVet.specialty}</p>
              </div>
            </div>
            <button
              onClick={closeChat}
              className="text-white hover:bg-white/20 rounded-lg p-1 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Chat Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
            {chatMessages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] rounded-lg p-3 ${message.sender === 'user'
                      ? 'bg-purple-600 text-white'
                      : 'bg-white text-slate-800 border border-slate-200'
                    }`}
                >
                  <p className="text-sm">{message.text}</p>
                  <p className={`text-xs mt-1 ${message.sender === 'user' ? 'text-purple-100' : 'text-slate-500'
                    }`}>
                    {message.timestamp.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          {/* Chat Input */}
          <div className="border-t border-slate-200 p-4 bg-white rounded-b-xl">
            <div className="flex items-center space-x-2">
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
                className="flex-1 px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
              <button
                onClick={sendMessage}
                disabled={!chatInput.trim()}
                className="bg-purple-600 text-white p-2 rounded-lg hover:bg-purple-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors"
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default AIVet;
