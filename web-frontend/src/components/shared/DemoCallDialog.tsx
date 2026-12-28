import { X } from 'lucide-react';
import { DemoBadge } from './DemoBadge';

export interface DemoCall {
  phone: string;
  transcript: Array<{ speaker: 'agent' | 'farmer'; text: string }>;
}

/** What a call with the voice agent sounds like. No phone call is placed. */
export const DemoCallDialog = ({ call, onClose }: { call: DemoCall; onClose: () => void }) => (
  <div className="dialog-backdrop">
    <div role="dialog" aria-modal="true" aria-labelledby="demo-call-title" className="dialog max-w-lg">
      <div className="dialog-head">
        <div>
          <h2 id="demo-call-title" className="font-display text-2xl font-medium">Call with the voice agent</h2>
          <p className="mt-1 leading-relaxed text-stone">
            <DemoBadge>Demo: no call was placed</DemoBadge> With Vapi and Twilio set up, +91 {call.phone} would ring now.
          </p>
        </div>
        <button onClick={onClose} aria-label="Close call" className="icon-btn -mr-3">
          <X className="h-5 w-5" />
        </button>
      </div>
      <ol className="space-y-4 overflow-y-auto p-5">
        {call.transcript.map((line, index) => (
          <li key={index} className={line.speaker === 'farmer' ? 'text-right' : ''}>
            <p className="mb-1 text-sm text-stone">{line.speaker === 'farmer' ? 'You' : 'Voice agent'}</p>
            <p className={`inline-block max-w-[85%] px-3 py-2 text-left leading-snug ${line.speaker === 'farmer' ? 'bg-ink text-white' : 'border border-rule'}`}>
              {line.text}
            </p>
          </li>
        ))}
      </ol>
    </div>
  </div>
);
