import { ReactNode } from 'react';
import { FlaskConical } from 'lucide-react';

/** Marks a result that was not produced by the real provider. */
export const DemoBadge = ({ children = 'Demo' }: { children?: ReactNode }) => (
  <span role="note" className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
    <FlaskConical className="h-3 w-3 flex-shrink-0" aria-hidden />
    {children}
  </span>
);
