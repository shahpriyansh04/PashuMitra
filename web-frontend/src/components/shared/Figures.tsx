import { ReactNode } from 'react';

interface Figure {
  label: string;
  value: ReactNode;
  note?: ReactNode;
}

/** One line of numbers under a page title */
export const Figures = ({ items }: { items: Figure[] }) => (
  <dl className="flex flex-wrap gap-x-8 gap-y-2 border-b border-rule py-3.5">
    {items.map(({ label, value, note }) => (
      <div key={label} className="flex flex-wrap items-baseline gap-x-2">
        <dt className="order-2 text-stone">{label}</dt>
        <dd className="order-1 font-display text-[22px] font-medium leading-tight">{value}</dd>
        {note && <dd className="order-3">{note}</dd>}
      </div>
    ))}
  </dl>
);
