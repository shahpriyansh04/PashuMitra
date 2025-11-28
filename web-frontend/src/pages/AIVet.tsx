import { useEffect, useState } from 'react';
import { Stethoscope, Mic, MicOff, Video, VideoOff, Heart, Shield, Clock, MessageCircle, Star, Sparkles } from 'lucide-react';

const AIVet = () => {
  const [isAvatarVisible, setIsAvatarVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isMicEnabled, setIsMicEnabled] = useState(true);
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [isScriptLoaded, setIsScriptLoaded] = useState(false);

  const loadHeyGenScript = () => {
    // Only load the script when needed
    if (isScriptLoaded) return;
    
    const script = document.createElement('script');
    script.innerHTML = `
      !function (window) {
        const host="https://labs.heygen.com",
        url=host+"/guest/streaming-embed?share=eyJxdWFsaXR5IjoiaGlnaCIsImF2YXRhck5hbWUiOiJEZXh0ZXJfRG9jdG9yX1NpdHRpbmcyX3B1%0D%0AYmxpYyIsInByZXZpZXdJbWciOiJodHRwczovL2ZpbGVzMi5oZXlnZW4uYWkvYXZhdGFyL3YzL2Y4%0D%0AM2ZmZmM0NWZhYTQzNjhiNmRiOTU5N2U2YjMyM2NhXzQ1NTkwL3ByZXZpZXdfdGFsa18zLndlYnAi%0D%0ALCJuZWVkUmVtb3ZlQmFja2dyb3VuZCI6ZmFsc2UsImtub3dsZWRnZUJhc2VJZCI6IjE0YTUyZjI2%0D%0AODQzMjRhNmM5ZTc0NTFhNTA1YWNjNmFmIiwidXNlcm5hbWUiOiIyYjVhYWJkODQ2MjE0ZDUzOWQ2%0D%0AOGY4ZjYwMWQ4OTUwNyJ9&inIFrame=1", 
        clientWidth = document.body.clientWidth, 
        wrapDiv = document.createElement("div"); 
        wrapDiv.id = "heygen-streaming-embed"; 
        const container = document.createElement("div"); 
        container.id = "heygen-streaming-container"; 
        const stylesheet = document.createElement("style"); 
        stylesheet.innerHTML = \`
          #heygen-streaming-embed {
            z-index: 9999;
            position: fixed;
            top: 0;
            left: 0;
            width: 100vw;
            height: 100vh;
            border: none;
            border-radius: 0;
            box-shadow: none;
            transition: all linear 0.1s;
            overflow: hidden;
            opacity: 0;
            visibility: hidden;
          }
          #heygen-streaming-embed.show {
            opacity: 1;
            visibility: visible;
          }
          #heygen-streaming-embed.expand {
            opacity: 1;
            visibility: visible;
          }
          #heygen-streaming-container {
            width: 100%;
            height: 100%;
          }
          #heygen-streaming-container iframe {
            width: 100%;
            height: 100%;
            border: 0;
          }
        \`; 
        const iframe = document.createElement("iframe"); 
        iframe.allowFullscreen = false;
        iframe.title = "AI Veterinarian Avatar"; 
        iframe.role = "dialog"; 
        iframe.allow = "microphone"; 
        iframe.src = url; 
        let visible = false, initial = false; 
        window.addEventListener("message", (e => { 
          e.origin === host && e.data && e.data.type && "streaming-embed" === e.data.type && (
            "init" === e.data.action ? (
              initial = true
              // Don't auto-show, wait for manual trigger
            ) : "show" === e.data.action ? (
              visible = true, 
              wrapDiv.classList.toggle("expand", visible)
            ) : "hide" === e.data.action && (
              visible = false, 
              wrapDiv.classList.toggle("expand", visible)
            )
          ) 
        })); 
        container.appendChild(iframe); 
        wrapDiv.appendChild(stylesheet); 
        wrapDiv.appendChild(container); 
        document.body.appendChild(wrapDiv);
      }(globalThis);
    `;
    document.head.appendChild(script);
    setIsScriptLoaded(true);
  };

  useEffect(() => {
    return () => {
      // Cleanup: Remove the HeyGen embed when component unmounts
      const heygenEmbed = document.getElementById('heygen-streaming-embed');
      if (heygenEmbed) {
        heygenEmbed.remove();
      }
    };
  }, []);

  const startConsultation = () => {
    setIsLoading(true);
    setLoadingProgress(0);
    
    // Load the HeyGen script only when consultation starts
    loadHeyGenScript();
    
    // Simulate loading progress
    const progressInterval = setInterval(() => {
      setLoadingProgress(prev => {
        if (prev >= 100) {
          clearInterval(progressInterval);
          return 100;
        }
        return prev + 33.33; // Complete in 3 steps over 3 seconds
      });
    }, 1000);

    // After 3 seconds, show the avatar
    setTimeout(() => {
      setIsLoading(false);
      setIsAvatarVisible(true);
      
      // Trigger the HeyGen avatar to show
      const heygenEmbed = document.getElementById('heygen-streaming-embed');
      if (heygenEmbed) {
        heygenEmbed.classList.add('show', 'expand');
      }
    }, 3000);
  };

  const endConsultation = () => {
    setIsAvatarVisible(false);
    // Hide the HeyGen avatar
    const heygenEmbed = document.getElementById('heygen-streaming-embed');
    if (heygenEmbed) {
      heygenEmbed.classList.remove('show', 'expand');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-cyan-50 flex items-center justify-center">
        <div className="max-w-md mx-auto text-center p-8">
          <div className="relative mb-8">
            <div className="w-32 h-32 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
              <Sparkles className="w-16 h-16 text-white" />
            </div>
            <div className="absolute -top-2 -right-2 w-8 h-8 bg-green-400 rounded-full flex items-center justify-center animate-bounce">
              <Heart className="w-4 h-4 text-white" />
            </div>
          </div>
          
          <h2 className="text-2xl font-bold text-slate-800 mb-4">Initializing AI Veterinarian</h2>
          <p className="text-slate-600 mb-6">Connecting you to your personal livestock health expert...</p>
          
          <div className="w-full bg-gray-200 rounded-full h-3 mb-4 overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full transition-all duration-1000 ease-out"
              style={{ width: `${loadingProgress}%` }}
            ></div>
          </div>
          
          <div className="flex justify-center space-x-4 text-sm text-slate-500">
            <div className={`flex items-center space-x-2 ${loadingProgress >= 33.33 ? 'text-green-600' : ''}`}>
              <div className={`w-2 h-2 rounded-full ${loadingProgress >= 33.33 ? 'bg-green-500' : 'bg-gray-300'}`}></div>
              <span>Loading Avatar</span>
            </div>
            <div className={`flex items-center space-x-2 ${loadingProgress >= 66.66 ? 'text-green-600' : ''}`}>
              <div className={`w-2 h-2 rounded-full ${loadingProgress >= 66.66 ? 'bg-green-500' : 'bg-gray-300'}`}></div>
              <span>Connecting AI</span>
            </div>
            <div className={`flex items-center space-x-2 ${loadingProgress >= 100 ? 'text-green-600' : ''}`}>
              <div className={`w-2 h-2 rounded-full ${loadingProgress >= 100 ? 'bg-green-500' : 'bg-gray-300'}`}></div>
              <span>Ready to Chat</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-cyan-50">
      <div className="container mx-auto px-4 py-8">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent mb-4">
            AI Veterinarian
          </h1>
          <p className="text-xl text-slate-600 max-w-2xl mx-auto">
            Experience the future of livestock healthcare with our advanced 3D AI veterinarian
          </p>
        </div>

        {!isAvatarVisible ? (
          <div className="max-w-6xl mx-auto">
            {/* Hero Section */}
            <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 p-12 mb-12 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-blue-100 to-cyan-100 rounded-full -translate-y-32 translate-x-32 opacity-50"></div>
              <div className="absolute bottom-0 left-0 w-48 h-48 bg-gradient-to-tr from-purple-100 to-pink-100 rounded-full translate-y-24 -translate-x-24 opacity-50"></div>
              
              <div className="relative text-center">
                <div className="relative inline-block mb-8">
                  <div className="w-40 h-40 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-3xl flex items-center justify-center mx-auto transform rotate-3 shadow-2xl">
                    <Stethoscope className="w-20 h-20 text-white" />
                  </div>
                  <div className="absolute -top-3 -right-3 w-12 h-12 bg-green-400 rounded-full flex items-center justify-center animate-bounce shadow-lg">
                    <Star className="w-6 h-6 text-white" />
                  </div>
                </div>
                
                <h2 className="text-4xl font-bold text-slate-800 mb-6">
                  Meet Your AI Veterinarian
                </h2>
                <p className="text-xl text-slate-600 mb-10 max-w-3xl mx-auto leading-relaxed">
                  Revolutionary 3D AI technology brings expert veterinary care directly to your farm. 
                  Get instant diagnoses, treatment plans, and health guidance for your livestock.
                </p>
                
                <button
                  onClick={startConsultation}
                  className="group bg-gradient-to-r from-blue-600 to-cyan-600 text-white px-12 py-5 rounded-2xl font-bold text-lg hover:from-blue-700 hover:to-cyan-700 transition-all duration-300 transform hover:scale-105 shadow-2xl hover:shadow-3xl relative overflow-hidden"
                >
                  <span className="relative z-10 flex items-center space-x-3">
                    <MessageCircle className="w-6 h-6" />
                    <span>Start Consultation</span>
                    <Sparkles className="w-5 h-5 group-hover:rotate-12 transition-transform" />
                  </span>
                  <div className="absolute inset-0 bg-white opacity-0 group-hover:opacity-20 transition-opacity"></div>
                </button>
              </div>
            </div>

            {/* Features Grid */}
            <div className="grid md:grid-cols-3 gap-8 mb-12">
              <div className="group bg-white rounded-2xl shadow-xl border border-slate-200 p-8 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2">
                <div className="w-16 h-16 bg-gradient-to-br from-green-400 to-emerald-500 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Heart className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-xl font-bold text-slate-800 mb-4">Instant Diagnosis</h3>
                <p className="text-slate-600 leading-relaxed">
                  Advanced AI analyzes symptoms and provides immediate, accurate diagnoses with personalized treatment recommendations for your livestock.
                </p>
              </div>
              
              <div className="group bg-white rounded-2xl shadow-xl border border-slate-200 p-8 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2">
                <div className="w-16 h-16 bg-gradient-to-br from-blue-400 to-cyan-500 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <MessageCircle className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-xl font-bold text-slate-800 mb-4">Natural Conversation</h3>
                <p className="text-slate-600 leading-relaxed">
                  Speak naturally with our AI veterinarian in multiple languages. No complex interfaces - just natural, human-like conversation.
                </p>
              </div>
              
              <div className="group bg-white rounded-2xl shadow-xl border border-slate-200 p-8 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2">
                <div className="w-16 h-16 bg-gradient-to-br from-purple-400 to-pink-500 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Clock className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-xl font-bold text-slate-800 mb-4">24/7 Availability</h3>
                <p className="text-slate-600 leading-relaxed">
                  Emergency veterinary support whenever you need it. Day or night, our AI veterinarian is always ready to help your animals.
                </p>
              </div>
            </div>

            {/* Additional Benefits */}
            <div className="bg-gradient-to-r from-slate-50 to-blue-50 rounded-2xl border border-slate-200 p-8">
              <div className="text-center mb-8">
                <h3 className="text-2xl font-bold text-slate-800 mb-4">Why Choose AI Veterinarian?</h3>
                <p className="text-slate-600">Experience the most advanced livestock healthcare technology available today</p>
              </div>
              
              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="text-center">
                  <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <Shield className="w-6 h-6 text-green-600" />
                  </div>
                  <h4 className="font-semibold text-slate-800 mb-2">Expert Knowledge</h4>
                  <p className="text-sm text-slate-600">Trained on vast veterinary databases</p>
                </div>
                <div className="text-center">
                  <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <Sparkles className="w-6 h-6 text-blue-600" />
                  </div>
                  <h4 className="font-semibold text-slate-800 mb-2">AI-Powered</h4>
                  <p className="text-sm text-slate-600">Latest machine learning technology</p>
                </div>
                <div className="text-center">
                  <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <Heart className="w-6 h-6 text-purple-600" />
                  </div>
                  <h4 className="font-semibold text-slate-800 mb-2">Compassionate Care</h4>
                  <p className="text-sm text-slate-600">Designed with animal welfare in mind</p>
                </div>
                <div className="text-center">
                  <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <Clock className="w-6 h-6 text-orange-600" />
                  </div>
                  <h4 className="font-semibold text-slate-800 mb-2">Instant Results</h4>
                  <p className="text-sm text-slate-600">No waiting for appointments</p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-2xl border border-slate-200 p-8">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-2xl font-bold text-slate-800">AI Veterinarian Consultation Active</h3>
                <p className="text-slate-600">Your AI veterinarian is ready to help</p>
              </div>
              <div className="flex space-x-4">
                <button
                  onClick={() => setIsMicEnabled(!isMicEnabled)}
                  className={`p-4 rounded-full transition-all transform hover:scale-105 ${
                    isMicEnabled 
                      ? 'bg-green-100 text-green-600 hover:bg-green-200 shadow-lg' 
                      : 'bg-red-100 text-red-600 hover:bg-red-200 shadow-lg'
                  }`}
                >
                  {isMicEnabled ? <Mic className="w-6 h-6" /> : <MicOff className="w-6 h-6" />}
                </button>
                <button
                  onClick={() => setIsVideoEnabled(!isVideoEnabled)}
                  className={`p-4 rounded-full transition-all transform hover:scale-105 ${
                    isVideoEnabled 
                      ? 'bg-green-100 text-green-600 hover:bg-green-200 shadow-lg' 
                      : 'bg-red-100 text-red-600 hover:bg-red-200 shadow-lg'
                  }`}
                >
                  {isVideoEnabled ? <Video className="w-6 h-6" /> : <VideoOff className="w-6 h-6" />}
                </button>
                <button
                  onClick={endConsultation}
                  className="bg-red-600 text-white px-8 py-4 rounded-xl font-semibold hover:bg-red-700 transition-all transform hover:scale-105 shadow-lg"
                >
                  End Consultation
                </button>
              </div>
            </div>
            
            <div className="bg-gradient-to-r from-blue-50 to-cyan-50 rounded-xl border border-blue-200 p-6">
              <div className="flex items-center space-x-4 mb-3">
                <div className="w-4 h-4 bg-green-400 rounded-full animate-pulse"></div>
                <p className="text-blue-800 font-semibold text-lg">AI Veterinarian is ready to help</p>
                <Sparkles className="w-5 h-5 text-blue-600 animate-spin" />
              </div>
              <p className="text-blue-700">
                Speak naturally to describe your livestock's symptoms or health concerns. The AI will provide comprehensive diagnosis and treatment recommendations based on the latest veterinary knowledge.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AIVet;
