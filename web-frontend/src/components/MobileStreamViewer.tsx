import { useState, useRef, useEffect } from 'react';
import { Monitor, User, AlertCircle, Check, Loader2, Signal, Camera, Copy } from 'lucide-react';
import io from 'socket.io-client';
import { API_URL } from '../lib/config';

export const MobileStreamViewer = ({ onClose }: { onClose?: () => void }) => {
  const [mode, setMode] = useState<'select' | 'camera' | 'viewer'>('select');
  const [roomId, setRoomId] = useState('');
  const [inputRoomId, setInputRoomId] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [model, setModel] = useState<any>(null);
  const [modelLoading, setModelLoading] = useState(false);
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
          // The detector is large, so it is loaded only here
          const [tf, cocoSsd] = await Promise.all([import('@tensorflow/tfjs'), import('@tensorflow-models/coco-ssd')]);
          await tf.ready();
          setModel(await cocoSsd.load({ base: 'lite_mobilenet_v2' }));
        } catch (err: any) {
          setError(`The video works, but people cannot be counted: the detection model did not load (${err.message}).`);
        } finally {
          setModelLoading(false);
        }
      };
      loadModel();
    }
  }, [mode]);

  // Initialize Socket.io
  useEffect(() => {
    // The Node backend passes the connection messages between the two devices
    socketRef.current = io(API_URL);
    socketRef.current.on('connect_error', () => setError('The server cannot be reached.'));

    socketRef.current.on('connect', () => setError(''));

    socketRef.current.on('disconnect', () => {
      setIsConnected(false);
    });

    return () => {
      if (socketRef.current) socketRef.current.disconnect();
    };
  }, []);

  // Start object detection when streaming begins (Viewer Mode)
  useEffect(() => {
    if (isStreaming && model && mode === 'viewer') {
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
    ['user-connected', 'offer', 'answer', 'ice-candidate'].forEach((event) => socketRef.current?.off(event));
    setPeopleCount(0);
    setError('');
    iceCandidatesQueue.current = [];
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto border border-rule bg-white text-ink">

      {/* SELECTION SCREEN */}
      {mode === 'select' && (
        <div className="flex flex-col items-center justify-center min-h-full p-5 text-center">
          <div className="mb-6">
            <h4 className="mb-1 font-display text-2xl font-medium">Camera Streaming</h4>
            <p className="text-stone">Select a mode to continue</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-2xl">
            {/* Camera Mode Button */}
            <button
              onClick={startCameraMode}
              className="flex flex-col items-center border border-stone p-6 transition-colors hover:border-ink hover:bg-brick-wash"
            >
              <div className="mb-3">
                <Camera className="w-8 h-8" />
              </div>
              <h5 className="text-lg font-semibold mb-1">Camera Device</h5>
              <p className="text-stone">Stream video from this device</p>
            </button>

            {/* Viewer Mode Button */}
            <div className="flex flex-col items-center border border-stone p-6">
              <div className="mb-3">
                <Monitor className="w-8 h-8" />
              </div>
              <h5 className="text-lg font-semibold mb-4">Viewer Device</h5>
              <div className="w-full flex gap-2">
                <input
                  type="text"
                  placeholder="Room ID"
                  aria-label="Room ID"
                  value={inputRoomId}
                  onChange={(e) => setInputRoomId(e.target.value.toUpperCase())}
                  className="field min-w-0 flex-1 text-center uppercase"
                  maxLength={6}
                />
                <button
                  onClick={startViewerMode}
                  disabled={!inputRoomId}
                  className="btn-primary"
                >
                  Join
                </button>
              </div>
            </div>
          </div>

          {onClose && (
            <button onClick={onClose} className="btn-outline mt-6">
              Cancel
            </button>
          )}

          {error && (
            <div className="mt-6 flex items-center gap-2 border border-brick bg-brick-wash px-4 py-2 text-brick">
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
          <div className="absolute top-0 left-0 right-0 z-20 p-4 flex justify-between items-start ">
            <div className="flex gap-2">
              <div className="flex items-center gap-1.5 bg-white px-2 py-1 text-sm font-medium text-brick">
                <div className="h-2 w-2 rounded-full bg-brick" />
                {mode === 'camera' ? 'BROADCASTING' : 'LIVE VIEW'}
              </div>
              {isConnected && (
                <div className="flex items-center gap-1.5 bg-white px-2 py-1 text-sm font-medium text-leaf">
                  <Signal className="w-3 h-3" />
                  Connected
                </div>
              )}
            </div>

            {mode === 'camera' && (
              <div className="flex items-center gap-2 bg-white px-2 py-1 text-ink">
                <span className="text-sm">Room ID:</span>
                <span className="font-mono text-sm font-bold">{roomId}</span>
                <button onClick={copyToClipboard} aria-label="Copy room ID" className="p-1 hover:text-brick">
                  {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                </button>
              </div>
            )}

            {mode === 'viewer' && (
              <div className="flex items-center gap-1.5 bg-white px-2 py-1 text-sm font-medium text-ink">
                <User className="w-3 h-3" />
                {peopleCount} Detected
              </div>
            )}
          </div>

          {error && <p role="alert" className="absolute bottom-20 left-4 right-4 z-20 border border-brick bg-white p-3 text-brick">{error}</p>}

          {/* Video Area */}
          <div className="relative flex-1 bg-black overflow-hidden flex items-center justify-center">
            {!isStreaming && (
              <div className="absolute inset-0 flex flex-col items-center justify-center z-10 bg-white text-stone">
                <Loader2 className="w-8 h-8 animate-spin mb-4" />
                <p>{mode === 'camera' ? 'Initializing Camera...' : 'Connecting to Stream...'}</p>
                {mode === 'viewer' && modelLoading && <p className="mt-2 text-sm">Loading AI Model...</p>}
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
          <div className="p-4 border-t border-rule bg-white flex justify-between items-center">
            <div className="text-stone">
              {mode === 'viewer' ? `Room: ${roomId}` : 'Broadcasting'}
            </div>
            <div className="flex gap-3">
              <button
                onClick={stopEverything}
                className="btn-primary"
              >
                Stop
              </button>
              {onClose && (
                <button
                  onClick={onClose}
                  className="btn-outline"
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