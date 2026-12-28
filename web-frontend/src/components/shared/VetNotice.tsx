import { Info } from 'lucide-react';

/** Shown wherever the app gives animal health advice. */
export const VetNotice = () => (
  <p role="note" className="flex items-start gap-2.5 border-y border-rule bg-white py-3 text-base leading-snug text-ink">
    <Info className="mt-0.5 h-[18px] w-[18px] flex-shrink-0 text-stone" aria-hidden />
    <span>This is early-warning support, not a diagnosis. It does not replace a vet. If animals are sick or dying, call a vet.</span>
  </p>
);
