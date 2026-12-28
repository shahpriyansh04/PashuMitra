import { useEffect, useRef, useState } from 'react';
import { DemoBadge } from './DemoBadge';
import { Notice } from './Notice';

/** The call screen without a video provider: your own camera, nobody on the other side. */
export const DemoVideoCall = ({ onLeave }: { onLeave: () => void }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    const stop = (stream: MediaStream | null) => stream?.getTracks().forEach((track) => track.stop());
    if (!navigator.mediaDevices) {
      setError('Camera access needs a secure (https) page.');
      return;
    }
    navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      .then((stream) => {
        if (cancelled) return stop(stream);
        streamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
      })
      .catch(() => setError('The camera or microphone could not be opened. Allow access in your browser and reload.'));
    return () => {
      cancelled = true;
      stop(streamRef.current);
    };
  }, []);

  const toggle = (kind: 'audio' | 'video', off: boolean) => {
    streamRef.current?.getTracks().filter((track) => track.kind === kind).forEach((track) => { track.enabled = !off; });
  };

  return (
    <main className="flex h-screen w-screen flex-col gap-4 bg-slate-900 p-6 text-white">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-semibold">Vet video call</h1>
        <DemoBadge>Demo: no video service is set up, so no vet can join</DemoBadge>
      </div>
      {error && <Notice>{error}</Notice>}
      <div className="grid min-h-0 flex-1 gap-4 md:grid-cols-2">
        <div className="relative overflow-hidden rounded-xl bg-slate-800">
          <video ref={videoRef} autoPlay playsInline muted className="h-full w-full object-cover" />
          <p className="absolute bottom-2 left-2 rounded bg-black/60 px-2 py-1 text-sm">You</p>
        </div>
        <div className="flex items-center justify-center rounded-xl bg-slate-800 p-6 text-center text-slate-300">
          The vet appears here once a 100ms room is set up
        </div>
      </div>
      <div className="flex justify-center gap-3">
        <button onClick={() => { toggle('audio', !isMuted); setIsMuted(!isMuted); }} aria-pressed={isMuted} className="rounded-lg bg-slate-700 px-5 py-3">
          {isMuted ? 'Unmute' : 'Mute'}
        </button>
        <button onClick={() => { toggle('video', !isCameraOff); setIsCameraOff(!isCameraOff); }} aria-pressed={isCameraOff} className="rounded-lg bg-slate-700 px-5 py-3">
          {isCameraOff ? 'Turn camera on' : 'Turn camera off'}
        </button>
        <button onClick={onLeave} className="rounded-lg bg-red-600 px-5 py-3 font-semibold">Leave call</button>
      </div>
    </main>
  );
};
