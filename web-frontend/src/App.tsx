import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Logs from './pages/Logs';
import AIAssistant from './pages/AIAssistant';
import Community from './pages/Community';
import AIVet from './pages/AIVet';
import Education from './pages/Education';
import Gamification from './pages/Gamification';
import GovernmentSchemes from './pages/GovernmentSchemes';
import SchemeDetail from './pages/SchemeDetail';
import VideoConference from './pages/VideoConference';
import QRScan from './pages/QRScan';
import ExpertSystem from './pages/ExpertSystem';
import RiskAnalysis from './pages/RiskAnalysis';
import Settings from './pages/Settings';
import { useEffect } from 'react';

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated, isInitializing } = useAuth();

  // Wait for auth state to load from localStorage before checking
  if (isInitializing) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />;
};

const AppContent = () => {
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    // Prevent multiple initializations
    if ((window as any).googleTranslateInitialized) {
      return;
    }

    // Create hidden container once
    let hiddenContainer = document.getElementById('google_translate_element');
    if (!hiddenContainer) {
      hiddenContainer = document.createElement('div');
      hiddenContainer.id = 'google_translate_element';
      hiddenContainer.style.display = 'none';
      document.body.appendChild(hiddenContainer);
    }

    // Add styles once (check if already added)
    if (!document.getElementById('google-translate-hide-styles')) {
      const style = document.createElement('style');
      style.id = 'google-translate-hide-styles';
      style.textContent = `
        .goog-te-banner-frame,
        .goog-te-gadget,
        .goog-te-gadget-simple,
        .skiptranslate {
          display: none !important;
        }
        body {
          top: 0 !important;
        }
        .goog-te-banner-frame.skiptranslate {
          display: none !important;
        }
        .goog-te-gadget-icon {
          display: none !important;
        }
        #google_translate_element {
          display: none !important;
        }
      `;
      document.head.appendChild(style);
    }

    // Define the callback function for Google Translate (only once)
    if (!(window as any).googleTranslateElementInit) {
      (window as any).googleTranslateElementInit = () => {
        // Only initialize if not already initialized
        if (!(window as any).googleTranslateInstance) {
          try {
            (window as any).googleTranslateInstance = new (window as any).google.translate.TranslateElement(
              {
                pageLanguage: 'en',
                includedLanguages: 'en,hi,te,ta,kn,ml,gu,pa,bn,mr,or,as',
                layout: (window as any).google.translate.TranslateElement.InlineLayout.SIMPLE,
                autoDisplay: false,
              },
              'google_translate_element'
            );
          } catch (error) {
            console.error('Error initializing Google Translate:', error);
          }
        }
      };
    }

    // Check if script is already loaded
    if (!document.querySelector('script[src*="translate.google.com"]')) {
      const script = document.createElement('script');
      script.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
      script.async = true;
      document.body.appendChild(script);
      (window as any).googleTranslateInitialized = true;
    }

    // Cleanup function
    return () => {
      // Don't remove script or container on unmount to prevent re-initialization issues
      // The script and container can persist across route changes
    };
  }, [])

  return (
    <Routes>
      <Route path="/" element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <Landing />} />
      <Route path="/login" element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <Login />} />
      <Route path="/register" element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <Register />} />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Layout>
              <Dashboard />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/logs"
        element={
          <ProtectedRoute>
            <Layout>
              <Logs />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/ai-assistant"
        element={
          <ProtectedRoute>
            <Layout>
              <AIAssistant />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/community"
        element={
          <ProtectedRoute>
            <Layout>
              <Community />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/ai-vet"
        element={
          <ProtectedRoute>
            <Layout>
              <AIVet />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/education"
        element={
          <ProtectedRoute>
            <Layout>
              <Education />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/gamification"
        element={
          <ProtectedRoute>
            <Layout>
              <Gamification />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/schemes"
        element={
          <ProtectedRoute>
            <Layout>
              <GovernmentSchemes />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/schemes/:slug"
        element={
          <ProtectedRoute>
            <Layout>
              <SchemeDetail />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/expert-system"
        element={
          <ProtectedRoute>
            <Layout>
              <ExpertSystem />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/risk-analysis"
        element={
          <ProtectedRoute>
            <Layout>
              <RiskAnalysis />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/settings"
        element={
          <ProtectedRoute>
            <Layout>
              <Settings />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/video-conference"
        element={
          <ProtectedRoute>
            <VideoConference />
          </ProtectedRoute>
        }
      />
      <Route
        path="/qr-scan"
        element={<QRScan />}
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppContent />
      </Router>
    </AuthProvider>
  );
}

export default App;
