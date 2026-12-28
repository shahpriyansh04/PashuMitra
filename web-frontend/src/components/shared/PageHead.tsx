import { ReactNode } from 'react';

interface PageHeadProps {
  title: ReactNode;
  note?: ReactNode;
  /** Demo label or similar, under the title */
  label?: ReactNode;
  children?: ReactNode;
}

/** Title line of a page, with its main actions on the right. */
export const PageHead = ({ title, note, label, children }: PageHeadProps) => (
  <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-b-[1.5px] border-ink py-4">
    <div className="min-w-0">
      <div className="flex flex-wrap items-baseline gap-x-[18px]">
        <h1 className="break-words font-display text-[28px] font-medium leading-[1.2] tracking-[-0.01em]">{title}</h1>
        {note && <p className="text-stone">{note}</p>}
      </div>
      {label && <div className="mt-2">{label}</div>}
    </div>
    {children && <div className="flex flex-wrap items-center gap-3">{children}</div>}
  </div>
);
