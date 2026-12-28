import { FarmAlert } from '../../services/farmApi';
import { SeverityIcon } from './SeverityIcon';

const COLOR = { Critical: 'text-brick', High: 'text-brick', Medium: 'text-ochre', Low: 'text-stone' };

export const SeverityLabel = ({ severity }: { severity: FarmAlert['severity'] }) => (
  <span className={`inline-flex flex-none items-start gap-1.5 font-semibold ${COLOR[severity]}`}>
    <span aria-hidden><SeverityIcon severity={severity} /></span>
    {severity}
  </span>
);
