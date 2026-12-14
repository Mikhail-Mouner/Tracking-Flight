import type { Flight } from '@/types/flight';
import { Plane } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { useI18n } from '@/hooks/useI18n';
import { progressText } from '@/lib/i18n';
import { cn } from '@/lib/cn';
import {
  effectiveArrival,
  effectiveDeparture,
  flightDelayMinutes,
  flightProgress,
  formatCountdown,
  formatTime,
  zoneAbbreviation,
} from '@/lib/datetime';

export function FlightProgress({
  flight,
  now = new Date(),
  className,
  compact = false,
}: {
  flight: Flight;
  now?: Date;
  className?: string;
  compact?: boolean;
}) {
  const { t } = useI18n();
  const progress = flightProgress(flight, now);
  const delay = flightDelayMinutes(flight);
  const departedAt = effectiveDeparture(flight);
  const arrivesAt = effectiveArrival(flight);

  const tone =
    progress.phase === 'post'
      ? 'bg-emerald-500'
      : progress.label === 'Cancelled'
        ? 'bg-rose-500'
        : progress.label === 'Delayed'
          ? 'bg-amber-500'
          : progress.phase === 'air'
            ? 'bg-gradient-to-r from-ek-red via-[#d0454a] to-ek-gold'
            : 'bg-slate-300 dark:bg-slate-600';

  const remainingLabel =
    progress.phase === 'pre'
      ? progress.remainingMinutes > 0
        ? t('progressCmp.departsIn', {
            time: formatCountdown(progress.remainingMinutes * 60_000),
          })
        : t('progressCmp.departingNow')
      : progress.phase === 'air'
        ? t('progressCmp.remaining', {
            time: formatCountdown(progress.remainingMinutes * 60_000),
          })
        : progress.label === 'Cancelled'
          ? t('progressCmp.cancelled')
          : t('progressCmp.complete');

  return (
    <div className={cn('rounded-2xl border border-sand-200 bg-white/70 p-4 dark:border-white/10 dark:bg-white/[0.03]', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Badge
            variant={
              progress.label === 'Landed'
                ? 'emerald'
                : progress.label === 'Delayed'
                  ? 'amber'
                  : progress.label === 'Cancelled'
                    ? 'rose'
                    : progress.phase === 'air'
                      ? 'sky'
                      : 'neutral'
            }
            dot={
              progress.phase === 'air'
                ? 'bg-sky-500 animate-pulse'
                : progress.label === 'Landed'
                  ? 'bg-emerald-500'
                  : progress.label === 'Delayed'
                    ? 'bg-amber-500'
                    : 'bg-slate-400'
            }
          >
            {progressText(progress.label)}
          </Badge>
          {delay >= 15 ? (
            <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
              {t('progressCmp.late', { minutes: delay })}
            </span>
          ) : null}
        </div>
        <span className="tnum text-xs font-bold text-slate-500 dark:text-slate-400">
          {progress.percent}%
        </span>
      </div>

      <div className="relative mt-3">
        <div
          role="progressbar"
          aria-label={t('progressCmp.aria', { number: flight.number })}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress.percent}
          aria-valuetext={`${progress.percent}% ${progressText(progress.label)}`}
          className="h-2.5 w-full overflow-hidden rounded-full bg-sand-200 dark:bg-white/10"
        >
          <div
            className={cn('h-full rounded-full transition-[width] duration-700', tone)}
            style={{ width: `${progress.percent}%` }}
          />
        </div>
        {progress.phase === 'air' ? (
          <span
            className="pointer-events-none absolute top-1/2 z-10 -translate-y-1/2 transition-[inset-inline-start] duration-700 ease-out"
            style={{ insetInlineStart: `${progress.percent}%` }}
          >
            <span className="relative flex -translate-x-1/2 items-center justify-center rtl:translate-x-1/2">
              <span className="absolute h-5 w-5 animate-pulse rounded-full bg-sky-400/40" />
              <Plane className="h-3.5 w-3.5 rotate-45 text-sky-600 rtl:-rotate-45 dark:text-sky-300" />
            </span>
          </span>
        ) : null}
      </div>

      {!compact ? (
        <div className="mt-2.5 flex items-center justify-between gap-3 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="tnum">
            {formatTime(departedAt, flight.departure.airport.timeZone)}{' '}
            {zoneAbbreviation(departedAt, flight.departure.airport.timeZone)}
          </span>
          <span className="font-semibold text-slate-700 dark:text-slate-200">{remainingLabel}</span>
          <span className="tnum text-end">
            {formatTime(arrivesAt, flight.arrival.airport.timeZone)}{' '}
            {zoneAbbreviation(arrivesAt, flight.arrival.airport.timeZone)}
          </span>
        </div>
      ) : null}
    </div>
  );
}
