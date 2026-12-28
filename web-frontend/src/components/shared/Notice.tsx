import { ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';

/** An error or warning that stays on the page. */
export const Notice = ({ children }: { children: ReactNode }) => (
  <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
    <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden />
    <div>{children}</div>
  </div>
);
