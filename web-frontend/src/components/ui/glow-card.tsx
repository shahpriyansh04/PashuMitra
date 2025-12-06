import { cn } from '../../lib/utils';
import { ReactNode } from 'react';

interface GlowCardProps {
  className?: string;
  children: ReactNode;
  glowColor?: 'green' | 'blue' | 'orange' | 'red' | 'purple';
  variant?: 'default' | 'glass' | 'solid';
}

const glowColors = {
  green: 'from-emerald-500/20 via-transparent to-teal-500/20',
  blue: 'from-blue-500/20 via-transparent to-cyan-500/20',
  orange: 'from-orange-500/20 via-transparent to-amber-500/20',
  red: 'from-red-500/20 via-transparent to-rose-500/20',
  purple: 'from-purple-500/20 via-transparent to-violet-500/20',
};

const borderColors = {
  green: 'group-hover:border-emerald-300/50',
  blue: 'group-hover:border-blue-300/50',
  orange: 'group-hover:border-orange-300/50',
  red: 'group-hover:border-red-300/50',
  purple: 'group-hover:border-purple-300/50',
};

export function GlowCard({
  className,
  children,
  glowColor = 'green',
  variant = 'default',
}: GlowCardProps) {
  return (
    <div
      className={cn(
        'group relative rounded-2xl overflow-hidden',
        'transition-all duration-200 ease-out',
        'hover:-translate-y-0.5 hover:shadow-lg',
        className
      )}
    >
      {/* Glow effect */}
      <div
        className={cn(
          'absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200',
          'bg-gradient-to-br',
          glowColors[glowColor]
        )}
      />
      
      {/* Card content */}
      <div
        className={cn(
          'relative z-10 h-full',
          variant === 'default' && 'bg-white border border-slate-200/80',
          variant === 'glass' && 'bg-white/70 backdrop-blur-xl border border-white/30',
          variant === 'solid' && 'bg-slate-50 border border-slate-200',
          'rounded-2xl p-6',
          'transition-all duration-200',
          borderColors[glowColor]
        )}
      >
        {children}
      </div>
    </div>
  );
}

