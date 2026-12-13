import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface StatProps {
  label: string;
  value: ReactNode;
  hint?: string;
  icon?: ReactNode;
  className?: string;
}

export function Stat({ label, value, hint, icon, className }: StatProps) {
  return (
    <div className={cn('rounded-xl bg-sand-50/80 p-3 dark:bg-white/[0.04]', className)}>
      <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
        {icon}
        {label}
      </div>
      <div className="mt-1.5 text-lg font-bold tabular-nums text-slate-900 dark:text-white">
        {value}
      </div>
      {hint ? (
        <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{hint}</div>
      ) : null}
    </div>
  );
}
