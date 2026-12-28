/** Small, fixed irregularities so the strokes look drawn by hand */
const LEAN = [0.9, -0.2, 0.5, -0.6, 0.3, 0.8, -0.4];
const STROKE = 6.4;
const GROUP = 31;

/** Tally marks: four strokes and a slash for every five signs. */
export const Tally = ({ count, className }: { count: number; className?: string }) => {
  if (count < 1) return null;
  const fives = Math.floor(count / 5);
  const rest = count % 5;
  const width = fives * GROUP + (rest ? rest * STROKE + 2 : 0);
  const upright = (x: number, i: number) => `M${x.toFixed(1)} ${2 + (i % 3) * 0.4}Q${(x + 0.6 + LEAN[i % 7]).toFixed(1)} 8 ${(x + LEAN[i % 7]).toFixed(1)} 15`;
  const paths: string[] = [];
  for (let group = 0; group < fives; group++) {
    const left = group * GROUP;
    for (let i = 0; i < 4; i++) paths.push(upright(left + 4 + i * STROKE, group * 5 + i));
    paths.push(`M${left + 1.5} 13L${left + 26} 4`);
  }
  for (let i = 0; i < rest; i++) paths.push(upright(fives * GROUP + 2.5 + i * STROKE, fives * 5 + i));

  return (
    <svg className={className} width={width} height="17" viewBox={`0 0 ${width} 17`} fill="none" stroke="#9A4536" strokeWidth="1.8" strokeLinecap="round" role="img" aria-label={`${count} ${count === 1 ? 'sign' : 'signs'}`}>
      <path d={paths.join('')} />
    </svg>
  );
};
