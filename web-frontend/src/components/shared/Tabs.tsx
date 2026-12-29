import { cn } from '../../lib/utils';

interface TabsProps<T extends string> {
  tabs: ReadonlyArray<{ id: T; label: string }>;
  active: T;
  onChange: (id: T) => void;
  className?: string;
}

/** A row of views of one page. The current one carries an ink rule. */
export const Tabs = <T extends string>({ tabs, active, onChange, className }: TabsProps<T>) => (
  <div className={cn('-mx-4 overflow-x-auto border-b border-rule px-4 sm:mx-0 sm:px-0', className)}>
    <div className="flex min-w-max gap-x-7">
      {tabs.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          onClick={() => onChange(id)}
          aria-pressed={active === id}
          className={cn(
            'min-h-[48px] border-b-[3px] border-transparent pt-[3px] transition-colors hover:text-brick',
            active === id ? 'border-ink font-semibold text-ink' : 'text-stone'
          )}
        >
          {label}
        </button>
      ))}
    </div>
  </div>
);
