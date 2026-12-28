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
    <main className="flex min-h-screen flex-col bg-white px-4 text-ink sm:px-6 lg:h-screen lg:px-9">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b-[1.5px] border-ink py-4">
        <h1 className="font-display text-[28px] font-medium leading-tight">Vet video call</h1>
        <DemoBadge>Demo: no video service is set up, so no vet can join</DemoBadge>
      </div>
      {error && <div className="pt-4"><Notice>{error}</Notice></div>}
      <div className="grid min-h-0 flex-1 gap-5 py-5 md:grid-cols-2">
        <figure className="flex min-h-[15rem] flex-col border border-rule">
          <video ref={videoRef} autoPlay playsInline muted className="min-h-0 w-full flex-1 bg-ink object-cover" />
          <figcaption className="border-t border-rule px-3 py-2">You</figcaption>
        </figure>
        <div className="flex min-h-[15rem] items-center justify-center border border-rule bg-[#F2F3F4] p-6 text-center text-stone">
          The vet appears here once a 100ms room is set up
        </div>
      </div>
      <div className="flex flex-wrap justify-center gap-3 border-t border-rule py-4">
        <button onClick={() => { toggle('audio', !isMuted); setIsMuted(!isMuted); }} aria-pressed={isMuted} className="btn-outline">
          {isMuted ? 'Unmute' : 'Mute'}
        </button>
        <button onClick={() => { toggle('video', !isCameraOff); setIsCameraOff(!isCameraOff); }} aria-pressed={isCameraOff} className="btn-outline">
          {isCameraOff ? 'Turn camera on' : 'Turn camera off'}
        </button>
        <button onClick={onLeave} className="btn-primary">Leave call</button>
      </div>
    </main>
  );
};
