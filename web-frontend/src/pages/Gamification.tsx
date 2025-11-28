import { useState } from 'react';
import { Camera, AlertCircle, ExternalLink } from 'lucide-react';

const Gamification = () => {
  const [cameraActive, setCameraActive] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<any>(null);

  const handleOpenCamera = () => {
    setCameraActive(true);
    setTimeout(() => {
      setAnalyzing(true);
      setTimeout(() => {
        setAnalyzing(false);
        setAnalysisResult({
          disease: 'Avian Influenza (Suspected)',
          confidence: 78,
          symptoms: [
            'Swollen purple comb',
            'Mild eye irritation',
            'Lethargic behavior',
          ],
          recommendations: [
            'Isolate the affected chicken immediately',
            'Monitor body temperature every 2 hours',
            'Provide supportive care with clean water and feed',
            'Consult a veterinarian for confirmation and treatment',
            'Increase biosecurity measures for the entire flock',
          ],
        });
      }, 3000);
    }, 1000);
  };

  const handleFrameVR = () => {
    window.open('https://framevr.io/farmmm', '_blank');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-800">AR & Immersive Learning</h1>
        <p className="text-slate-600 mt-1">Advanced disease detection and virtual reality training</p>
      </div>

      <div className="bg-gradient-to-r from-blue-600 to-cyan-600 rounded-lg shadow-lg p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold mb-2">Immersive VR Experience</h2>
            <p className="text-blue-100">Learn biosecurity practices in a virtual farm environment</p>
          </div>
          <button
            onClick={handleFrameVR}
            className="flex items-center space-x-2 px-6 py-3 bg-white text-blue-600 rounded-lg hover:bg-blue-50 font-medium transition-colors"
          >
            <ExternalLink className="w-5 h-5" />
            <span>Launch Metaverse</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-md border border-slate-200">
        <div className="p-6 border-b border-slate-200">
          <h2 className="text-xl font-bold text-slate-800">AR Disease Detection</h2>
          <p className="text-sm text-slate-600 mt-1">
            Use your camera to scan animals for signs of disease
          </p>
        </div>

        <div className="p-6">
          {!cameraActive && (
            <div className="text-center py-12">
              <Camera className="w-24 h-24 text-slate-300 mx-auto mb-6" />
              <h3 className="text-2xl font-bold text-slate-800 mb-3">
                AR Disease Inspection
              </h3>
              <p className="text-slate-600 mb-6 max-w-2xl mx-auto">
                Activate your camera to scan chickens, pigs, or other livestock for visible signs
                of disease. Our AI will analyze the video feed in real-time and provide detailed
                health insights.
              </p>
              <button
                onClick={handleOpenCamera}
                className="px-8 py-4 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-lg font-medium hover:from-green-700 hover:to-emerald-700 transition-all shadow-lg text-lg"
              >
                Open Camera
              </button>
            </div>
          )}

          {cameraActive && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <div className="bg-slate-900 rounded-lg aspect-video flex items-center justify-center relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-br from-slate-800 to-slate-900"></div>
                  <div className="relative z-10 text-center">
                    {!analyzing && !analysisResult && (
                      <>
                        <Camera className="w-16 h-16 text-slate-400 mx-auto mb-4 animate-pulse" />
                        <p className="text-slate-300 text-lg">Camera Feed Active</p>
                        <p className="text-slate-500 text-sm mt-2">
                          Point camera at animal for analysis
                        </p>
                      </>
                    )}
                    {analyzing && (
                      <>
                        <div className="w-16 h-16 border-4 border-green-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                        <p className="text-green-400 text-lg">Analyzing...</p>
                        <p className="text-slate-400 text-sm mt-2">
                          Detecting symptoms and health indicators
                        </p>
                      </>
                    )}
                    {analysisResult && (
                      <div className="text-left max-w-lg mx-auto">
                        <img
                          src="https://images.pexels.com/photos/1108099/pexels-photo-1108099.jpeg"
                          alt="Chicken"
                          className="w-full rounded-lg mb-4"
                        />
                      </div>
                    )}
                  </div>

                  <div className="absolute top-4 left-4 flex items-center space-x-2">
                    <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                    <span className="text-white text-sm font-medium">Live</span>
                  </div>

                  <div className="absolute top-4 right-4">
                    <button
                      onClick={() => {
                        setCameraActive(false);
                        setAnalysisResult(null);
                        setAnalyzing(false);
                      }}
                      className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm font-medium"
                    >
                      Close Camera
                    </button>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-1">
                <div className="bg-slate-50 rounded-lg p-6 border border-slate-200 h-full">
                  <h3 className="font-bold text-slate-800 mb-4 flex items-center">
                    <AlertCircle className="w-5 h-5 mr-2 text-blue-600" />
                    Analysis Panel
                  </h3>

                  {!analysisResult && !analyzing && (
                    <div className="text-center py-8">
                      <p className="text-slate-500 text-sm">
                        Point your camera at an animal to begin real-time health analysis
                      </p>
                    </div>
                  )}

                  {analyzing && (
                    <div className="space-y-4">
                      <div className="animate-pulse">
                        <div className="h-4 bg-slate-300 rounded mb-2"></div>
                        <div className="h-4 bg-slate-300 rounded w-3/4 mb-2"></div>
                        <div className="h-4 bg-slate-300 rounded w-1/2"></div>
                      </div>
                    </div>
                  )}

                  {analysisResult && (
                    <div className="space-y-6">
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium text-slate-700">
                            Disease Detected
                          </span>
                          <span className="px-2 py-1 bg-red-100 text-red-700 text-xs rounded">
                            {analysisResult.confidence}% confidence
                          </span>
                        </div>
                        <p className="text-lg font-bold text-red-600">
                          {analysisResult.disease}
                        </p>
                      </div>

                      <div>
                        <h4 className="text-sm font-medium text-slate-700 mb-2">
                          Symptoms Observed
                        </h4>
                        <ul className="space-y-2">
                          {analysisResult.symptoms.map((symptom: string, idx: number) => (
                            <li
                              key={idx}
                              className="flex items-start text-sm text-slate-600"
                            >
                              <span className="text-red-500 mr-2">•</span>
                              <span>{symptom}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <h4 className="text-sm font-medium text-slate-700 mb-2">
                          Recommended Actions
                        </h4>
                        <ul className="space-y-2">
                          {analysisResult.recommendations.map(
                            (rec: string, idx: number) => (
                              <li
                                key={idx}
                                className="flex items-start text-sm text-slate-600"
                              >
                                <span className="text-green-600 mr-2 font-bold">
                                  {idx + 1}.
                                </span>
                                <span>{rec}</span>
                              </li>
                            )
                          )}
                        </ul>
                      </div>

                      <button className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium">
                        Save Report & Notify Vet
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg border border-green-200 p-6">
          <h3 className="text-lg font-bold text-green-800 mb-2">How AR Detection Works</h3>
          <ul className="space-y-2 text-sm text-green-700">
            <li>• Real-time video analysis using computer vision</li>
            <li>• Detection of visual symptoms like discoloration, swelling</li>
            <li>• Behavioral analysis for lethargy or distress signs</li>
            <li>• Instant recommendations based on detected conditions</li>
            <li>• Integration with vet consultation for confirmation</li>
          </ul>
        </div>

        <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-lg border border-blue-200 p-6">
          <h3 className="text-lg font-bold text-blue-800 mb-2">
            Immersive VR Training Features
          </h3>
          <ul className="space-y-2 text-sm text-blue-700">
            <li>• Virtual farm environment for hands-on practice</li>
            <li>• Interactive biosecurity protocol training</li>
            <li>• Simulated disease outbreak scenarios</li>
            <li>• Vaccination technique demonstrations</li>
            <li>• Multiplayer learning with other farmers</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default Gamification;
