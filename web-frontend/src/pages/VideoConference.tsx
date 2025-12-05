import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { HMSPrebuilt } from '@100mslive/roomkit-react';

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

    console.log('VideoConference - Full URL:', window.location.href);
    console.log('VideoConference - Code from URL:', codeFromUrl);
    console.log('VideoConference - Code from Router:', codeFromRouter);
    console.log('VideoConference - Final code:', code);

    if (code) {
      setRoomCode(code);
      setIsLoading(false);
    } else {
      // No code found - redirect after a delay
      console.log('VideoConference - No room code found');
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

  return (
    <div className="h-screen w-screen flex flex-col items-center justify-center">
      <HMSPrebuilt
        roomCode={roomCode}
        onLeave={() => {
          console.log('Leaving room');
          navigate('/dashboard');
        }}
      />
    </div>
  );
};

export default VideoConference;
