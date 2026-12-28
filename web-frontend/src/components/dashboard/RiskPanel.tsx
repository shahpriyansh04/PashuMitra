import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DaySigns, daysOfSign, isoDay, sourceOfSign } from '../../lib/farmDays';
import { DiseaseRisk } from '../../types';

interface RiskPanelProps {
  diseaseRisk: DiseaseRisk;
  signsByDay: Record<string, DaySigns>;
}

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

const dayLabel = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' });

export function RiskPanel({ diseaseRisk, signsByDay }: RiskPanelProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const { issues, biosecurityBreaches: breaches, diseaseName, score } = diseaseRisk;
  const isSafe = diseaseRisk.status === 'safe';
  const checkedDays = [isoDay(2), isoDay(1), isoDay(0)];
  const seenOn = (issue: string) => daysOfSign(issue, signsByDay, checkedDays).map(dayLabel).join(', ') || 'Last 3 days';

  return (
    <div className={isSafe ? 'py-5' : 'grid h-full md:grid-cols-[276px_1fr] lg:max-xl:grid-cols-1'}>
      <div className={isSafe ? '' : 'bg-brick-wash px-5 py-5'}>
        <h2 className="font-semibold">Disease Risk Status</h2>
        <p className={`mb-3 mt-2.5 break-words font-display text-[31px] font-medium leading-[1.1] tracking-[-0.01em] ${isSafe ? 'text-leaf' : 'text-brick'}`}>
          {isSafe ? 'Safe' : `At risk for ${diseaseName}`}
        </p>
        <p className="leading-[1.45]">
          This is early-warning support, not a diagnosis. If animals are sick or dying,{' '}
          <Link to="/ai-vet" className="text-link">call a vet</Link>.
        </p>
        <button onClick={() => setIsExpanded(!isExpanded)} aria-expanded={isExpanded} className="btn-primary mt-4">
          {isExpanded ? 'Hide' : 'View'} Details
        </button>
      </div>

      <div className={isSafe ? 'pt-5' : 'min-w-0 py-5 md:pl-8 lg:max-xl:pl-0'}>
        {!isSafe && (
          <>
            <table className="w-full text-left">
              <thead className="text-stone max-sm:sr-only">
                <tr>
                  <th className="pb-2 pr-4 text-[15px] font-medium">Issues Detected</th>
                  <th className="pb-2 pr-4 text-[15px] font-medium">Logged in</th>
                  <th className="pb-2 text-[15px] font-medium">Date</th>
                </tr>
              </thead>
              <tbody>
                {issues.map((issue) => (
                  <tr key={issue} className="border-t border-rule align-top max-sm:grid max-sm:grid-cols-[1fr_auto] max-sm:gap-x-3 max-sm:py-2">
                    <td className="font-semibold max-sm:col-span-2 sm:py-[7px] sm:pr-4">{issue}</td>
                    <td className="max-sm:text-stone sm:py-[7px] sm:pr-4">{sourceOfSign(issue)}</td>
                    <td className="max-sm:text-stone sm:py-[7px]">{seenOn(issue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="flex flex-wrap justify-between gap-x-6 border-t border-ink pt-2 font-semibold">
              <span>{plural(issues.length, 'Issue', 'Issues')}, {plural(breaches.length, 'Breach', 'Breaches')}</span>
              <span>Score {score}%</span>
            </p>
          </>
        )}

        {isExpanded && isSafe && (
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 flex-none text-leaf" aria-hidden />
            <div>
              <p className="font-semibold">All systems are operating normally</p>
              <p className="text-stone">No disease risks detected. Continue maintaining biosecurity protocols.</p>
            </div>
          </div>
        )}

        {isExpanded && !isSafe && (
          <div className="mt-6">
            <h3 className="section-title mb-2">Biosecurity Breaches</h3>
            {breaches.length > 0 ? (
              <ul>
                {breaches.map((breach) => <li key={breach} className="border-t border-rule py-2">{breach}</li>)}
              </ul>
            ) : (
              <p className="text-stone">No breaches logged in the last 14 days.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
