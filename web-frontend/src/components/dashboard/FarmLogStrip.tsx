import { useEffect, useRef } from 'react';
import { DaySigns, describeLog, lastDays } from '../../lib/farmDays';
import { cn } from '../../lib/utils';
import { FarmLog } from '../../services/farmApi';
import { SignLevel } from '../calendar/SignLevel';
import { Tally } from '../calendar/Tally';
import { WarningRing } from '../calendar/WarningRing';

interface FarmLogStripProps {
  logs: FarmLog[];
  state: 'loading' | 'ready' | 'error';
  signsByDay: Record<string, DaySigns>;
  signsError: string;
  /** Rings today, the day the warning below was calculated */
  hasWarning: boolean;
}

/** The last 14 days of farm logs, with the signs the expert system finds on each day. */
export const FarmLogStrip = ({ logs, state, signsByDay, signsError, hasWarning }: FarmLogStripProps) => {
  const scroller = useRef<HTMLDivElement>(null);
  const days = lastDays(logs);
  const hasLogs = days.some((day) => day.logs.length);
  const hasSigns = days.some(({ iso }) => signsByDay[iso]?.signs.length);

  // Narrow screens scroll, so start at today
  useEffect(() => {
    if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth;
  }, [state]);

  return (
    <section aria-label="Farm logs of the last 14 days">
      <div ref={scroller} tabIndex={0} role="group" aria-label="Days" className="-mx-4 overflow-x-auto border-b border-t-[1.5px] border-b-rule border-t-ink px-4 sm:mx-0 sm:px-0">
        <ol className="grid min-w-max auto-cols-[108px] grid-flow-col xl:min-w-0 xl:auto-cols-[minmax(0,1fr)]">
          {days.map(({ iso, date, logs: entries }, index) => {
            const count = signsByDay[iso]?.signs.length || 0;
            const isToday = index === days.length - 1;
            const isSunday = date.getDay() === 0;
            return (
              <li key={iso} aria-current={isToday ? 'date' : undefined} className="relative min-h-[126px] border-l border-rule pb-2 pl-[9px] pr-1.5 pt-[7px] first:border-l-0">
                <SignLevel count={count} />
                <div className="relative flex h-[18px] items-start justify-between">
                  <span className={cn('min-w-0 truncate text-sm leading-[18px] text-stone', isSunday && 'text-brick')}>{date.toLocaleDateString('en-GB', { weekday: 'short' })}</span>
                  <Tally count={count} className="flex-none" />
                </div>
                <time dateTime={iso} className={cn('relative block w-fit font-display text-[28px] leading-[34px]', isSunday && 'text-brick')}>
                  {isToday && hasWarning && <WarningRing className="absolute -left-[9px] -top-0.5 h-[38px] w-[54px]" />}
                  {date.getDate()}
                </time>
                <div className={cn('relative mt-1 text-sm leading-[17px] text-stone [overflow-wrap:anywhere]', count > 0 && 'font-medium text-ink')}>
                  {entries.length > 0 ? (
                    <>
                      <p className="line-clamp-2">{describeLog(entries[0])}</p>
                      {entries.length > 1 && <p>+{entries.length - 1} more</p>}
                    </>
                  ) : (
                    <p>{state === 'loading' ? 'Loading' : state === 'ready' ? 'No logs' : ''}</p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
      {state === 'error' && <p role="alert" className="pt-2 text-brick">Your logs could not be loaded.</p>}
      {signsError && <p role="alert" className="pt-2 text-brick">Some days have no tally: {signsError}</p>}
      {state === 'ready' && !hasLogs && <p className="py-2 text-stone">Nothing logged in the last 14 days. Each entry you save appears on its day.</p>}
      {hasSigns && <p className="py-2 text-sm text-stone">Each tally mark is a disease sign the expert system finds in that day's logs and sensor readings.</p>}
    </section>
  );
};
