import { motion } from 'framer-motion';
import { cn } from '../../lib/utils';
import { ReactNode } from 'react';

export const BentoGrid = ({
  className,
  children,
}: {
  className?: string;
  children?: ReactNode;
}) => {
  return (
    <div
      className={cn(
        'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4',
        className
      )}
    >
      {children}
    </div>
  );
};

interface BentoGridItemProps {
  className?: string;
  title?: string | ReactNode;
  description?: string | ReactNode;
  header?: ReactNode;
  icon?: ReactNode;
  children?: ReactNode;
}

export const BentoGridItem = ({
  className,
  title,
  description,
  header,
  icon,
  children,
}: BentoGridItemProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className={cn(
        'row-span-1 rounded-2xl group/bento hover:shadow-xl transition-all duration-300',
        'bg-white border border-slate-200/80',
        'p-6 relative overflow-hidden',
        'hover:-translate-y-1',
        className
      )}
    >
      {/* Subtle gradient overlay on hover */}
      <div className="absolute inset-0 opacity-0 group-hover/bento:opacity-100 transition-opacity duration-300 bg-gradient-to-br from-emerald-50/50 via-transparent to-cyan-50/50 pointer-events-none" />
      
      {header && <div className="relative z-10 mb-4">{header}</div>}
      
      <div className="relative z-10">
        {icon && (
          <div className="mb-3 text-emerald-600">
            {icon}
          </div>
        )}
        {title && (
          <div className="font-semibold text-slate-800 mb-1 tracking-tight">
            {title}
          </div>
        )}
        {description && (
          <div className="text-sm text-slate-600">
            {description}
          </div>
        )}
        {children}
      </div>
    </motion.div>
  );
};

