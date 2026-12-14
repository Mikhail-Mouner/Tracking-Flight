import type { Airport } from '@/types/flight';
import { Plane } from 'lucide-react';
import { cn } from '@/lib/cn';

export function RouteLine({
  departure,
  arrival,
  onDark = false,
  compact = false,
  className,
}: {
  departure: Airport;
  arrival: Airport;
  onDark?: boolean;
  compact?: boolean;
  className?: string;
}) {
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <div className="min-w-0">
        <div
          className={cn(
            'text-2xl font-extrabold tracking-tight sm:text-3xl',
            onDark ? 'text-white' : 'text-slate-900 dark:text-white',
          )}
        >
          {departure.iata}
        </div>
        <div
          className={cn(
            'truncate text-[11px] sm:text-xs',
            onDark ? 'text-white/70' : 'text-slate-500 dark:text-slate-400',
          )}
        >
          {departure.city}
        </div>
      </div>

      <div className="flex min-w-10 flex-1 items-center gap-1.5">
        <span
          className={cn(
            'h-px flex-1 border-t border-dashed',
            onDark ? 'border-white/30' : 'border-sand-300 dark:border-slate-700',
          )}
        />
        <span
          className={cn(
            'flex h-8 w-8 shrink-0 animate-float items-center justify-center rounded-full',
            onDark
              ? 'bg-white/15 text-white ring-1 ring-white/20'
              : 'bg-ek-red/10 text-ek-red dark:bg-ek-gold/15 dark:text-ek-gold',
          )}
        >
          <Plane className="h-4 w-4 rotate-45 rtl:-rotate-45" />
        </span>
        <span
          className={cn(
            'h-px flex-1 border-t border-dashed',
            onDark ? 'border-white/30' : 'border-sand-300 dark:border-slate-700',
          )}
        />
      </div>

      <div className="min-w-0 text-end">
        <div
          className={cn(
            'text-2xl font-extrabold tracking-tight sm:text-3xl',
            onDark ? 'text-white' : 'text-slate-900 dark:text-white',
          )}
        >
          {arrival.iata}
        </div>
        <div
          className={cn(
            'truncate text-[11px] sm:text-xs',
            onDark ? 'text-white/70' : 'text-slate-500 dark:text-slate-400',
          )}
        >
          {arrival.city}
        </div>
      </div>

      {!compact ? null : null}
    </div>
  );
}
