import { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react';
import { ArrowLeft, Check, LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '../../lib/utils';
import { Toasts } from '../shared/Toasts';

/** Frame of the sign-up pages: the name of the app, the sheet and the way to sign in */
export const RegisterShell = ({ wide, onBack, children }: { wide?: boolean; onBack?: () => void; children: ReactNode }) => (
  <div className="min-h-screen bg-white text-ink">
    <Toasts />
    <header className="border-b-[1.5px] border-ink">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-2.5 sm:px-6 lg:px-12">
        <Link to="/" className="notranslate font-display text-[25px] font-medium leading-none">PashuMitra</Link>
        <p className="flex flex-wrap items-center gap-x-4">
          <span className="text-stone max-sm:sr-only">Already have an account?</span>
          <Link to="/login" className="btn-outline">Sign In</Link>
        </p>
      </div>
    </header>
    <main className={cn('mx-auto px-4 pb-16 sm:px-6', wide ? 'max-w-[1120px]' : 'max-w-3xl')}>
      {onBack && (
        <button onClick={onBack} className="mt-3 flex min-h-[44px] items-center gap-2 text-stone hover:text-brick">
          <ArrowLeft className="h-[18px] w-[18px]" aria-hidden /> Back to options
        </button>
      )}
      {children}
    </main>
  </div>
);

/** The steps as a row of dates: past days ticked, today underlined */
export const StepStrip = ({ title, note, step, total, label }: { title: string; note?: string; step: number; total: number; label?: string }) => (
  <div className="mt-2">
    <h1 className="font-display text-[32px] font-medium leading-tight tracking-[-0.01em]">{title}</h1>
    {note && <p className="text-stone">{note}</p>}
    <ol aria-hidden className="mt-5 grid border-t-[1.5px] border-ink" style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}>
      {Array.from({ length: total }, (_, index) => {
        const number = index + 1;
        return (
          <li key={number} className={cn('flex h-12 items-center justify-center gap-1 border-b border-l border-rule font-display text-xl first:border-l-0', number === step && 'bg-brick-wash text-2xl text-brick', number > step && 'text-stone')}>
            {number < step ? <Check className="h-5 w-5" /> : number}
          </li>
        );
      })}
    </ol>
    <p className="mt-2 text-stone" role="status">Step {step} of {total}{label && `, ${label}`}</p>
  </div>
);

export const StepHead = ({ title, note }: { title: string; note?: string }) => (
  <div className="mb-5 mt-8">
    <h2 className="font-display text-[26px] font-medium leading-tight">{title}</h2>
    {note && <p className="mt-0.5 text-stone">{note}</p>}
  </div>
);

const Label = ({ label, required }: { label: string; required?: boolean }) => (
  <span className="field-label">{label}{required && <span className="text-brick"> *</span>}</span>
);

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  required?: boolean;
}

/** The star marks a needed field; the Continue button checks it */
export const Field = ({ label, required, className, ...input }: FieldProps) => (
  <label className={cn('block min-w-0', className)}>
    <Label label={label} required={required} />
    <input className="field disabled:opacity-60" {...input} />
  </label>
);

interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  /** First entry is the empty choice */
  options: ReadonlyArray<readonly [string, string]>;
}

export const SelectField = ({ label, options, className, ...select }: SelectFieldProps) => (
  <label className={cn('block min-w-0', className)}>
    <Label label={label} />
    <select className="field disabled:opacity-60" {...select}>
      {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
    </select>
  </label>
);

/** Large buttons for one or several answers */
export const Choices = ({ options, isChosen, onChoose, className }: {
  options: ReadonlyArray<{ value: string; label: string; icon: LucideIcon }>;
  isChosen: (value: string) => boolean;
  onChoose: (value: string) => void;
  className?: string;
}) => (
  <div className={cn('grid gap-3', className)}>
    {options.map(({ value, label, icon: Icon }) => (
      <button
        key={value}
        type="button"
        onClick={() => onChoose(value)}
        aria-pressed={isChosen(value)}
        className={cn('flex min-h-[60px] items-center gap-3 border px-4 py-3 text-left font-medium leading-snug transition-colors', isChosen(value) ? 'border-ink bg-brick-wash font-semibold' : 'border-rule hover:border-ink')}
      >
        <Icon className="h-6 w-6 flex-none" strokeWidth={1.6} />
        <span className="flex-1">{label}</span>
        {isChosen(value) && <Check className="h-5 w-5 flex-none" />}
      </button>
    ))}
  </div>
);

export const Switch = ({ title, note, isOn, onToggle, children }: { title: string; note: string; isOn: boolean; onToggle: () => void; children?: ReactNode }) => (
  <div className="border-t border-rule py-4">
    <div className="flex items-center justify-between gap-6">
      <div>
        <p className="font-semibold">{title}</p>
        <p className="text-stone">{note}</p>
      </div>
      <button type="button" role="switch" aria-checked={isOn} aria-label={title} onClick={onToggle} className={cn('relative h-8 w-[60px] flex-none border transition-colors', isOn ? 'border-ink bg-ink' : 'border-stone bg-white')}>
        <span className={cn('absolute left-1 top-1 h-[22px] w-[22px] transition-transform', isOn ? 'translate-x-7 bg-white' : 'bg-stone')} />
      </button>
    </div>
    {isOn && children && <div className="mt-3">{children}</div>}
  </div>
);

export const SubSection = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="mt-7 border-t border-rule pt-5">
    <h3 className="section-title mb-4">{title}</h3>
    <div className="grid gap-4 sm:grid-cols-2">{children}</div>
  </section>
);
