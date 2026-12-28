import { X } from 'lucide-react';
import { DemoBadge } from './DemoBadge';

export interface DemoCall {
  phone: string;
  transcript: Array<{ speaker: 'agent' | 'farmer'; text: string }>;
}

/** What a call with the voice agent sounds like. No phone call is placed. */
export const DemoCallDialog = ({ call, onClose }: { call: DemoCall; onClose: () => void }) => (
  <div className="fixed inset-0 z-[7000] flex items-center justify-center bg-black/50 p-4">
    <div role="dialog" aria-modal="true" aria-labelledby="demo-call-title" className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-2xl bg-white shadow-xl">
      <div className="flex items-start justify-between gap-3 border-b border-slate-200 p-4">
        <div>
          <h2 id="demo-call-title" className="text-lg font-semibold text-slate-800">Call with the voice agent</h2>
          <p className="mt-1 text-sm text-slate-600">
            <DemoBadge>Demo: no call was placed</DemoBadge> With Vapi and Twilio set up, +91 {call.phone} would ring now.
          </p>
        </div>
        <button onClick={onClose} aria-label="Close call" className="rounded-lg p-1 hover:bg-slate-100">
          <X className="h-5 w-5" />
        </button>
      </div>
      <ol className="space-y-3 overflow-y-auto p-4">
        {call.transcript.map((line, index) => (
          <li key={index} className={line.speaker === 'farmer' ? 'text-right' : ''}>
            <p className="text-xs text-slate-500">{line.speaker === 'farmer' ? 'You' : 'Voice agent'}</p>
            <p className={`inline-block max-w-[85%] rounded-lg px-3 py-2 text-left text-sm ${line.speaker === 'farmer' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-800'}`}>
              {line.text}
            </p>
          </li>
        ))}
      </ol>
    </div>
  </div>
);
