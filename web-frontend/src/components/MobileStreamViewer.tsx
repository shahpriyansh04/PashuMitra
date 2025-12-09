import React, { useState, useRef, useEffect } from 'react';
import { Monitor, User, AlertCircle, Video, Check, Loader2, Signal } from 'lucide-react';
import io from 'socket.io-client';
import { cn } from '../lib/utils';

// Signaling server URL
const SIGNALING_SERVER_URL = 'https://haematoxylic-kyndall-lightheadedly.ngrok-free.dev';

export const MobileStreamViewer = ({ onClose }: { onClose?: () => void }) => {
  const [roomId, setRoomId] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [model, setModel] = useState<any>(null);
  const [modelLoading, setModelLoading] = useState(false);
  const [detections, setDetections] = useState<any[]>([]);
  const [peopleCount, setPeopleCount] = useState(0);
  const [error, setError] = useState('');

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const socketRef = useRef<any>(null);

  // Load TensorFlow.js and COCO-SSD model
  useEffect(() => {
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

    return () => {
      // Cleanup script tags if needed, but usually fine to leave them
    };
  }, []);

  // Initialize Socket.io
  useEffect(() => {
    socketRef.current = io(SIGNALING_SERVER_URL);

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

  // Start object detection when streaming begins
  useEffect(() => {
    if (isStreaming && model) {
      console.log('Starting object detection...');
      detectObjects();
    }
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isStreaming, model]);

  const joinStream = () => {
    if (!roomId) {
      setError('Please enter a Room ID');
      return;
    }
    setError('');

    socketRef.current.emit('join-room', roomId);

    socketRef.current.on('offer', async (offer: any) => {
      console.log('Received offer from camera');
      await setupViewerPeer(offer, roomId);
    });

    socketRef.current.on('ice-candidate', async (candidate: any) => {
      if (peerConnectionRef.current) {
        await peerConnectionRef.current.addIceCandidate(new RTCIceCandidate(candidate));
      }
    });
  };

  const setupViewerPeer = async (offer: any, roomId: string) => {
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
    });
    peerConnectionRef.current = pc;

    pc.ontrack = (event) => {
      console.log('Received video track');
      if (videoRef.current && event.streams[0]) {
        videoRef.current.srcObject = event.streams[0];
        videoRef.current.onloadedmetadata = () => {
          if (videoRef.current) {
            videoRef.current.play();
            setIsStreaming(true);
            setIsConnected(true);
          }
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

  const detectObjects = async () => {
    if (!model || !videoRef.current || !canvasRef.current) {
      return;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas size to match video
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;

    const detect = async () => {
      if (!isStreaming || !videoRef.current) return;

      try {
        const predictions = await model.detect(video);
        const people = predictions.filter((pred: any) => pred.class === 'person');

        setDetections(people);
        setPeopleCount(people.length);

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        // We don't need to draw the video again if the video element is visible below
        // But for overlay we just draw boxes

        people.forEach((person: any) => {
          const [x, y, width, height] = person.bbox;

          ctx.strokeStyle = '#00ff00';
          ctx.lineWidth = 3;
          ctx.strokeRect(x, y, width, height);

          ctx.fillStyle = '#00ff00';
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

  const stopStream = () => {
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
    }
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }
    if (socketRef.current) {
      socketRef.current.emit('leave-room', roomId);
    }

    setIsStreaming(false);
    setIsConnected(false);
    setPeopleCount(0);
    setDetections([]);
    setError('');
  };

  return (
    <div className="flex flex-col h-full">
      {/* Connection Controls */}
      {!isStreaming ? (
        <div className="flex flex-col items-center justify-center h-full p-8 text-center bg-slate-50 rounded-xl border-2 border-dashed border-slate-200">
          <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mb-4">
            <Monitor className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-bold text-slate-800 mb-2">Connect to Mobile Camera</h3>
          <p className="text-slate-500 mb-6 max-w-md">
            Enter the Room ID displayed on your mobile device to view the live stream with person detection.
          </p>

          <div className="flex gap-2 w-full max-w-xs mb-4">
            <input
              type="text"
              placeholder="Enter Room ID"
              value={roomId}
              onChange={(e) => setRoomId(e.target.value.toUpperCase())}
              className="flex-1 px-4 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-center uppercase"
              maxLength={6}
            />
            <button
              onClick={joinStream}
              disabled={!roomId || modelLoading}
              className={cn(
                "px-4 py-2.5 bg-blue-600 text-white rounded-xl font-medium transition-colors hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2",
              )}
            >
              {modelLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Join'}
            </button>
          </div>

          {onClose && (
            <button
              onClick={onClose}
              className="mb-4 text-sm text-slate-500 hover:text-slate-700 underline"
            >
              Cancel
            </button>
          )}

          {error && (
            <div className="flex items-center gap-2 text-red-600 bg-red-50 px-4 py-2 rounded-lg text-sm">
              <AlertCircle className="w-4 h-4" />
              {error}
            </div>
          )}

          <div className="mt-8 text-xs text-slate-400">
            {modelLoading ? 'Loading AI Model...' : 'AI Model Ready'}
          </div>
        </div>
      ) : (
        <div className="relative h-full bg-black rounded-xl overflow-hidden group">
          {/* Video Feed */}
          <video
            ref={videoRef}
            className="w-full h-full object-contain"
            playsInline
            muted
          />
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full object-contain pointer-events-none"
          />

          {/* Overlays */}
          <div className="absolute top-4 left-4 flex gap-2">
            <div className="px-2 py-1 bg-black/50 backdrop-blur-md rounded-lg text-white text-xs font-medium flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              LIVE
            </div>
            <div className="px-2 py-1 bg-black/50 backdrop-blur-md rounded-lg text-white text-xs font-medium flex items-center gap-1.5">
              <Signal className="w-3 h-3 text-emerald-400" />
              Stable
            </div>
          </div>

          <div className="absolute top-4 right-4 flex gap-2">
            <div className="px-2 py-1 bg-blue-500/80 backdrop-blur-md rounded-lg text-white text-xs font-medium flex items-center gap-1.5">
              <User className="w-3 h-3" />
              {peopleCount} Detected
            </div>
          </div>

          <div className="absolute bottom-4 left-4 right-4 flex justify-between items-center opacity-0 group-hover:opacity-100 transition-opacity">
            <div className="text-white text-xs bg-black/50 px-2 py-1 rounded-lg">
              Room: <span className="font-mono">{roomId}</span>
            </div>
            <div className="flex gap-2">
              <button
                onClick={stopStream}
                className="px-3 py-1.5 bg-red-500 hover:bg-red-600 text-white text-xs font-medium rounded-lg transition-colors"
              >
                Disconnect
              </button>
              {onClose && (
                <button
                  onClick={onClose}
                  className="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-white text-xs font-medium rounded-lg transition-colors"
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
