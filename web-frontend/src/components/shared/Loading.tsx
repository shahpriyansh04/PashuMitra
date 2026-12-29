import { ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/utils';

export const Loading = ({ children, className }: { children: ReactNode; className?: string }) => (
  <p role="status" className={cn('flex items-center gap-2.5 text-stone', className)}>
    <Loader2 className="h-5 w-5 flex-none animate-spin" aria-hidden />
    <span>{children}</span>
  </p>
);
