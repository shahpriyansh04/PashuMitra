import { FormEvent, useEffect, useState } from 'react';
import { Mic } from 'lucide-react';
import { useSpeechRecognition } from '../../hooks/useSpeechRecognition';
import { aiApi, currentFarmerId, errorMessage } from '../../services/api';
import { DemoBadge } from './DemoBadge';
import { Loading } from './Loading';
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
    <div role="dialog" aria-modal="true" aria-labelledby="consultation-title" className="fixed inset-0 z-[10000] flex flex-col bg-white text-ink">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b-[1.5px] border-ink px-4 py-3 sm:px-6 lg:px-9">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
          <h2 id="consultation-title" className="font-display text-2xl font-medium leading-tight">AI Veterinarian Consultation</h2>
          <DemoBadge>Demo: the talking video avatar needs a HeyGen key</DemoBadge>
        </div>
        <button onClick={onEnd} className="btn-outline">End Consultation</button>
      </div>
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 overflow-hidden px-4 py-5 sm:px-6">
        <ol aria-live="polite" className="flex-1 space-y-5 overflow-y-auto">
          {turns.map((turn, index) => (
            <li key={index} className={turn.speaker === 'farmer' ? 'text-right' : ''}>
              <p className="mb-1 text-sm text-stone">{turn.speaker === 'farmer' ? 'You' : 'AI vet'}</p>
              <p className={`inline-block max-w-[90%] whitespace-pre-line px-4 py-3 text-left leading-relaxed ${turn.speaker === 'farmer' ? 'bg-ink text-white' : 'border border-rule'}`}>
                {turn.text.replace(/\*\*/g, '')}
              </p>
            </li>
          ))}
          {isAnswering && <li><Loading>Looking through the guides...</Loading></li>}
        </ol>
        {error && <Notice>{error}</Notice>}
        <form onSubmit={ask} className="flex gap-2.5">
          <button
            type="button"
            onClick={() => (speech.isRecording ? speech.stop() : speech.start())}
            aria-label={speech.isRecording ? 'Stop recording' : 'Speak'}
            className={speech.isRecording ? 'btn-primary px-3.5' : 'btn-outline px-3.5'}
          >
            <Mic className="h-5 w-5" />
          </button>
          <input
            value={text}
            onChange={(event) => setText(event.target.value)}
            aria-label="Describe the problem"
            placeholder="Describe the problem"
            className="field min-w-0 flex-1"
          />
          <button type="submit" disabled={!text.trim() || isAnswering} className="btn-primary">Ask</button>
        </form>
        <VetNotice />
      </div>
    </div>
  );
};
