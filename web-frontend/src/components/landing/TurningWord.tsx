import { useEffect, useState } from 'react';

const TURN_MS = 2600;

/** Shows each word in turn, then rests on the first. All words share one box, so the line does not move. */
export const TurningWord = ({ words }: { words: string[] }) => {
  const [turn, setTurn] = useState(0);

  useEffect(() => {
    if (turn >= words.length || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setTimeout(() => setTurn(turn + 1), TURN_MS);
    return () => clearTimeout(timer);
  }, [turn, words.length]);

  return (
    <span className="grid">
      {words.map((word, index) => (
        <span
          key={word}
          aria-hidden={index > 0}
          className={`col-start-1 row-start-1 transition-opacity duration-300 ${index === turn % words.length ? 'opacity-100' : 'opacity-0'}`}
        >
          {word}
        </span>
      ))}
    </span>
  );
};
