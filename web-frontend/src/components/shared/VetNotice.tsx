import { Info } from 'lucide-react';

/** Shown wherever the app gives animal health advice. */
export const VetNotice = () => (
  <p role="note" className="flex items-start gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600">
    <Info className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden />
    <span>This is early-warning support, not a diagnosis. It does not replace a vet. If animals are sick or dying, call a vet.</span>
  </p>
);
