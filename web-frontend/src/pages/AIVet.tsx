import { useEffect, useState, useRef } from 'react';
import { Loader2, MapPin, MessageSquare, Mic, MicOff, Phone, Send, Star, Video, X } from 'lucide-react';
import StreamingAvatar, {
  AvatarQuality,
  StreamingEvents,
  STTProvider,
} from '@heygen/streaming-avatar';
import api, { errorMessage } from '../services/api';
import { getPlace, Place } from '../services/pincodeApi';
import { distanceKm } from '../lib/geo';
import { HMS_ROOM_CODE } from '../lib/config';
import { useAuth } from '../context/AuthContext';
import { DemoConsultation } from '../components/shared/DemoConsultation';
import { Figures } from '../components/shared/Figures';
import { Loading } from '../components/shared/Loading';
import { PageHead } from '../components/shared/PageHead';
import { Notice } from '../components/shared/Notice';
import { cn } from '../lib/utils';

type Vet = {
  id: string;
  name: string;
  specialty: string;
  location: string;
  distance: string;
  phone: string;
  available: boolean;
  rating: number | null;
};

type ApiVet = {
  _id: string;
  name: string;
  lName?: string;
  email: string;
  contactNumber: string;
  address?: string | null;
  city?: string;
  pincode?: string;
  specialty?: string;
  available?: boolean;
  rating?: number;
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

  const { farmer } = useAuth();
  const [isDemoConsultation, setIsDemoConsultation] = useState(false);

  const AVATAR_NAME = 'Thaddeus_ProfessionalLook_public'; // From the original embed URL
  const KNOWLEDGE_BASE_ID = '342288c56d7d491495fa9936abcefac6'; // From the original embed URL

  const pincode = farmer?.pincode || '';

  const toVet = async (apiVet: ApiVet, farm: Place | null): Promise<Vet> => {
    const place = apiVet.pincode ? await getPlace(apiVet.pincode).catch(() => null) : null;
    return {
      id: apiVet._id,
      name: `Dr. ${[apiVet.name, apiVet.lName].filter(Boolean).join(' ')}`,
      specialty: apiVet.specialty || 'Veterinarian',
      location: apiVet.city || apiVet.address || 'Location not specified',
      distance: farm && place ? `${distanceKm([farm.lat, farm.lng], [place.lat, place.lng]).toFixed(1)} km` : '',
      phone: apiVet.contactNumber || '',
      available: Boolean(apiVet.available),
      rating: apiVet.rating ?? null,
    };
  };

  // Fetch vets from API, nearest first
  const fetchVets = async () => {
    try {
      setIsLoadingVets(true);
      const farm = pincode ? await getPlace(pincode).catch(() => null) : null;
      const response = await api.get('/vet/get-all');
      const apiVets: ApiVet[] = response.data?.data || [];
      const vets = await Promise.all(apiVets.map((vet) => toVet(vet, farm)));
      setNearbyVets(vets.sort((a, b) => (parseFloat(a.distance) || Infinity) - (parseFloat(b.distance) || Infinity)));
    } catch (reason) {
      setError(errorMessage(reason, 'Vets could not be loaded.'));
      setNearbyVets([]);
    } finally {
      setIsLoadingVets(false);
    }
  };

  // Mock next appointment data
  const nextAppointment = {
    date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
    vet: 'Dr. Rajesh Kumar',
    time: '10:30 AM',
    specialty: 'Poultry Specialist',
  };

  // Google Maps embed URL for veterinarians near the pincode, works without API key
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
    setIsLoading(true);
    setLoadingProgress(0);
    setError(null);

    try {
      // Our backend exchanges the HeyGen key for a session token
      const { data } = await api.post('/ai-vet/token');
      if (data.data.demo) {
        setIsLoading(false);
        setIsDemoConsultation(true);
        return;
      }

      const streamingAvatar = new StreamingAvatar({ token: data.data.token });
      streamingAvatarRef.current = streamingAvatar;

      // Set up event listeners
      streamingAvatar.on(StreamingEvents.STREAM_READY, () => {
        setLoadingProgress(66.66);
      });



      streamingAvatar.on(StreamingEvents.STREAM_DISCONNECTED, () => {
        setIsAvatarVisible(false);
        setIsLoading(false);
      });

      // Update progress
      setLoadingProgress(33.33);

      // Create and start avatar session
      await streamingAvatar.createStartAvatar({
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
        } catch (error) {
          console.error('Error creating intrusion alert:', error);
        }
      };

      // Function to attach video and audio tracks
      const attachTracks = () => {
        if (!streamingAvatar.room || !videoContainerRef.current) {
          return;
        }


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
        } else {
          // Update existing video element styling
          videoElement.style.objectFit = 'contain';
          videoElement.style.objectPosition = 'center';
        }

        // Get remote participants
        const remoteParticipants = Array.from(streamingAvatar.room.remoteParticipants.values());

        if (remoteParticipants.length === 0) {
          return;
        }

        let videoAttached = false;
        let audioAttached = false;

        for (const participant of remoteParticipants) {

          // Attach video tracks
          participant.videoTrackPublications.forEach((publication) => {

            if (publication.track && publication.isSubscribed) {
              const track = publication.track;
              if (track.kind === 'video') {
                track.attach(videoElement);
                videoAttached = true;
              }
            } else if (publication.track) {
              // Track exists but not subscribed, try to subscribe
              publication.setSubscribed(true);
            }
          });

          // Attach audio tracks
          participant.audioTrackPublications.forEach((publication) => {

            if (publication.track && publication.isSubscribed) {
              const track = publication.track;
              if (track.kind === 'audio') {
                track.attach(videoElement);
                audioAttached = true;
              }
            } else if (publication.track) {
              // Track exists but not subscribed, try to subscribe
              publication.setSubscribed(true);
            }
          });
        }

        if (videoAttached || audioAttached) {
          // Try to play the video
          videoElement.play().catch(err => {
            console.error('Error playing video:', err);
          });
        } else {
        }
      };

      // Set up room event listeners for participants and tracks
      if (streamingAvatar.room) {

        // Wait for room to be connected
        if (streamingAvatar.room.state === 'connected') {
        } else {
          streamingAvatar.room.on('connected', () => {
            attachTracks();
          });
        }

        // Listen for remote participants joining
        streamingAvatar.room.on('participantConnected', (participant) => {
          // Trigger intrusion detection alert for any new device joining the call
          void sendDeviceJoinAlert(participant.identity);

          // Listen for track subscriptions
          participant.on('trackSubscribed', () => {
            attachTracks();
          });

          // Listen for track publications
          participant.on('trackPublished', (publication) => {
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

          participant.on('trackSubscribed', () => {
            attachTracks();
          });

          participant.on('trackPublished', (publication) => {
            if (!publication.isSubscribed) {
              publication.setSubscribed(true);
            }
            attachTracks();
          });

          attachTracks();
        });

        // Listen for track subscriptions on the room level
        streamingAvatar.room.on('trackSubscribed', () => {
          attachTracks();
        });

        // Listen for track published on the room level
        streamingAvatar.room.on('trackPublished', (publication) => {
          if (!publication.isSubscribed) {
            publication.setSubscribed(true);
          }
          attachTracks();
        });
      }

      // Set up video attachment when stream is ready
      streamingAvatar.on(StreamingEvents.STREAM_READY, () => {
        setTimeout(attachTracks, 500);
        setTimeout(attachTracks, 1500);
        setTimeout(attachTracks, 3000);
      });

      // Start voice chat
      await streamingAvatar.startVoiceChat({
        isInputAudioMuted: !isMicEnabled,
      });


      // Try attaching tracks multiple times with delays
      setTimeout(attachTracks, 1000);
      setTimeout(attachTracks, 2500);
      setTimeout(attachTracks, 4000);

      setLoadingProgress(100);
      setIsLoading(false);
      setIsAvatarVisible(true);
    } catch (err) {
      console.error('Error starting consultation:', err);
      setError(errorMessage(err, err instanceof Error ? err.message : 'Failed to start consultation'));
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
      setError(errorMessage(error, 'The message could not be sent.'));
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
      <div className="mx-auto max-w-xl py-16">
        <h2 className="font-display text-[34px] font-medium leading-tight">Initializing AI Veterinarian</h2>
        <p className="mt-2 text-lg">Connecting you to your personal livestock health expert...</p>
        <div aria-hidden className="mb-4 mt-8 h-1.5 bg-rule"><div className="h-full bg-ink transition-[width] duration-500" style={{ width: `${loadingProgress}%` }} /></div>
        <ol role="status" className="flex flex-wrap justify-between gap-x-6 gap-y-1">
          {[
            { label: 'Loading Avatar', threshold: 33.33 },
            { label: 'Connecting AI', threshold: 66.66 },
            { label: 'Ready to Chat', threshold: 100 },
          ].map((step) => (
            <li key={step.label} className={loadingProgress >= step.threshold ? 'font-semibold' : 'text-stone'}>{step.label}</li>
          ))}
        </ol>
      </div>
    );
  }

  return (
    <>
      {isDemoConsultation && <DemoConsultation onEnd={() => setIsDemoConsultation(false)} />}
      {isAvatarVisible ? (
        <div className="fixed inset-0 z-[10000] flex flex-col bg-white text-ink">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b-[1.5px] border-ink px-4 py-3 sm:px-6 lg:px-9">
            <div>
              <h3 className="font-display text-2xl font-medium leading-tight">AI Veterinarian Consultation</h3>
              <p className="text-leaf">Session Active</p>
            </div>
            <div className="flex items-center gap-3">
              <button onClick={toggleMic} aria-label={isMicEnabled ? 'Mute microphone' : 'Unmute microphone'} className={cn(isMicEnabled ? 'btn-outline' : 'btn-primary', 'px-3.5')}>
                {isMicEnabled ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
              </button>
              <button onClick={endConsultation} className="btn-primary">End Consultation</button>
            </div>
          </div>

          {error && (
            <div className="px-4 pt-4 sm:px-6 lg:px-9">
              <Notice><p className="font-semibold">Connection Error</p><p>{error}</p></Notice>
            </div>
          )}

          <div className="relative w-full flex-1 overflow-hidden bg-ink">
            <div ref={videoContainerRef} className="relative flex h-full w-full items-center justify-center" />
          </div>

          <div className="flex flex-wrap items-baseline gap-x-4 border-t border-rule px-4 py-3 sm:px-6 lg:px-9">
            <p className="font-semibold">AI Veterinarian Ready</p>
            <p className="text-leaf">Listening</p>
            <p className="leading-normal">Speak naturally to describe your livestock's symptoms or health concerns. I'm here to help!</p>
          </div>
        </div>
      ) : (
        <div>
          <PageHead title="Veterinary Consultation" note="Connect with experienced veterinarians for expert advice">
            <span className="flex items-center gap-1.5 text-stone"><MapPin className="h-4 w-4" aria-hidden />{pincode}</span>
          </PageHead>

          {error && <div className="pt-4"><Notice>{error}</Notice></div>}

          <Figures
            items={[
              { label: 'Available Vets', value: nearbyVets.filter((vet) => vet.available).length, note: `${nearbyVets.length} total registered` },
              { label: 'AI Consultations', value: '24/7', note: 'Always available' },
              { label: 'Avg Response Time', value: '5 min' },
            ]}
          />

          <div className="grid lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            <section className="min-w-0 border-rule py-6 lg:border-r lg:pr-8">
              <h3 className="font-display text-2xl font-medium leading-tight">Nearby Veterinarians</h3>
              <p className="mb-3 text-stone">{nearbyVets.length} registered in your area</p>
              {isLoadingVets ? (
                <Loading className="border-t border-rule py-4">Loading veterinarians...</Loading>
              ) : nearbyVets.length === 0 ? (
                <p className="border-y border-rule py-4 text-stone">No veterinarians found</p>
              ) : (
                <ul className="border-b border-rule">
                  {nearbyVets.map((vet) => (
                    <li key={vet.id} className="grid items-center gap-x-6 gap-y-2.5 border-t border-rule py-3.5 sm:grid-cols-[minmax(0,1fr)_auto]">
                      <div className="leading-snug">
                        <h4 className="text-lg font-semibold">{vet.name}</h4>
                        <p>{vet.specialty}</p>
                        <p className="flex flex-wrap items-center gap-x-4 text-stone">
                          {vet.available && <span className="font-semibold text-leaf">Available</span>}
                          <span>{vet.distance}</span>
                          {vet.rating !== null && <span className="flex items-center gap-1"><Star className="h-4 w-4 fill-ochre text-ochre" aria-label="Rating" />{vet.rating}</span>}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <a href={`tel:${vet.phone}`} aria-label={`Phone ${vet.name}`} className="btn-outline px-3.5"><Phone className="h-5 w-5" /></a>
                        <a href={`/video-conference?code=${HMS_ROOM_CODE || 'demo'}`} aria-label={`Video call ${vet.name}`} target="_blank" className="btn-outline px-3.5"><Video className="h-5 w-5" /></a>
                        <button onClick={() => openChat(vet)} aria-label={`Message ${vet.name}`} className="btn-outline px-3.5"><MessageSquare className="h-5 w-5" /></button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <div className="min-w-0">
              <section className="bg-brick-wash px-5 py-6 lg:px-8">
                <h3 className="font-display text-2xl font-medium leading-tight">AI Veterinarian</h3>
                <p>24/7 Instant consultation</p>
                <p className="mb-4 mt-2 leading-relaxed">
                  Get instant AI-powered veterinary advice anytime, anywhere. Our AI is trained on extensive livestock health data.
                </p>
                <button onClick={startConsultation} className="btn-primary">Start Consultation</button>
              </section>

              <section className="border-b border-rule py-6 lg:pl-8">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <h2 className="section-title">Next Appointment</h2>
                  <span className="font-semibold text-leaf">Confirmed</span>
                </div>
                <p className="mt-2 text-lg font-semibold leading-snug">{nextAppointment.vet}</p>
                <p className="text-stone">{nextAppointment.specialty}</p>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                  <p className="font-display text-xl">
                    {nextAppointment.date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}, {nextAppointment.time}
                  </p>
                  <button className="btn-outline">View Details</button>
                </div>
              </section>

              <section className="py-6 lg:pl-8">
                <h3 className="section-title">Emergency Veterinary Services</h3>
                <p className="mb-3 text-stone">24/7 support for urgent situations</p>
                <dl className="border-b border-rule">
                  {[
                    ['24/7 Emergency Hotline', '1800-XXX-XXXX', 'Toll Free'],
                    ['Disease Outbreak Reporting', '+91-9876543210', 'WhatsApp Available'],
                  ].map(([label, number, note]) => (
                    <div key={label} className="border-t border-rule py-3 leading-snug">
                      <dt>{label}</dt>
                      <dd className="font-display text-[22px] font-medium">{number}</dd>
                      <dd className="text-stone">{note}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            </div>
          </div>

          <section className="border-t border-rule pt-6">
            <h2 className="font-display text-2xl font-medium leading-tight">Find Nearby Veterinarians</h2>
            <p className="mb-4 text-stone">Click on map markers or contact directly</p>
            <iframe
              key={pincode}
              src={googleMapsUrl}
              className="block h-[420px] w-full border border-rule bg-[#F2F3F4] lg:h-[500px]"
              allowFullScreen
              referrerPolicy="no-referrer-when-downgrade"
              title="Veterinarians Near Me"
              sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms"
            />
          </section>
        </div>
      )}

      {/* Chat with a vet */}
      {isChatOpen && selectedVet && (
        <div role="dialog" aria-labelledby="vet-chat-title" className="dialog fixed bottom-0 right-0 z-[6000] h-[min(650px,calc(100dvh-70px))] w-full sm:bottom-4 sm:right-4 sm:w-[400px]">
          <div className="dialog-head">
            <div>
              <h3 id="vet-chat-title" className="font-display text-xl font-medium leading-tight">{selectedVet.name}</h3>
              <p className="text-stone">{selectedVet.specialty}</p>
            </div>
            <button onClick={closeChat} aria-label="Close chat" className="icon-btn -mr-3 -mt-1"><X className="h-5 w-5" /></button>
          </div>

          <div aria-live="polite" className="flex-1 space-y-4 overflow-y-auto p-5">
            {chatMessages.length === 0 && (
              <div className="py-10 text-center">
                <p className="font-semibold">Start a conversation</p>
                <p className="text-stone">Send a message to {selectedVet.name}</p>
              </div>
            )}
            {chatMessages.map((message) => (
              <div key={message.id} className={message.sender === 'user' ? 'text-right' : ''}>
                <p className="mb-1 text-sm text-stone">
                  {message.sender === 'user' ? 'You' : selectedVet.name}, {message.timestamp.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                </p>
                <p className={cn('inline-block max-w-[85%] break-words px-3 py-2 text-left leading-snug', message.sender === 'user' ? 'bg-ink text-white' : 'border border-rule')}>{message.text}</p>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          <div className="flex flex-none gap-2.5 border-t border-rule p-3">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyPress={(e) => {
                if (e.key === 'Enter') sendMessage();
              }}
              placeholder="Type your message..."
              aria-label="Message"
              className="field min-w-0 flex-1"
            />
            <button onClick={sendMessage} aria-label="Send message" disabled={!chatInput.trim() || isSendingMessage} className="btn-primary px-3.5">
              {isSendingMessage ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
            </button>
          </div>
        </div>
      )}
    </>
  );
};



export default AIVet;