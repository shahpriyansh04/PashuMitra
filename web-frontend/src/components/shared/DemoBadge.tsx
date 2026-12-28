import { ReactNode } from 'react';
import { FlaskConical } from 'lucide-react';

/** Marks a result that was not produced by the real provider. */
export const DemoBadge = ({ children = 'Demo' }: { children?: ReactNode }) => (
  <span role="note" className="inline-flex items-start gap-1.5 border border-ochre bg-[#FBF7EC] px-2 py-0.5 text-sm font-medium leading-snug text-ochre">
    <FlaskConical className="mt-[3px] h-3.5 w-3.5 flex-shrink-0" aria-hidden />
    <span>{children}</span>
  </span>
);
