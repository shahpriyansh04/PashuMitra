import { motion } from 'framer-motion';
import { cn } from '../../lib/utils';
import { ReactNode } from 'react';

interface SparklesTextProps {
  children: ReactNode;
  className?: string;
  sparklesCount?: number;
}

export function SparklesText({
  children,
  className,
  sparklesCount = 10,
}: SparklesTextProps) {
  return (
    <span className={cn('relative inline-block', className)}>
      {children}
      <span className="absolute inset-0 pointer-events-none overflow-hidden">
        {Array.from({ length: sparklesCount }).map((_, i) => (
          <motion.span
            key={i}
            className="absolute w-1 h-1 bg-emerald-400 rounded-full"
            initial={{ 
              opacity: 0,
              x: `${Math.random() * 100}%`,
              y: `${Math.random() * 100}%`,
              scale: 0,
            }}
            animate={{
              opacity: [0, 1, 0],
              scale: [0, 1, 0],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              delay: Math.random() * 2,
              ease: 'easeInOut',
            }}
          />
        ))}
      </span>
    </span>
  );
}

// Gradient text with animation
export function GradientText({
  children,
  className,
  from = 'from-emerald-600',
  via = 'via-teal-500',
  to = 'to-cyan-500',
}: {
  children: ReactNode;
  className?: string;
  from?: string;
  via?: string;
  to?: string;
}) {
  return (
    <span
      className={cn(
        'bg-clip-text text-transparent bg-gradient-to-r',
        from,
        via,
        to,
        className
      )}
    >
      {children}
    </span>
  );
}

