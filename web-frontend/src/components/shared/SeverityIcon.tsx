import { AlertOctagon, AlertTriangle, Info } from 'lucide-react';
import { FarmAlert } from '../../services/farmApi';

/** Shape and colour both show how serious an alert is. */
export const SeverityIcon = ({ severity }: { severity: FarmAlert['severity'] }) => {
  const className = 'mt-0.5 h-[19px] w-[19px] flex-none';
  if (severity === 'Critical' || severity === 'High') return <AlertOctagon className={`${className} text-brick`} aria-label={severity} role="img" />;
  if (severity === 'Medium') return <AlertTriangle className={`${className} text-ochre`} aria-label={severity} role="img" />;
  return <Info className={`${className} text-stone`} aria-label={severity} role="img" />;
};
