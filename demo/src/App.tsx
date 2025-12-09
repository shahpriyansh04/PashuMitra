import React, { useState, useRef, useEffect } from 'react';
import { Camera, Monitor, User, AlertCircle, Video, Copy, Check } from 'lucide-react';
import io from 'socket.io-client';

// CHANGE THIS TO YOUR PC'S LOCAL IP ADDRESS IF TESTING ON MOBILE
// e.g., 'http://192.168.1.5:3001'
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

  // Load TensorFlow.js and COCO-SSD model for viewer mode
  useEffect(() => {
    if (mode === 'viewer') {
      const loadModel = async () => {
        setModelLoading(true);
        try {
          // Load TensorFlow.js using script tag
          await new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.11.0/dist/tf.min.js';
            script.onload = resolve;
            script.onerror = reject;
            document.body.appendChild(script);
          });

          // Load COCO-SSD model using script tag
          await new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://cdn.jsdelivr.net/npm/@tensorflow-models/coco-ssd@2.2.3/dist/coco-ssd.min.js';
            script.onload = resolve;
            script.onerror = reject;
            document.body.appendChild(script);
          });

          // Load the model (cocoSsd is now available globally)
          const loadedModel = await window.cocoSsd.load();
          setModel(loadedModel);
          console.log('Detection model loaded successfully');
        } catch (err) {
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
    socketRef.current = io(SIGNALING_SERVER_URL);

    socketRef.current.on('connect', () => {
      console.log('Connected to signaling server');
    });

    socketRef.current.on('disconnect', () => {
      console.log('Disconnected from signaling server');
    });

    return () => {
      if (socketRef.current) socketRef.current.disconnect();
    };
  }, []);

  // Start object detection when streaming begins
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

  // --- CAMERA MODE LOGIC ---
  const startCameraMode = async () => {
    const newRoomId = generateRoomId();
    setRoomId(newRoomId);
    setMode('camera');
    
    socketRef.current.emit('join-room', newRoomId);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { 
          facingMode: 'environment', 
          width: { ideal: 1280 }, 
          height: { ideal: 720 } 
        },
        audio: false
      });
      
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setIsStreaming(true);
      
      socketRef.current.on('user-connected', async () => {
        console.log("Viewer joined, starting connection...");
        await setupCameraPeer(stream, newRoomId);
      });

      socketRef.current.on('answer', async (answer) => {
        if (peerConnectionRef.current) {
          await peerConnectionRef.current.setRemoteDescription(new RTCSessionDescription(answer));
          setIsConnected(true);
          console.log('Connection established with viewer');
        }
      });

      socketRef.current.on('ice-candidate', async (candidate) => {
        if (peerConnectionRef.current) {
          await peerConnectionRef.current.addIceCandidate(new RTCIceCandidate(candidate));
        }
      });

    } catch (err) {
      setError('Camera access denied: ' + err.message);
      console.error('Camera error:', err);
    }
  };

  const setupCameraPeer = async (stream, roomId) => {
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
    });
    peerConnectionRef.current = pc;

    stream.getTracks().forEach(track => pc.addTrack(track, stream));

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socketRef.current.emit('ice-candidate', { candidate: event.candidate, roomId });
      }
    };

    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    
    socketRef.current.emit('offer', { offer, roomId });
  };

  // --- VIEWER MODE LOGIC ---
  const startViewerMode = () => {
    if (!inputRoomId) {
      setError('Please enter a Room ID');
      return;
    }
    setRoomId(inputRoomId);
    setMode('viewer');

    socketRef.current.emit('join-room', inputRoomId);

    socketRef.current.on('offer', async (offer) => {
      console.log('Received offer from camera');
      await setupViewerPeer(offer, inputRoomId);
    });

    socketRef.current.on('ice-candidate', async (candidate) => {
      if (peerConnectionRef.current) {
        await peerConnectionRef.current.addIceCandidate(new RTCIceCandidate(candidate));
      }
    });
  };

  const setupViewerPeer = async (offer, roomId) => {
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
    });
    peerConnectionRef.current = pc;

    pc.ontrack = (event) => {
      console.log('Received video track');
      if (videoRef.current && event.streams[0]) {
        videoRef.current.srcObject = event.streams[0];
        videoRef.current.onloadedmetadata = () => {
          videoRef.current.play();
          setIsStreaming(true);
          setIsConnected(true);
          console.log('Video playing, dimensions:', videoRef.current.videoWidth, 'x', videoRef.current.videoHeight);
        };
      }
    };

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socketRef.current.emit('ice-candidate', { candidate: event.candidate, roomId });
      }
    };

    await pc.setRemoteDescription(new RTCSessionDescription(offer));
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    
    socketRef.current.emit('answer', { answer, roomId });
  };

  // --- OBJECT DETECTION LOGIC ---
  const detectObjects = async () => {
    if (!model || !videoRef.current || !canvasRef.current || mode !== 'viewer') {
      console.log('Detection skipped:', { model: !!model, video: !!videoRef.current, canvas: !!canvasRef.current, mode });
      return;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    // Set canvas size to match video
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;

    const detect = async () => {
      if (!isStreaming || !videoRef.current || mode !== 'viewer') {
        return;
      }

      try {
        // Run detection
        const predictions = await model.detect(video);
        
        // Filter for people only
        const people = predictions.filter(pred => pred.class === 'person');
        
        setDetections(people);
        setPeopleCount(people.length);

        // Draw video frame
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        // Draw bounding boxes for people
        people.forEach(person => {
          const [x, y, width, height] = person.bbox;
          
          // Draw box
          ctx.strokeStyle = '#00ff00';
          ctx.lineWidth = 3;
          ctx.strokeRect(x, y, width, height);
          
          // Draw label background
          ctx.fillStyle = '#00ff00';
          const text = `Person ${Math.round(person.score * 100)}%`;
          const textWidth = ctx.measureText(text).width;
          ctx.fillRect(x, y - 25, textWidth + 10, 25);
          
          // Draw label text
          ctx.fillStyle = '#000000';
          ctx.font = '16px Arial';
          ctx.fillText(text, x + 5, y - 7);
        });

        if (people.length > 0) {
          console.log(`Detected ${people.length} person(s)`);
        }

      } catch (err) {
        console.error('Detection error:', err);
      }

      animationRef.current = requestAnimationFrame(detect);
    };

    detect();
  };

  const stopEverything = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
    }
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }
    if (socketRef.current) {
      socketRef.current.emit('leave-room', roomId);
    }
    
    setMode('select');
    setIsStreaming(false);
    setIsConnected(false);
    setRoomId('');
    setInputRoomId('');
    setPeopleCount(0);
    setDetections([]);
    setError('');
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
                <div className="bg-green-600 p-4 rounded-full mb-4">
                  <Camera className="w-12 h-12" />
                </div>
                <h2 className="text-2xl font-bold mb-2">Camera Device</h2>
                <p className="text-gray-400 mb-4">Use this device as camera</p>
                <button className="px-6 py-3 bg-green-600 hover:bg-green-700 rounded-lg font-semibold transition-colors">
                  Start Camera
                </button>
              </div>
            </div>

            <div className="bg-gray-800 rounded-lg p-8">
              <div className="flex flex-col items-center text-center">
                <div className="bg-blue-600 p-4 rounded-full mb-4">
                  <Monitor className="w-12 h-12" />
                </div>
                <h2 className="text-2xl font-bold mb-2">Viewer Device</h2>
                <p className="text-gray-400 mb-4">View stream with detection</p>
                <input
                  type="text"
                  placeholder="Enter Room ID"
                  value={inputRoomId}
                  onChange={(e) => setInputRoomId(e.target.value.toUpperCase())}
                  className="w-full px-4 py-2 bg-gray-700 rounded-lg mb-4 text-center font-mono text-lg text-white"
                  maxLength={6}
                />
                <button 
                  onClick={startViewerMode}
                  className="px-6 py-3 bg-blue-600 hover:bg-blue-700 rounded-lg font-semibold transition-colors">
                  Join Stream
                </button>
              </div>
            </div>
          </div>

          {error && (
            <div className="mt-6 bg-red-500/20 border border-red-500 rounded-lg p-4 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />
              <p className="text-sm">{error}</p>
            </div>
          )}

          <div className="mt-8 bg-gray-800 rounded-lg p-6">
            <h3 className="font-semibold mb-3">📱 How to use:</h3>
            <ol className="text-gray-300 text-sm space-y-2">
              <li>1. Open this app on your phone → Click "Camera Device"</li>
              <li>2. Copy the Room ID shown</li>
              <li>3. Open this app on your computer → Click "Viewer Device"</li>
              <li>4. Enter the Room ID → Click "Join Stream"</li>
              <li>5. Person detection will start automatically!</li>
            </ol>
          </div>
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
          {mode === 'viewer' && modelLoading && (
            <p className="text-yellow-400">Loading detection model...</p>
          )}
          {mode === 'viewer' && model && !modelLoading && (
            <p className="text-green-400">✓ Detection model ready</p>
          )}
        </div>

        {mode === 'camera' && (
          <div className="bg-blue-500/20 border border-blue-500 rounded-lg p-4 mb-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold mb-1">Room ID:</p>
                <p className="text-2xl font-mono">{roomId}</p>
                <p className="text-sm text-gray-300 mt-1">Share this ID with the viewer device</p>
              </div>
              <button
                onClick={copyToClipboard}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-2">
                {copied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
                {copied ? 'Copied!' : 'Copy'}
              </button>
            </div>
          </div>
        )}

        {isConnected && (
          <div className="bg-green-500/20 border border-green-500 rounded-lg p-3 mb-4 text-center">
            <p className="font-semibold">✓ Connected</p>
          </div>
        )}

        {error && (
          <div className="bg-red-500/20 border border-red-500 rounded-lg p-4 mb-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />
            <p className="text-sm">{error}</p>
          </div>
        )}

        <div className="bg-gray-800 rounded-lg p-6 shadow-xl">
          <div className="relative bg-black rounded-lg overflow-hidden mb-4" style={{ minHeight: '400px' }}>
            <video
              ref={videoRef}
              className="absolute inset-0 w-full h-full object-contain"
              playsInline
              muted
              style={{ display: mode === 'camera' || !model ? 'block' : 'none' }}
            />
            <canvas
              ref={canvasRef}
              className="absolute inset-0 w-full h-full object-contain"
              style={{ display: mode === 'viewer' && model && isStreaming ? 'block' : 'none' }}
            />
            {!isStreaming && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center">
                  <Video className="w-16 h-16 mx-auto mb-4 text-gray-600" />
                  <p className="text-gray-400">
                    {mode === 'camera' ? 'Starting camera...' : 'Waiting for stream...'}
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
            <button
              onClick={stopEverything}
              className="px-6 py-3 bg-red-600 hover:bg-red-700 rounded-lg font-semibold transition-colors">
              Stop & Return
            </button>

            {mode === 'viewer' && (
              <div className="flex items-center gap-2 bg-gray-700 px-6 py-3 rounded-lg">
                <User className="w-5 h-5" />
                <span className="font-semibold">
                  {peopleCount} {peopleCount === 1 ? 'Person' : 'People'} Detected
                </span>
              </div>
            )}
          </div>
        </div>

        {mode === 'viewer' && detections.length > 0 && (
          <div className="mt-4 bg-gray-800 rounded-lg p-4">
            <h3 className="font-semibold mb-2">Detection Details:</h3>
            <div className="space-y-1 text-sm text-gray-300">
              {detections.map((person, idx) => (
                <div key={idx}>
                  Person {idx + 1}: {Math.round(person.score * 100)}% confidence
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}