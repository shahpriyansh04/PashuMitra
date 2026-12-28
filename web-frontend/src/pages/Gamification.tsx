import { ChangeEvent, useEffect, useRef, useState } from 'react';
import { DemoBadge } from '../components/shared/DemoBadge';
import { Notice } from '../components/shared/Notice';
import { Animal, describeDiagnosis, diagnosePhoto, Diagnosis, reportDiagnosis } from '../services/photoApi';
import { errorMessage } from '../services/api';
import { Camera, AlertCircle, ExternalLink } from 'lucide-react';

interface PhotoOptionsProps {
  animal: Animal;
  onAnimalChange: (animal: Animal) => void;
  onUpload: (event: ChangeEvent<HTMLInputElement>) => void;
}

const PhotoOptions = ({ animal, onAnimalChange, onUpload }: PhotoOptionsProps) => (
  <div className="mt-6 flex flex-wrap items-end justify-center gap-4 text-left text-sm text-slate-700">
    <label>
      Photo of
      <select value={animal} onChange={(event) => onAnimalChange(event.target.value as Animal)} className="ml-2 rounded-lg border border-slate-300 px-3 py-2">
        <option value="chicken">Chicken droppings</option>
        <option value="pig">Pig skin</option>
      </select>
    </label>
    <label>
      Or upload a photo
      <input type="file" accept="image/*" onChange={onUpload} className="ml-2" />
    </label>
  </div>
);

const Gamification = () => {
  const [cameraActive, setCameraActive] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [diagnosis, setDiagnosis] = useState<Diagnosis | null>(null);
  const [animal, setAnimal] = useState<Animal>('chicken');
  const [photoUrl, setPhotoUrl] = useState('');
  const [error, setError] = useState('');
  const [reportStatus, setReportStatus] = useState('');
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const analysisResult = diagnosis && describeDiagnosis(diagnosis);

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };

  useEffect(() => stopCamera, []);
  useEffect(() => () => URL.revokeObjectURL(photoUrl), [photoUrl]);

  const handleOpenCamera = async () => {
    setCameraActive(true);
    setError('');
    try {
      streamRef.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) videoRef.current.srcObject = streamRef.current;
    } catch {
      setError('The camera could not be opened. Allow access in your browser, or upload a photo.');
    }
  };

  const analyzePhoto = async (photo: Blob) => {
    stopCamera();
    setPhotoUrl(URL.createObjectURL(photo));
    setDiagnosis(null);
    setReportStatus('');
    setError('');
    setAnalyzing(true);
    try {
      setDiagnosis(await diagnosePhoto(animal, photo));
    } catch (reason) {
      setError(errorMessage(reason, 'The photo could not be analysed.'));
    } finally {
      setAnalyzing(false);
    }
  };

  const takePhoto = () => {
    const video = videoRef.current;
    if (!video?.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d')?.drawImage(video, 0, 0);
    canvas.toBlob((blob) => blob && analyzePhoto(blob), 'image/jpeg', 0.9);
  };

  const uploadPhoto = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setCameraActive(true);
    analyzePhoto(file);
  };

  const closeCamera = () => {
    stopCamera();
    setCameraActive(false);
    setDiagnosis(null);
    setPhotoUrl('');
    setError('');
  };

  const handleReport = async () => {
    if (!diagnosis) return;
    try {
      await reportDiagnosis(diagnosis);
      setReportStatus('Saved to your disease concerns. Contact a vet from the Vet page.');
    } catch (reason) {
      setError(errorMessage(reason, 'The report could not be saved.'));
    }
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
              <PhotoOptions animal={animal} onAnimalChange={setAnimal} onUpload={uploadPhoto} />
            </div>
          )}

          {cameraActive && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <div className="bg-slate-900 rounded-lg aspect-video flex items-center justify-center relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-br from-slate-800 to-slate-900"></div>
                  {photoUrl ? (
                    <img src={photoUrl} alt="Your photo" className="relative z-10 h-full w-full object-contain" />
                  ) : (
                    <video ref={videoRef} autoPlay playsInline muted aria-label="Camera view" className="relative z-10 h-full w-full object-contain" />
                  )}
                  {analyzing && (
                    <p role="status" className="absolute z-20 rounded-lg bg-black/70 px-4 py-2 text-lg text-green-400">Analyzing...</p>
                  )}
                  {!photoUrl && (
                    <button onClick={takePhoto} className="absolute bottom-4 left-1/2 z-20 -translate-x-1/2 rounded-lg bg-white px-6 py-3 font-medium text-slate-800">
                      Take photo
                    </button>
                  )}

                  <div className="absolute top-4 left-4 z-20 flex items-center space-x-2">
                    <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                    <span className="text-white text-sm font-medium">{photoUrl ? 'Photo' : 'Live'}</span>
                  </div>

                  <div className="absolute top-4 right-4 z-20">
                    <button
                      onClick={closeCamera}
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

                  {error && <Notice>{error}</Notice>}
                  {!analysisResult && !analyzing && !error && (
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
                      {analysisResult.demo && <DemoBadge>Sample result: your photo was not analysed. The trained model is not installed.</DemoBadge>}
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

                      {analysisResult.demo && <p className="text-sm text-slate-600">A sample result cannot be saved as a report.</p>}
                      {reportStatus && <p role="status" className="text-sm text-emerald-700">{reportStatus}</p>}
                      <button
                        onClick={handleReport}
                        disabled={analysisResult.demo || Boolean(reportStatus)}
                        className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium disabled:opacity-50"
                      >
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
