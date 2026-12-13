import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

const VARIANTS = {
  neutral:
    'bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-800/80 dark:text-slate-200 dark:ring-slate-700',
  red: 'bg-ek-red/10 text-ek-red-700 ring-ek-red/20 dark:bg-ek-red/20 dark:text-rose-200 dark:ring-ek-red/30',
  gold: 'bg-ek-gold/15 text-[#8a6b1f] ring-ek-gold/30 dark:bg-ek-gold/15 dark:text-ek-gold-soft dark:ring-ek-gold/25',
  sky: 'bg-sky-100 text-sky-700 ring-sky-200 dark:bg-sky-900/40 dark:text-sky-200 dark:ring-sky-800',
  emerald:
    'bg-emerald-100 text-emerald-700 ring-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-200 dark:ring-emerald-800',
  amber:
    'bg-amber-100 text-amber-800 ring-amber-200 dark:bg-amber-900/40 dark:text-amber-200 dark:ring-amber-800',
  rose: 'bg-rose-100 text-rose-700 ring-rose-200 dark:bg-rose-900/40 dark:text-rose-200 dark:ring-rose-800',
  outline:
    'bg-transparent text-slate-600 ring-slate-300 dark:text-slate-300 dark:ring-slate-700',
  onDark: 'bg-white/10 text-white ring-white/20 backdrop-blur',
} as const;

export type BadgeVariant = keyof typeof VARIANTS;

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  dot?: string;
}

export function Badge({ variant = 'neutral', dot, className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold leading-none ring-1 ring-inset',
        VARIANTS[variant],
        className,
      )}
      {...props}
    >
      {dot ? <span className={cn('h-1.5 w-1.5 rounded-full', dot)} /> : null}
      {children}
    </span>
  );
}
