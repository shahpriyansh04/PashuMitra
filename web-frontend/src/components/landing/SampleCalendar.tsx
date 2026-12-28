import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { SAMPLE_MONTH, WEEKDAYS, sampleDays } from '../../data/sampleMonth';
import { cn } from '../../lib/utils';
import { SignLevel } from '../calendar/SignLevel';
import { Tally } from '../calendar/Tally';
import { WarningRing } from '../calendar/WarningRing';

const FIRST_DAY_ON_PHONES = 15;
const WARNING_DAY = 21;

/** The month grid of the landing page. The headline stands in the empty days before the 1st. */
export const SampleCalendar = ({ children }: { children: ReactNode }) => (
  <div className="border-b-[1.5px] border-ink lg:grid lg:grid-cols-7 lg:grid-rows-[36px_auto_auto_auto_auto] lg:border-t-[1.5px]">
    {WEEKDAYS.map((weekday) => (
      <p key={weekday} aria-hidden className="hidden truncate pl-4 text-[15px] leading-[38px] text-stone lg:block">{weekday}</p>
    ))}

    <div className="pb-10 pt-6 lg:col-span-4 lg:border-t lg:border-rule lg:px-4 lg:pb-7 lg:pr-10">{children}</div>

    <p className="border-t-[1.5px] border-ink py-2 text-sm text-stone lg:hidden">{SAMPLE_MONTH}</p>
    <ol className="contents">
      {sampleDays.map(({ day, hindi, weekday, notes, signs }) => {
        const isSunday = weekday === 'Sunday';
        const isFirstWeek = day <= 3;
        return (
          <li
            key={day}
            className={cn(
              'relative grid grid-cols-[6rem_minmax(0,1fr)_auto] items-start gap-x-3 border-t border-rule px-3 py-3',
              'lg:flex lg:flex-col lg:border-l lg:py-3 lg:pl-4 lg:pr-3',
              isSunday && 'lg:border-l-0',
              day < FIRST_DAY_ON_PHONES && 'hidden',
              isFirstWeek ? 'lg:min-h-[300px]' : day > 17 ? 'lg:min-h-[148px]' : 'lg:min-h-[122px]'
            )}
          >
            <SignLevel count={signs} />
            <div className="relative">
              <span className="block text-sm leading-[18px] text-stone [overflow-wrap:anywhere] lg:sr-only">{weekday}</span>
              <span className={cn('relative block w-fit font-display text-[37px] leading-10', isFirstWeek && 'lg:text-[64px] lg:leading-[70px]', isSunday && 'text-brick')}>
                {day === WARNING_DAY && <WarningRing className="absolute -left-3 -top-0.5 h-[42px] w-[66px] lg:-left-4 lg:-top-1.5 lg:h-[50px] lg:w-[74px]" />}
                {day}
              </span>
            </div>
            <span aria-hidden className="notranslate absolute right-[13px] top-3 hidden font-display text-[17px] leading-6 text-stone lg:block">{hindi}</span>
            <Tally count={signs} className="relative col-start-3 row-start-1 mt-1 lg:absolute lg:right-[13px] lg:top-10 lg:mt-0" />
            <ul className={cn('relative col-start-2 row-start-1 text-base leading-snug text-stone lg:mt-2 lg:text-[15px] lg:leading-[19.5px]', isFirstWeek && 'lg:mt-auto', signs > 0 && 'font-medium text-ink')}>
              {notes.map((note) => <li key={note}>{note}</li>)}
            </ul>
          </li>
        );
      })}
    </ol>

    <section className="grid gap-x-6 gap-y-3 border-t border-rule px-3 py-5 lg:col-span-3 lg:border-l lg:px-6 lg:py-4 xl:grid-cols-[auto_1fr]">
      <div>
        <h2 className="font-display text-[29px] font-medium leading-[1.14] text-brick">At risk for<br />Newcastle Disease</h2>
        <p className="mt-2 font-medium">7 signs, logged over four days</p>
      </div>
      <div className="leading-[1.42] xl:pt-1">
        <p>
          This is early-warning support, not a diagnosis. If animals are sick or dying,{' '}
          <Link to="/ai-vet" className="text-link">call a vet</Link>.
        </p>
        <p className="mt-2 hidden text-sm text-stone lg:block">{SAMPLE_MONTH}</p>
      </div>
    </section>
  </div>
);
