import { useEffect, useState, useRef } from 'react';
import { Stethoscope, Mic, MicOff, Heart, Shield, Clock, MessageCircle, Star, Sparkles } from 'lucide-react';
import StreamingAvatar, {
  AvatarQuality,
  StreamingEvents,
  STTProvider,
  VoiceChatTransport
} from '@heygen/streaming-avatar';

const AIVet = () => {
  const [isAvatarVisible, setIsAvatarVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isMicEnabled, setIsMicEnabled] = useState(true);
  // Video is always enabled
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const streamingAvatarRef = useRef<StreamingAvatar | null>(null);
  const videoContainerRef = useRef<HTMLDivElement>(null);

  // HeyGen Configuration
  // TODO: Set your HeyGen access token here or via environment variable
  // You can get a token by calling: curl -X POST https://api.heygen.com/v1/streaming.create_token -H "x-api-key: <api-key>"
  const HEYGEN_TOKEN = "sk_V2_hgu_kqDHWHu8BAL_5E6SmQ09MJWOKiiwwyEaxDvuZhqp2akv";
  const AVATAR_NAME = 'Thaddeus_ProfessionalLook_public'; // From the original embed URL
  const KNOWLEDGE_BASE_ID = '342288c56d7d491495fa9936abcefac6'; // From the original embed URL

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
    <div className={`${isAvatarVisible ? 'h-screen overflow-hidden' : 'min-h-screen'} bg-gradient-to-br from-blue-50 via-white to-cyan-50`}>
      <div className={`${isAvatarVisible ? 'h-full' : 'container mx-auto px-4 py-8'}`}>
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent mb-4">
            AI Veterinarian
          </h1>
          <p className="text-xl text-slate-600 max-w-2xl mx-auto">
            Experience the future of livestock healthcare with our advanced 3D AI veterinarian
          </p>
        </div>

        {!isAvatarVisible ? (
          <div className="max-w-6xl mx-auto">
            {/* Hero Section */}
            <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 p-12 mb-12 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-blue-100 to-cyan-100 rounded-full -translate-y-32 translate-x-32 opacity-50"></div>
              <div className="absolute bottom-0 left-0 w-48 h-48 bg-gradient-to-tr from-purple-100 to-pink-100 rounded-full translate-y-24 -translate-x-24 opacity-50"></div>

              <div className="relative text-center">
                <div className="relative inline-block mb-8">
                  <div className="w-40 h-40 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-3xl flex items-center justify-center mx-auto transform rotate-3 shadow-2xl">
                    <Stethoscope className="w-20 h-20 text-white" />
                  </div>
                  <div className="absolute -top-3 -right-3 w-12 h-12 bg-green-400 rounded-full flex items-center justify-center animate-bounce shadow-lg">
                    <Star className="w-6 h-6 text-white" />
                  </div>
                </div>

                <h2 className="text-4xl font-bold text-slate-800 mb-6">
                  Meet Your AI Veterinarian
                </h2>
                <p className="text-xl text-slate-600 mb-10 max-w-3xl mx-auto leading-relaxed">
                  Revolutionary 3D AI technology brings expert veterinary care directly to your farm.
                  Get instant diagnoses, treatment plans, and health guidance for your livestock.
                </p>

                <button
                  onClick={startConsultation}
                  className="group bg-gradient-to-r from-blue-600 to-cyan-600 text-white px-12 py-5 rounded-2xl font-bold text-lg hover:from-blue-700 hover:to-cyan-700 transition-all duration-300 transform hover:scale-105 shadow-2xl hover:shadow-3xl relative overflow-hidden"
                >
                  <span className="relative z-10 flex items-center space-x-3">
                    <MessageCircle className="w-6 h-6" />
                    <span>Start Consultation</span>
                    <Sparkles className="w-5 h-5 group-hover:rotate-12 transition-transform" />
                  </span>
                  <div className="absolute inset-0 bg-white opacity-0 group-hover:opacity-20 transition-opacity"></div>
                </button>
              </div>
            </div>

            {/* Features Grid */}
            <div className="grid md:grid-cols-3 gap-8 mb-12">
              <div className="group bg-white rounded-2xl shadow-xl border border-slate-200 p-8 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2">
                <div className="w-16 h-16 bg-gradient-to-br from-green-400 to-emerald-500 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Heart className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-xl font-bold text-slate-800 mb-4">Instant Diagnosis</h3>
                <p className="text-slate-600 leading-relaxed">
                  Advanced AI analyzes symptoms and provides immediate, accurate diagnoses with personalized treatment recommendations for your livestock.
                </p>
              </div>

              <div className="group bg-white rounded-2xl shadow-xl border border-slate-200 p-8 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2">
                <div className="w-16 h-16 bg-gradient-to-br from-blue-400 to-cyan-500 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <MessageCircle className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-xl font-bold text-slate-800 mb-4">Natural Conversation</h3>
                <p className="text-slate-600 leading-relaxed">
                  Speak naturally with our AI veterinarian in multiple languages. No complex interfaces - just natural, human-like conversation.
                </p>
              </div>

              <div className="group bg-white rounded-2xl shadow-xl border border-slate-200 p-8 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2">
                <div className="w-16 h-16 bg-gradient-to-br from-purple-400 to-pink-500 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Clock className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-xl font-bold text-slate-800 mb-4">24/7 Availability</h3>
                <p className="text-slate-600 leading-relaxed">
                  Emergency veterinary support whenever you need it. Day or night, our AI veterinarian is always ready to help your animals.
                </p>
              </div>
            </div>

            {/* Additional Benefits */}
            <div className="bg-gradient-to-r from-slate-50 to-blue-50 rounded-2xl border border-slate-200 p-8">
              <div className="text-center mb-8">
                <h3 className="text-2xl font-bold text-slate-800 mb-4">Why Choose AI Veterinarian?</h3>
                <p className="text-slate-600">Experience the most advanced livestock healthcare technology available today</p>
              </div>

              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="text-center">
                  <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <Shield className="w-6 h-6 text-green-600" />
                  </div>
                  <h4 className="font-semibold text-slate-800 mb-2">Expert Knowledge</h4>
                  <p className="text-sm text-slate-600">Trained on vast veterinary databases</p>
                </div>
                <div className="text-center">
                  <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <Sparkles className="w-6 h-6 text-blue-600" />
                  </div>
                  <h4 className="font-semibold text-slate-800 mb-2">AI-Powered</h4>
                  <p className="text-sm text-slate-600">Latest machine learning technology</p>
                </div>
                <div className="text-center">
                  <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <Heart className="w-6 h-6 text-purple-600" />
                  </div>
                  <h4 className="font-semibold text-slate-800 mb-2">Compassionate Care</h4>
                  <p className="text-sm text-slate-600">Designed with animal welfare in mind</p>
                </div>
                <div className="text-center">
                  <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <Clock className="w-6 h-6 text-orange-600" />
                  </div>
                  <h4 className="font-semibold text-slate-800 mb-2">Instant Results</h4>
                  <p className="text-sm text-slate-600">No waiting for appointments</p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="w-full h-full flex flex-col">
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
            <div className="flex-1 w-full bg-black relative" style={{ height: 'calc(100vh - 100px)' }}>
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
        )}
      </div>
    </div>
  );
};

export default AIVet;
