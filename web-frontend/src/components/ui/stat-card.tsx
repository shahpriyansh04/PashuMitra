import { cn } from '../../lib/utils';
import { ReactNode } from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: number;
  suffix?: string;
  prefix?: string;
  icon: LucideIcon;
  trend?: {
    value: number;
    label: string;
    positive?: boolean;
  };
  color?: 'green' | 'blue' | 'orange' | 'red' | 'purple';
  className?: string;
}

const colorClasses = {
  green: {
    bg: 'bg-gradient-to-br from-emerald-50 to-teal-50',
    icon: 'bg-gradient-to-br from-emerald-500 to-teal-500',
    iconShadow: 'shadow-emerald-500/30',
    text: 'text-emerald-600',
    trend: 'text-emerald-600 bg-emerald-50',
  },
  blue: {
    bg: 'bg-gradient-to-br from-blue-50 to-cyan-50',
    icon: 'bg-gradient-to-br from-blue-500 to-cyan-500',
    iconShadow: 'shadow-blue-500/30',
    text: 'text-blue-600',
    trend: 'text-blue-600 bg-blue-50',
  },
  orange: {
    bg: 'bg-gradient-to-br from-orange-50 to-amber-50',
    icon: 'bg-gradient-to-br from-orange-500 to-amber-500',
    iconShadow: 'shadow-orange-500/30',
    text: 'text-orange-600',
    trend: 'text-orange-600 bg-orange-50',
  },
  red: {
    bg: 'bg-gradient-to-br from-red-50 to-rose-50',
    icon: 'bg-gradient-to-br from-red-500 to-rose-500',
    iconShadow: 'shadow-red-500/30',
    text: 'text-red-600',
    trend: 'text-red-600 bg-red-50',
  },
  purple: {
    bg: 'bg-gradient-to-br from-purple-50 to-violet-50',
    icon: 'bg-gradient-to-br from-purple-500 to-violet-500',
    iconShadow: 'shadow-purple-500/30',
    text: 'text-purple-600',
    trend: 'text-purple-600 bg-purple-50',
  },
};

export function StatCard({
  title,
  value,
  suffix = '',
  prefix = '',
  icon: Icon,
  trend,
  color = 'green',
  className,
}: StatCardProps) {
  const colors = colorClasses[color];

  return (
    <div
      className={cn(
        'group relative overflow-hidden rounded-2xl p-6',
        'bg-white border border-slate-200/80',
        'hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200',
        className
      )}
    >
      {/* Subtle background pattern */}
      <div className="absolute inset-0 bg-grid-pattern opacity-30" />
      
      {/* Gradient overlay on hover */}
      <div className={cn(
        'absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200',
        colors.bg,
        'bg-opacity-50'
      )} />

      <div className="relative z-10">
        <div className="flex items-start justify-between mb-4">
          <div>
            <p className="text-sm font-medium text-slate-500 mb-1">{title}</p>
            <p className="text-3xl font-bold text-slate-800 tracking-tight">
              {prefix}{value}{suffix}
            </p>
          </div>
          
          {/* Icon container */}
          <div className={cn(
            'w-12 h-12 rounded-xl flex items-center justify-center',
            colors.icon,
            'shadow-lg',
            colors.iconShadow,
            'transition-transform duration-200'
          )}>
            <Icon className="w-6 h-6 text-white" />
          </div>
        </div>

        {trend && (
          <div className="flex items-center gap-2">
            <span className={cn(
              'inline-flex items-center px-2 py-1 rounded-full text-xs font-medium',
              trend.positive !== false ? 'text-emerald-700 bg-emerald-100' : 'text-red-700 bg-red-100'
            )}>
              {trend.positive !== false ? '↑' : '↓'} {trend.value}%
            </span>
            <span className="text-xs text-slate-500">{trend.label}</span>
          </div>
        )}
      </div>
    </div>
  );
}

