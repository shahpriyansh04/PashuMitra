import { ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';

/** An error or warning that stays on the page. */
export const Notice = ({ children }: { children: ReactNode }) => (
  <div role="alert" className="flex items-start gap-2.5 border border-brick bg-brick-wash px-3 py-2.5 text-base leading-snug text-brick">
    <AlertTriangle className="mt-0.5 h-[18px] w-[18px] flex-shrink-0" aria-hidden />
    <div>{children}</div>
  </div>
);
