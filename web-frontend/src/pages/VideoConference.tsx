import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import { DemoVideoCall } from '../components/shared/DemoVideoCall';

// The call kit is large, so it is loaded only for a real call
const VetCall = lazy(() => import('../components/VetCall'));

const VideoConference = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Read code directly from URL (most reliable method)
    const urlParams = new URLSearchParams(window.location.search);
    const codeFromUrl = urlParams.get('code');

    // Also try React Router's searchParams
    const codeFromRouter = searchParams.get('code');

    // Use whichever one is available
    const code = codeFromUrl || codeFromRouter;


    if (code) {
      setRoomCode(code);
      setIsLoading(false);
    } else {
      // No code found - redirect after a delay
      setIsLoading(false);
      const timer = setTimeout(() => {
        navigate('/dashboard', { replace: true });
      }, 2000);

      return () => clearTimeout(timer);
    }
  }, [searchParams, navigate]);

  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading video conference...</p>
        </div>
      </div>
    );
  }

  if (!roomCode) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <p className="text-red-600 mb-4">No room code provided</p>
          <p className="text-slate-400 text-sm">Redirecting to dashboard...</p>
        </div>
      </div>
    );
  }

  if (roomCode === 'demo') return <DemoVideoCall onLeave={() => navigate('/dashboard')} />;

  return (
    <div className="h-screen w-screen flex flex-col items-center justify-center">
      <Suspense fallback={<p className="text-slate-600">Loading video conference...</p>}>
        <VetCall roomCode={roomCode} onLeave={() => navigate('/dashboard')} />
      </Suspense>
    </div>
  );
};

export default VideoConference;
