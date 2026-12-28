const FULL_AT = 7;

/** Pale tint that rises in a day's cell with the number of signs. */
export const SignLevel = ({ count }: { count: number }) => {
  if (count < 1) return null;
  const level = Math.min(count / FULL_AT, 1);
  return (
    <span
      aria-hidden
      className="absolute inset-x-0 bottom-0"
      style={{ height: `${Math.round(12 + level * 88)}%`, background: `rgba(154, 69, 54, ${(0.04 + level * 0.19).toFixed(3)})` }}
    />
  );
};
