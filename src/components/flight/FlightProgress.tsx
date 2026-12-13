import type { Flight } from '@/types/flight';
import { Badge } from '@/components/ui/Badge';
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
        ? `Departs in ${formatCountdown(progress.remainingMinutes * 60_000)}`
        : 'Departing now'
      : progress.phase === 'air'
        ? `${formatCountdown(progress.remainingMinutes * 60_000)} remaining`
        : progress.label === 'Cancelled'
          ? 'Flight cancelled'
          : 'Flight complete';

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
                ? 'bg-sky-500'
                : progress.label === 'Landed'
                  ? 'bg-emerald-500'
                  : progress.label === 'Delayed'
                    ? 'bg-amber-500'
                    : 'bg-slate-400'
            }
          >
            {progress.label}
          </Badge>
          {delay >= 15 ? (
            <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
              {delay}m late
            </span>
          ) : null}
        </div>
        <span className="tnum text-xs font-bold text-slate-500 dark:text-slate-400">
          {progress.percent}%
        </span>
      </div>

      <div
        role="progressbar"
        aria-label={`Flight progress for ${flight.number}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress.percent}
        aria-valuetext={`${progress.percent}% ${progress.label}`}
        className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-sand-200 dark:bg-white/10"
      >
        <div
          className={cn('h-full rounded-full transition-[width] duration-700', tone)}
          style={{ width: `${progress.percent}%` }}
        />
      </div>

      {!compact ? (
        <div className="mt-2.5 flex items-center justify-between gap-3 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="tnum">
            {formatTime(departedAt, flight.departure.airport.timeZone)}{' '}
            {zoneAbbreviation(departedAt, flight.departure.airport.timeZone)}
          </span>
          <span className="font-semibold text-slate-700 dark:text-slate-200">{remainingLabel}</span>
          <span className="tnum text-right">
            {formatTime(arrivesAt, flight.arrival.airport.timeZone)}{' '}
            {zoneAbbreviation(arrivesAt, flight.arrival.airport.timeZone)}
          </span>
        </div>
      ) : null}
    </div>
  );
}
