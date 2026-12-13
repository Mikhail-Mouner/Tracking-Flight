import { DayOffsetBadge } from '@/components/flight/DayOffsetBadge';
import {
  dayOffsetBetweenZones,
  formatDateShort,
  formatTime,
  zoneAbbreviation,
} from '@/lib/datetime';
import { cn } from '@/lib/cn';

export interface TimeInZoneProps {
  iso: string;
  timeZone: string;
  referenceTimeZone: string;
  label: string;
  align?: 'left' | 'right';
  className?: string;
}

export function TimeInZone({
  iso,
  timeZone,
  referenceTimeZone,
  label,
  align = 'left',
  className,
}: TimeInZoneProps) {
  const offset = dayOffsetBetweenZones(iso, timeZone, referenceTimeZone);
  const zoneShort = timeZone.split('/').pop()?.replaceAll('_', ' ') ?? timeZone;

  return (
    <div className={cn(align === 'right' && 'text-right', className)}>
      <div
        className={cn(
          'text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500',
          align === 'right' && 'justify-end',
        )}
      >
        {label}
      </div>
      <div className={cn('mt-1 flex flex-wrap items-baseline gap-1.5', align === 'right' && 'justify-end')}>
        <span className="tnum text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          {formatTime(iso, timeZone)}
        </span>
        <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500">
          {zoneAbbreviation(iso, timeZone)}
        </span>
        <DayOffsetBadge offset={offset} />
      </div>
      <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
        {formatDateShort(iso, timeZone)} · {zoneShort}
      </div>
    </div>
  );
}
