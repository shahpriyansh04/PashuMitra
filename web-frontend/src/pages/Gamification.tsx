import { ChangeEvent, useEffect, useRef, useState } from 'react';
import { DemoBadge } from '../components/shared/DemoBadge';
import { Loading } from '../components/shared/Loading';
import { PageHead } from '../components/shared/PageHead';
import { Notice } from '../components/shared/Notice';
import { Animal, describeDiagnosis, diagnosePhoto, Diagnosis, reportDiagnosis } from '../services/photoApi';
import { errorMessage } from '../services/api';
import { Camera, ExternalLink } from 'lucide-react';

interface PhotoOptionsProps {
  animal: Animal;
  onAnimalChange: (animal: Animal) => void;
  onUpload: (event: ChangeEvent<HTMLInputElement>) => void;
}

const PhotoOptions = ({ animal, onAnimalChange, onUpload }: PhotoOptionsProps) => (
  <div className="mt-6 grid gap-5 border-t border-rule pt-5 sm:grid-cols-2">
    <label>
      <span className="field-label">Photo of</span>
      <select value={animal} onChange={(event) => onAnimalChange(event.target.value as Animal)} className="field">
        <option value="chicken">Chicken droppings</option>
        <option value="pig">Pig skin</option>
      </select>
    </label>
    <label>
      <span className="field-label">Or upload a photo</span>
      <input type="file" accept="image/*" onChange={onUpload} className="field file-field" />
    </label>
  </div>
);

const HOW_IT_WORKS = [
  'Real-time video analysis using computer vision',
  'Detection of visual symptoms like discoloration, swelling',
  'Behavioral analysis for lethargy or distress signs',
  'Instant recommendations based on detected conditions',
  'Integration with vet consultation for confirmation',
];
const VR_FEATURES = [
  'Virtual farm environment for hands-on practice',
  'Interactive biosecurity protocol training',
  'Simulated disease outbreak scenarios',
  'Vaccination technique demonstrations',
  'Multiplayer learning with other farmers',
];

const PlainList = ({ title, items }: { title: string; items: string[] }) => (
  <section>
    <h3 className="section-title mb-2">{title}</h3>
    <ul>
      {items.map((item) => <li key={item} className="border-t border-rule py-2">{item}</li>)}
    </ul>
  </section>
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
    <div>
      <PageHead title="AR & Immersive Learning" note="Advanced disease detection and virtual reality training" />

      <section className="pt-6">
        <h2 className="section-title">AR Disease Detection</h2>
        <p className="mt-0.5 text-stone">Use your camera to scan animals for signs of disease</p>

        {!cameraActive ? (
          <div className="mt-5 grid border border-ink lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
            <div className="flex min-h-[13rem] items-center justify-center bg-[#F2F3F4] text-stone">
              <Camera className="h-16 w-16" strokeWidth={1} aria-hidden />
            </div>
            <div className="p-5 sm:p-8">
              <h3 className="font-display text-[26px] font-medium leading-tight">AR Disease Inspection</h3>
              <p className="mb-5 mt-2 max-w-[60ch] leading-relaxed">
                Activate your camera to scan chickens, pigs, or other livestock for visible signs
                of disease. Our AI will analyze the video feed in real-time and provide detailed
                health insights.
              </p>
              <button onClick={handleOpenCamera} className="btn-primary min-h-[48px] text-[17px]">Open Camera</button>
              <PhotoOptions animal={animal} onAnimalChange={setAnimal} onUpload={uploadPhoto} />
            </div>
          </div>
        ) : (
          <div className="mt-5 grid border border-ink lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
            <div className="flex flex-col">
              <div className="flex items-center justify-between gap-3 border-b border-rule px-4 py-2">
                <span className="font-semibold">{photoUrl ? 'Photo' : 'Live'}</span>
                <button onClick={closeCamera} className="btn-outline">Close Camera</button>
              </div>
              <div className="relative flex aspect-[4/3] items-center justify-center bg-ink sm:aspect-video lg:aspect-auto lg:min-h-[26rem] lg:flex-1">
                {photoUrl ? (
                  <img src={photoUrl} alt="Your photo" className="absolute inset-0 h-full w-full object-contain" />
                ) : (
                  <video ref={videoRef} autoPlay playsInline muted aria-label="Camera view" className="absolute inset-0 h-full w-full object-contain" />
                )}
                {analyzing && <p role="status" className="relative bg-white px-4 py-2 font-medium">Analyzing...</p>}
                {!photoUrl && (
                  <button onClick={takePhoto} className="btn-outline absolute bottom-4 left-1/2 min-h-[48px] -translate-x-1/2">Take photo</button>
                )}
              </div>
            </div>

            <section className="border-rule p-5 max-lg:border-t lg:border-l">
              <h3 className="section-title mb-3">Analysis Panel</h3>
              {error && <Notice>{error}</Notice>}
              {!analysisResult && !analyzing && !error && (
                <p className="leading-normal text-stone">Point your camera at an animal to begin real-time health analysis</p>
              )}
              {analyzing && <Loading>Analyzing...</Loading>}

              {analysisResult && (
                <div className="space-y-5">
                  {analysisResult.demo && <DemoBadge>Sample result: your photo was not analysed. The trained model is not installed.</DemoBadge>}
                  <div>
                    <p className="flex flex-wrap justify-between gap-x-4 text-stone">
                      <span>Disease Detected</span>
                      <span>{analysisResult.confidence}% confidence</span>
                    </p>
                    <p className="font-display text-[26px] font-medium leading-tight text-brick">{analysisResult.disease}</p>
                  </div>

                  <div>
                    <h4 className="mb-1 font-semibold">Symptoms Observed</h4>
                    <ul>
                      {analysisResult.symptoms.map((symptom: string) => <li key={symptom} className="border-t border-rule py-1.5 leading-snug">{symptom}</li>)}
                    </ul>
                  </div>

                  <div>
                    <h4 className="mb-1 font-semibold">Recommended Actions</h4>
                    <ol>
                      {analysisResult.recommendations.map((rec: string, idx: number) => (
                        <li key={rec} className="flex gap-3 border-t border-rule py-1.5 leading-snug">
                          <span className="font-display">{idx + 1}</span><span>{rec}</span>
                        </li>
                      ))}
                    </ol>
                  </div>

                  {analysisResult.demo && <p className="text-stone">A sample result cannot be saved as a report.</p>}
                  {reportStatus && <p role="status" className="font-medium text-leaf">{reportStatus}</p>}
                  <button onClick={handleReport} disabled={analysisResult.demo || Boolean(reportStatus)} className="btn-primary w-full">
                    Save Report & Notify Vet
                  </button>
                </div>
              )}
            </section>
          </div>
        )}
      </section>

      <section className="mt-10 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 bg-brick-wash px-5 py-6 sm:px-8">
        <div>
          <h2 className="font-display text-2xl font-medium">Immersive VR Experience</h2>
          <p className="mt-0.5">Learn biosecurity practices in a virtual farm environment</p>
        </div>
        <button onClick={handleFrameVR} className="btn-outline">
          Launch Metaverse <ExternalLink className="h-[18px] w-[18px]" aria-hidden />
        </button>
      </section>

      <div className="mt-10 grid gap-x-12 gap-y-8 md:grid-cols-2">
        <PlainList title="How AR Detection Works" items={HOW_IT_WORKS} />
        <PlainList title="Immersive VR Training Features" items={VR_FEATURES} />
      </div>
    </div>
  );
};

export default Gamification;
