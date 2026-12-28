/** The ring drawn around a warning day. Size and position come from the class name. */
export const WarningRing = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 100 70" preserveAspectRatio="none" fill="none" stroke="#9A4536" aria-hidden="true">
    <path vectorEffect="non-scaling-stroke" strokeWidth="2" strokeLinecap="round" d="M66 7C40 -1 9 8 5 32C2 57 32 68 58 65C86 61 99 44 94 27C89 11 66 3 40 9" />
  </svg>
);
