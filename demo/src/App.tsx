import React, { useState, useRef, useEffect } from 'react';
import { Camera, Monitor, User, AlertCircle, Video, Copy, Check } from 'lucide-react';
import io from 'socket.io-client';

// UPDATE THIS IF YOUR NGROK URL CHANGES
const SIGNALING_SERVER_URL = 'https://haematoxylic-kyndall-lightheadedly.ngrok-free.dev'; 

export default function CameraStreamingApp() {
  const [mode, setMode] = useState('select'); 
  const [roomId, setRoomId] = useState('');
  const [inputRoomId, setInputRoomId] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [model, setModel] = useState(null);
  const [modelLoading, setModelLoading] = useState(false);
  const [detections, setDetections] = useState([]);
  const [peopleCount, setPeopleCount] = useState(0);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const animationRef = useRef(null);
  const peerConnectionRef = useRef(null);
  const socketRef = useRef(null);
  
  // Queue to hold network candidates until connection is ready
  const iceCandidatesQueue = useRef([]);

  // --- 1. LOAD AI MODEL (Viewer Mode Only) ---
  useEffect(() => {
    if (mode === 'viewer') {
      const loadModel = async () => {
        setModelLoading(true);
        try {
          // Load TensorFlow.js
          if (!window.tf) {
            await new Promise((resolve) => {
              const script = document.createElement('script');
              script.src = 'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.11.0/dist/tf.min.js';
              script.onload = resolve;
              document.body.appendChild(script);
            });
          }

          // Load COCO-SSD
          if (!window.cocoSsd) {
            await new Promise((resolve) => {
              const script = document.createElement('script');
              script.src = 'https://cdn.jsdelivr.net/npm/@tensorflow-models/coco-ssd@2.2.3/dist/coco-ssd.min.js';
              script.onload = resolve;
              document.body.appendChild(script);
            });
          }

          const loadedModel = await window.cocoSsd.load();
          setModel(loadedModel);
          console.log('Detection model loaded successfully');
        } catch (err) {
          setError('Failed to load detection model: ' + err.message);
        } finally {
          setModelLoading(false);
        }
      };
      loadModel();
    }
  }, [mode]);

  // --- 2. INITIALIZE SOCKET ---
  useEffect(() => {
    socketRef.current = io(SIGNALING_SERVER_URL,{
      transports:['polling','websocket'],
      transportOptions:{
        polling:{
          extraHeaders:{
            "ngrok-skip-browser-warning" :true
          }
        }
      }
    })
    
    // Cleanup on unmount
    return () => {
      if (socketRef.current) socketRef.current.disconnect();
    };
  }, []);
  
  // --- 3. START DETECTION LOOP ---
  useEffect(() => {
    if (isStreaming && model && mode === 'viewer') {
      detectObjects();
    }
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [isStreaming, model, mode]);

  const generateRoomId = () => Math.random().toString(36).substring(2, 8).toUpperCase();

  const copyToClipboard = () => {
    navigator.clipboard.writeText(roomId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // --- WEBRTC HELPER: PROCESS ICE QUEUE ---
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
      socketRef.current.on('answer', async (answer) => {
        if (peerConnectionRef.current) {
          await peerConnectionRef.current.setRemoteDescription(new RTCSessionDescription(answer));
          await processIceQueue(); // Process any candidates waiting
          setIsConnected(true);
        }
      });

      // Handle ICE Candidates from Viewer
      socketRef.current.on('ice-candidate', async (candidate) => {
        if (peerConnectionRef.current && peerConnectionRef.current.remoteDescription) {
          await peerConnectionRef.current.addIceCandidate(new RTCIceCandidate(candidate));
        } else {
          iceCandidatesQueue.current.push(candidate);
        }
      });

    } catch (err) {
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
    socketRef.current.on('offer', async (offer) => {
      console.log('Received offer, creating answer...');
      await setupPeerConnection(inputRoomId, false, null, offer);
    });

    // Handle ICE Candidates from Camera
    socketRef.current.on('ice-candidate', async (candidate) => {
      if (peerConnectionRef.current && peerConnectionRef.current.remoteDescription) {
        await peerConnectionRef.current.addIceCandidate(new RTCIceCandidate(candidate));
      } else {
        iceCandidatesQueue.current.push(candidate);
      }
    });
  };

  // --- SHARED PEER CONNECTION LOGIC ---
  const setupPeerConnection = async (roomId, isInitiator, localStream = null, remoteOffer = null) => {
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
        // Only mark as streaming when metadata loads to avoid black screen issues
        videoRef.current.onloadedmetadata = () => {
          videoRef.current.play().catch(e => console.error("Play error:", e));
          setIsStreaming(true);
          setIsConnected(true);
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

  // --- OBJECT DETECTION (OVERLAY FIX) ---
  const detectObjects = async () => {
    if (!model || !videoRef.current || !canvasRef.current || mode !== 'viewer') return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    // Ensure canvas dimensions match video
    if (video.videoWidth > 0) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
    }

    const detect = async () => {
      if (!isStreaming || !videoRef.current || mode !== 'viewer') return;

      try {
        // Clear canvas (Transparent)
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Detect on Video Element
        const predictions = await model.detect(video);
        const people = predictions.filter(pred => pred.class === 'person');
        
        setDetections(people);
        setPeopleCount(people.length);

        // Draw Boxes (Canvas Overlay)
        people.forEach(person => {
          const [x, y, width, height] = person.bbox;
          
          ctx.strokeStyle = '#00ff00';
          ctx.lineWidth = 4;
          ctx.strokeRect(x, y, width, height);
          
          ctx.fillStyle = 'rgba(0, 255, 0, 0.7)';
          const text = `Person ${Math.round(person.score * 100)}%`;
          const textWidth = ctx.measureText(text).width;
          ctx.fillRect(x, y - 30, textWidth + 10, 30);
          
          ctx.fillStyle = '#000000';
          ctx.font = 'bold 18px Arial';
          ctx.fillText(text, x + 5, y - 8);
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

  // --- RENDER ---
  if (mode === 'select') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800 text-white p-4 flex items-center justify-center">
        <div className="max-w-2xl w-full">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold mb-3">Camera Streaming</h1>
            <p className="text-gray-300">Stream from your phone and view with person detection</p>
          </div>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-gray-800 rounded-lg p-8 hover:bg-gray-750 transition-colors cursor-pointer border-2 border-transparent hover:border-green-500"
                 onClick={startCameraMode}>
              <div className="flex flex-col items-center text-center">
                <div className="bg-green-600 p-4 rounded-full mb-4"><Camera className="w-12 h-12" /></div>
                <h2 className="text-2xl font-bold mb-2">Camera Device</h2>
                <button className="px-6 py-3 bg-green-600 hover:bg-green-700 rounded-lg font-semibold">Start Camera</button>
              </div>
            </div>
            <div className="bg-gray-800 rounded-lg p-8">
              <div className="flex flex-col items-center text-center">
                <div className="bg-blue-600 p-4 rounded-full mb-4"><Monitor className="w-12 h-12" /></div>
                <h2 className="text-2xl font-bold mb-2">Viewer Device</h2>
                <input
                  type="text"
                  placeholder="Enter Room ID"
                  value={inputRoomId}
                  onChange={(e) => setInputRoomId(e.target.value.toUpperCase())}
                  className="w-full px-4 py-2 bg-gray-700 rounded-lg mb-4 text-center font-mono text-lg text-white"
                  maxLength={6}
                />
                <button onClick={startViewerMode} className="px-6 py-3 bg-blue-600 hover:bg-blue-700 rounded-lg font-semibold">Join Stream</button>
              </div>
            </div>
          </div>
          {error && <div className="mt-6 bg-red-500/20 border border-red-500 rounded-lg p-4 flex items-start gap-3"><AlertCircle className="w-5 h-5 flex-shrink-0" /><p>{error}</p></div>}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800 text-white p-4">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-6">
          <h1 className="text-3xl font-bold mb-2 flex items-center justify-center gap-2">
            {mode === 'camera' ? <Camera className="w-8 h-8" /> : <Monitor className="w-8 h-8" />}
            {mode === 'camera' ? 'Camera Device' : 'Viewer Device'}
          </h1>
          {mode === 'viewer' && modelLoading && <p className="text-yellow-400">Loading detection model...</p>}
          {mode === 'viewer' && model && !modelLoading && <p className="text-green-400">✓ Detection model ready</p>}
        </div>

        {mode === 'camera' && (
          <div className="bg-blue-500/20 border border-blue-500 rounded-lg p-4 mb-4 flex items-center justify-between">
            <div>
              <p className="font-semibold mb-1">Room ID:</p>
              <p className="text-2xl font-mono">{roomId}</p>
            </div>
            <button onClick={copyToClipboard} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-2">
              {copied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
        )}

        {isConnected && <div className="bg-green-500/20 border border-green-500 rounded-lg p-3 mb-4 text-center"><p className="font-semibold">✓ Connected</p></div>}
        {error && <div className="bg-red-500/20 border border-red-500 rounded-lg p-4 mb-4 flex items-start gap-3"><AlertCircle className="w-5 h-5 flex-shrink-0" /><p>{error}</p></div>}

        <div className="bg-gray-800 rounded-lg p-6 shadow-xl">
          <div className="relative bg-black rounded-lg overflow-hidden mb-4" style={{ minHeight: '400px' }}>
            {/* CRITICAL FIX: Video is ALWAYS rendered to provide size/source data. 
                Canvas is absolutely positioned ON TOP to draw boxes.
            */}
            <video
              ref={videoRef}
              className="absolute inset-0 w-full h-full object-contain"
              playsInline
              muted
            />
            <canvas
              ref={canvasRef}
              className="absolute inset-0 w-full h-full object-contain pointer-events-none"
              style={{ display: mode === 'viewer' && model && isStreaming ? 'block' : 'none' }}
            />
            
            {!isStreaming && (
              <div className="absolute inset-0 flex items-center justify-center z-10 bg-black/50">
                <div className="text-center">
                  <Video className="w-16 h-16 mx-auto mb-4 text-gray-600" />
                  <p className="text-gray-400">{mode === 'camera' ? 'Starting camera...' : 'Waiting for stream...'}</p>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
            <button onClick={stopEverything} className="px-6 py-3 bg-red-600 hover:bg-red-700 rounded-lg font-semibold">Stop & Return</button>
            {mode === 'viewer' && (
              <div className="flex items-center gap-2 bg-gray-700 px-6 py-3 rounded-lg">
                <User className="w-5 h-5" />
                <span className="font-semibold">{peopleCount} {peopleCount === 1 ? 'Person' : 'People'} Detected</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}