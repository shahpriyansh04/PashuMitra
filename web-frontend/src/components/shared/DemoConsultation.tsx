import { FormEvent, useEffect, useState } from 'react';
import { Mic, Stethoscope } from 'lucide-react';
import { useSpeechRecognition } from '../../hooks/useSpeechRecognition';
import { aiApi, currentFarmerId, errorMessage } from '../../services/api';
import { DemoBadge } from './DemoBadge';
import { Notice } from './Notice';
import { VetNotice } from './VetNotice';

interface Turn {
  speaker: 'vet' | 'farmer';
  text: string;
}

const GREETING = 'Hello, I am the PashuMitra AI vet. Tell me what you see: which animals, which signs, and since when.';

/** Text for the voice: no markdown, no list numbers */
const spoken = (text: string) => text.replace(/\*\*/g, '').replace(/^\d+\.\s/gm, '').trim();

function speak(text: string) {
  if (!window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(new SpeechSynthesisUtterance(spoken(text)));
}

/** The AI vet without the HeyGen video avatar: same conversation, answered from the guides. */
export const DemoConsultation = ({ onEnd }: { onEnd: () => void }) => {
  const [turns, setTurns] = useState<Turn[]>([{ speaker: 'vet', text: GREETING }]);
  const [text, setText] = useState('');
  const [isAnswering, setIsAnswering] = useState(false);
  const [error, setError] = useState('');
  const speech = useSpeechRecognition('en-IN', setText, setError);

  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  const ask = async (event: FormEvent) => {
    event.preventDefault();
    const question = text.trim();
    if (!question || isAnswering) return;
    speech.stop();
    setTurns((all) => [...all, { speaker: 'farmer', text: question }]);
    setText('');
    setError('');
    setIsAnswering(true);
    try {
      const { data } = await aiApi.post('/chat', { farmer_id: currentFarmerId(), query: question, language: 'english', route: 'RAG' });
      setTurns((all) => [...all, { speaker: 'vet', text: data.response }]);
      speak(data.response);
    } catch (reason) {
      setError(errorMessage(reason, 'The AI vet could not answer.'));
    } finally {
      setIsAnswering(false);
    }
  };

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="consultation-title" className="fixed inset-0 z-[10000] flex flex-col bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-6 py-4">
        <div className="flex items-center gap-3">
          <Stethoscope className="h-6 w-6 text-emerald-600" aria-hidden />
          <h2 id="consultation-title" className="text-xl font-bold text-slate-800">AI Veterinarian Consultation</h2>
          <DemoBadge>Demo: the talking video avatar needs a HeyGen key</DemoBadge>
        </div>
        <button onClick={onEnd} className="rounded-xl bg-red-600 px-6 py-3 font-semibold text-white">End Consultation</button>
      </div>
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 overflow-hidden p-6">
        <ol aria-live="polite" className="flex-1 space-y-4 overflow-y-auto">
          {turns.map((turn, index) => (
            <li key={index} className={turn.speaker === 'farmer' ? 'text-right' : ''}>
              <p className="text-xs text-slate-400">{turn.speaker === 'farmer' ? 'You' : 'AI vet'}</p>
              <p className={`inline-block max-w-[85%] whitespace-pre-line rounded-lg px-4 py-3 text-left ${turn.speaker === 'farmer' ? 'bg-emerald-600 text-white' : 'bg-white text-slate-800'}`}>
                {turn.text.replace(/\*\*/g, '')}
              </p>
            </li>
          ))}
          {isAnswering && <li className="text-slate-300">Looking through the guides...</li>}
        </ol>
        {error && <Notice>{error}</Notice>}
        <form onSubmit={ask} className="flex gap-2">
          <button
            type="button"
            onClick={() => (speech.isRecording ? speech.stop() : speech.start())}
            aria-label={speech.isRecording ? 'Stop recording' : 'Speak'}
            className={`rounded-lg px-4 text-white ${speech.isRecording ? 'bg-red-600' : 'bg-slate-700'}`}
          >
            <Mic className="h-5 w-5" />
          </button>
          <input
            value={text}
            onChange={(event) => setText(event.target.value)}
            aria-label="Describe the problem"
            placeholder="Describe the problem"
            className="min-w-0 flex-1 rounded-lg px-4 py-3"
          />
          <button type="submit" disabled={!text.trim() || isAnswering} className="rounded-lg bg-emerald-600 px-6 font-semibold text-white disabled:opacity-50">
            Ask
          </button>
        </form>
        <VetNotice />
      </div>
    </div>
  );
};
