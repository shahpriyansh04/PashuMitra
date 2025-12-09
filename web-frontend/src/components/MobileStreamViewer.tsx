import React, { useState, useRef, useEffect } from 'react';
import { Monitor, User, AlertCircle, Video, Check, Loader2, Signal, Camera, Copy } from 'lucide-react';
import io from 'socket.io-client';
import { cn } from '../lib/utils';

// Signaling server URL
const SIGNALING_SERVER_URL = 'https://haematoxylic-kyndall-lightheadedly.ngrok-free.dev';

export const MobileStreamViewer = ({ onClose }: { onClose?: () => void }) => {
  const [mode, setMode] = useState<'select' | 'camera' | 'viewer'>('select');
  const [roomId, setRoomId] = useState('');
  const [inputRoomId, setInputRoomId] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [model, setModel] = useState<any>(null);
  const [modelLoading, setModelLoading] = useState(false);
  const [detections, setDetections] = useState<any[]>([]);
  const [peopleCount, setPeopleCount] = useState(0);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationRef = useRef<number | null>(null);
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const socketRef = useRef<any>(null);
  const iceCandidatesQueue = useRef<any[]>([]);

  // Load TensorFlow.js and COCO-SSD model (Only for Viewer)
  useEffect(() => {
    if (mode === 'viewer') {
      const loadModel = async () => {
        setModelLoading(true);
        try {
          // Load TensorFlow.js
          if (!(window as any).tf) {
            await new Promise((resolve, reject) => {
              const script = document.createElement('script');
              script.src = 'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.11.0/dist/tf.min.js';
              script.onload = resolve;
              script.onerror = reject;
              document.body.appendChild(script);
            });
          }

          // Load COCO-SSD
          if (!(window as any).cocoSsd) {
            await new Promise((resolve, reject) => {
              const script = document.createElement('script');
              script.src = 'https://cdn.jsdelivr.net/npm/@tensorflow-models/coco-ssd@2.2.3/dist/coco-ssd.min.js';
              script.onload = resolve;
              script.onerror = reject;
              document.body.appendChild(script);
            });
          }

          // Load the model
          if ((window as any).cocoSsd) {
            const loadedModel = await (window as any).cocoSsd.load();
            setModel(loadedModel);
            console.log('Detection model loaded successfully');
          }
        } catch (err: any) {
          setError('Failed to load detection model: ' + err.message);
          console.error('Model loading error:', err);
        } finally {
          setModelLoading(false);
        }
      };
      loadModel();
    }
  }, [mode]);

  // Initialize Socket.io
  useEffect(() => {
    socketRef.current = io(SIGNALING_SERVER_URL, {
      transports: ['polling', 'websocket'],
      transportOptions: {
        polling: {
          extraHeaders: {
            "ngrok-skip-browser-warning": true
          }
        }
      }
    });

    socketRef.current.on('connect', () => {
      console.log('Connected to signaling server');
    });

    socketRef.current.on('disconnect', () => {
      console.log('Disconnected from signaling server');
      setIsConnected(false);
    });

    return () => {
      if (socketRef.current) socketRef.current.disconnect();
    };
  }, []);

  // Start object detection when streaming begins (Viewer Mode)
  useEffect(() => {
    if (isStreaming && model && mode === 'viewer') {
      console.log('Starting object detection...');
      detectObjects();
    }
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isStreaming, model, mode]);

  const generateRoomId = () => Math.random().toString(36).substring(2, 8).toUpperCase();

  const copyToClipboard = () => {
    navigator.clipboard.writeText(roomId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const processIceQueue = async () => {
    if (peerConnectionRef.current && peerConnectionRef.current.remoteDescription) {
      while (iceCandidatesQueue.current.length > 0) {
        const candidate = iceCandidatesQueue.current.shift();
        try {
          await peerConnectionRef.current.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (e) {
          console.error('Error adding queued ice candidate', e);
        }
      }
    }
  };

  const setupPeerConnection = async (roomId: string, isInitiator: boolean, localStream: MediaStream | null = null, remoteOffer: any = null) => {
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
    });
    peerConnectionRef.current = pc;

    // 1. Add Local Tracks (Camera only)
    if (localStream) {
      localStream.getTracks().forEach(track => pc.addTrack(track, localStream));
    }

    // 2. Handle Remote Stream (Viewer only)
    pc.ontrack = (event) => {
      if (videoRef.current && event.streams[0]) {
        videoRef.current.srcObject = event.streams[0];
        videoRef.current.onloadedmetadata = () => {
          if (videoRef.current) {
            videoRef.current.play().catch(e => console.error("Play error:", e));
            setIsStreaming(true);
            setIsConnected(true);
          }
        };
      }
    };

    // 3. Handle ICE Candidates
    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socketRef.current.emit('ice-candidate', { candidate: event.candidate, roomId });
      }
    };

    // 4. Create Offer or Answer
    if (isInitiator) {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      socketRef.current.emit('offer', { offer, roomId });
    } else if (remoteOffer) {
      await pc.setRemoteDescription(new RTCSessionDescription(remoteOffer));
      await processIceQueue(); // Process any queued candidates

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socketRef.current.emit('answer', { answer, roomId });
    }
  };

  // --- MODE: CAMERA (SENDER) ---
  const startCameraMode = async () => {
    const newRoomId = generateRoomId();
    setRoomId(newRoomId);
    setMode('camera');

    socketRef.current.emit('join-room', newRoomId);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setIsStreaming(true);

      // Wait for viewer to join
      socketRef.current.on('user-connected', async () => {
        console.log("Viewer joined, creating offer...");
        await setupPeerConnection(newRoomId, true, stream);
      });

      // Handle Answer from Viewer
      socketRef.current.on('answer', async (answer: any) => {
        if (peerConnectionRef.current) {
          await peerConnectionRef.current.setRemoteDescription(new RTCSessionDescription(answer));
          await processIceQueue(); // Process any candidates waiting
          setIsConnected(true);
        }
      });

      // Handle ICE Candidates from Viewer
      socketRef.current.on('ice-candidate', async (candidate: any) => {
        if (peerConnectionRef.current && peerConnectionRef.current.remoteDescription) {
          await peerConnectionRef.current.addIceCandidate(new RTCIceCandidate(candidate));
        } else {
          iceCandidatesQueue.current.push(candidate);
        }
      });

    } catch (err: any) {
      setError('Camera access denied: ' + err.message);
    }
  };

  // --- MODE: VIEWER (RECEIVER) ---
  const startViewerMode = () => {
    if (!inputRoomId) {
      setError('Please enter a Room ID');
      return;
    }
    setRoomId(inputRoomId);
    setMode('viewer');

    socketRef.current.emit('join-room', inputRoomId);

    // Wait for Offer from Camera
    socketRef.current.on('offer', async (offer: any) => {
      console.log('Received offer, creating answer...');
      await setupPeerConnection(inputRoomId, false, null, offer);
    });

    // Handle ICE Candidates from Camera
    socketRef.current.on('ice-candidate', async (candidate: any) => {
      if (peerConnectionRef.current && peerConnectionRef.current.remoteDescription) {
        await peerConnectionRef.current.addIceCandidate(new RTCIceCandidate(candidate));
      } else {
        iceCandidatesQueue.current.push(candidate);
      }
    });
  };

  const detectObjects = async () => {
    if (!model || !videoRef.current || !canvasRef.current || mode !== 'viewer') {
      return;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas size to match video
    if (video.videoWidth > 0) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
    }

    const detect = async () => {
      if (!isStreaming || !videoRef.current || mode !== 'viewer') return;

      try {
        const predictions = await model.detect(video);
        const people = predictions.filter((pred: any) => pred.class === 'person');

        setDetections(people);
        setPeopleCount(people.length);

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        people.forEach((person: any) => {
          const [x, y, width, height] = person.bbox;

          ctx.strokeStyle = '#00ff00';
          ctx.lineWidth = 3;
          ctx.strokeRect(x, y, width, height);

          ctx.fillStyle = 'rgba(0, 255, 0, 0.7)';
          const text = `Person ${Math.round(person.score * 100)}%`;
          const textWidth = ctx.measureText(text).width;
          ctx.fillRect(x, y - 25, textWidth + 10, 25);

          ctx.fillStyle = '#000000';
          ctx.font = '16px Arial';
          ctx.fillText(text, x + 5, y - 7);
        });

      } catch (err) {
        console.error('Detection error:', err);
      }

      animationRef.current = requestAnimationFrame(detect);
    };

    detect();
  };

  const stopEverything = () => {
    if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
    if (peerConnectionRef.current) peerConnectionRef.current.close();
    if (animationRef.current) cancelAnimationFrame(animationRef.current);
    if (socketRef.current) socketRef.current.emit('leave-room', roomId);

    setMode('select');
    setIsStreaming(false);
    setIsConnected(false);
    setRoomId('');
    setInputRoomId('');
    setPeopleCount(0);
    setDetections([]);
    setError('');
    iceCandidatesQueue.current = [];
  };

  return (
    <div className="flex flex-col h-full bg-slate-900 rounded-xl overflow-hidden text-white">

      {/* SELECTION SCREEN */}
      {mode === 'select' && (
        <div className="flex flex-col items-center justify-center h-full p-8 text-center">
          <div className="mb-8">
            <h1 className="text-2xl font-bold mb-2">Camera Streaming</h1>
            <p className="text-slate-400">Select a mode to continue</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-2xl">
            {/* Camera Mode Button */}
            <button
              onClick={startCameraMode}
              className="flex flex-col items-center p-6 bg-slate-800 rounded-xl border border-slate-700 hover:border-emerald-500 hover:bg-slate-750 transition-all group"
            >
              <div className="w-16 h-16 bg-emerald-500/20 text-emerald-500 rounded-full flex items-center justify-center mb-4 group-hover:bg-emerald-500 group-hover:text-white transition-colors">
                <Camera className="w-8 h-8" />
              </div>
              <h2 className="text-lg font-bold mb-1">Camera Device</h2>
              <p className="text-sm text-slate-400">Stream video from this device</p>
            </button>

            {/* Viewer Mode Button */}
            <div className="flex flex-col items-center p-6 bg-slate-800 rounded-xl border border-slate-700">
              <div className="w-16 h-16 bg-blue-500/20 text-blue-500 rounded-full flex items-center justify-center mb-4">
                <Monitor className="w-8 h-8" />
              </div>
              <h2 className="text-lg font-bold mb-4">Viewer Device</h2>
              <div className="w-full flex gap-2">
                <input
                  type="text"
                  placeholder="Room ID"
                  value={inputRoomId}
                  onChange={(e) => setInputRoomId(e.target.value.toUpperCase())}
                  className="flex-1 px-3 py-2 bg-slate-900 border border-slate-600 rounded-lg text-center font-mono uppercase text-sm focus:outline-none focus:border-blue-500"
                  maxLength={6}
                />
                <button
                  onClick={startViewerMode}
                  disabled={!inputRoomId}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg font-medium text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Join
                </button>
              </div>
            </div>
          </div>

          {onClose && (
            <button onClick={onClose} className="mt-8 text-slate-500 hover:text-white text-sm">
              Cancel
            </button>
          )}

          {error && (
            <div className="mt-6 flex items-center gap-2 text-red-400 bg-red-500/10 px-4 py-2 rounded-lg text-sm border border-red-500/20">
              <AlertCircle className="w-4 h-4" />
              {error}
            </div>
          )}
        </div>
      )}

      {/* STREAMING SCREEN (Camera or Viewer) */}
      {mode !== 'select' && (
        <div className="relative h-full flex flex-col">
          {/* Header */}
          <div className="absolute top-0 left-0 right-0 z-20 p-4 flex justify-between items-start bg-gradient-to-b from-black/70 to-transparent">
            <div className="flex gap-2">
              <div className="px-2 py-1 bg-black/50 backdrop-blur-md rounded-lg text-white text-xs font-medium flex items-center gap-1.5 border border-white/10">
                <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                {mode === 'camera' ? 'BROADCASTING' : 'LIVE VIEW'}
              </div>
              {isConnected && (
                <div className="px-2 py-1 bg-black/50 backdrop-blur-md rounded-lg text-emerald-400 text-xs font-medium flex items-center gap-1.5 border border-white/10">
                  <Signal className="w-3 h-3" />
                  Connected
                </div>
              )}
            </div>

            {mode === 'camera' && (
              <div className="flex items-center gap-2 bg-blue-500/20 backdrop-blur-md border border-blue-500/30 px-3 py-1.5 rounded-lg">
                <span className="text-xs text-blue-200">Room ID:</span>
                <span className="font-mono font-bold text-sm text-white">{roomId}</span>
                <button onClick={copyToClipboard} className="ml-2 text-white/80 hover:text-white">
                  {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                </button>
              </div>
            )}

            {mode === 'viewer' && (
              <div className="px-2 py-1 bg-blue-500/20 backdrop-blur-md rounded-lg text-white text-xs font-medium flex items-center gap-1.5 border border-blue-500/30">
                <User className="w-3 h-3" />
                {peopleCount} Detected
              </div>
            )}
          </div>

          {/* Video Area */}
          <div className="relative flex-1 bg-black overflow-hidden flex items-center justify-center">
            {!isStreaming && (
              <div className="absolute inset-0 flex flex-col items-center justify-center z-10 bg-slate-900 text-slate-400">
                <Loader2 className="w-8 h-8 animate-spin mb-4 text-blue-500" />
                <p>{mode === 'camera' ? 'Initializing Camera...' : 'Connecting to Stream...'}</p>
                {mode === 'viewer' && modelLoading && <p className="text-xs mt-2">Loading AI Model...</p>}
              </div>
            )}

            <video
              ref={videoRef}
              className="absolute w-full h-full object-contain"
              playsInline
              muted
            />
            <canvas
              ref={canvasRef}
              className="absolute w-full h-full object-contain pointer-events-none"
              style={{ display: mode === 'viewer' && isStreaming ? 'block' : 'none' }}
            />
          </div>

          {/* Footer Controls */}
          <div className="p-4 bg-slate-800 border-t border-slate-700 flex justify-between items-center">
            <div className="text-xs text-slate-400">
              {mode === 'viewer' ? `Room: ${roomId}` : 'Broadcasting'}
            </div>
            <div className="flex gap-3">
              <button
                onClick={stopEverything}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg transition-colors"
              >
                Stop
              </button>
              {onClose && (
                <button
                  onClick={onClose}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white text-sm font-medium rounded-lg transition-colors"
                >
                  Close
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};