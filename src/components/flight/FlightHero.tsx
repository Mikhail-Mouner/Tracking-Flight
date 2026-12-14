import type { ReactNode } from 'react';
import type { Flight } from '@/types/flight';
import { Plane } from 'lucide-react';
import { RouteLine } from '@/components/flight/RouteLine';
import { SourceBadge } from '@/components/flight/SourceBadge';
import { StatusBadge } from '@/components/flight/StatusBadge';
import { useI18n } from '@/hooks/useI18n';
import { cn } from '@/lib/cn';
import {
  flightDurationMinutes,
  formatDateLong,
  formatDuration,
  relativeToNow,
} from '@/lib/datetime';

export function FlightHero({
  flight,
  actions,
  compact = false,
  className,
}: {
  flight: Flight;
  actions?: ReactNode;
  compact?: boolean;
  className?: string;
}) {
  const { t } = useI18n();
  const duration = flightDurationMinutes(flight);
  const dateLabel = formatDateLong(
    flight.departure.times.scheduledUtc,
    flight.departure.airport.timeZone,
  );

  return (
    <div
      className={cn(
        'hero-gradient relative overflow-hidden rounded-2xl text-white shadow-xl shadow-ek-red/15',
        compact ? 'p-5' : 'p-5 sm:p-6',
        className,
      )}
    >
      <div className="pointer-events-none absolute -end-16 -top-24 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-24 start-1/3 h-48 w-48 rounded-full bg-ek-gold/20 blur-3xl" />

      <div className="relative">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/15 ring-1 ring-white/20">
                <Plane className="h-3.5 w-3.5 rotate-45" />
              </span>
              <span className="text-xl font-extrabold tracking-tight sm:text-2xl">
                {flight.number}
              </span>
            </div>
            <p className="mt-1 text-[11px] font-medium text-white/70">
              {dateLabel} · {t('hero.emirates')}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <SourceBadge source={flight.source} fallbackReason={flight.fallbackReason} onDark />
            <StatusBadge status={flight.status} />
          </div>
        </div>

        <RouteLine
          departure={flight.departure.airport}
          arrival={flight.arrival.airport}
          onDark
          className="mt-5"
        />

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-white/75">
          <span className="inline-flex items-center gap-1">
            <span className="font-semibold text-white">{t('hero.duration')}</span>{' '}
            {formatDuration(duration)}
          </span>
          {flight.aircraft?.model ? (
            <span className="inline-flex items-center gap-1">
              <span className="font-semibold text-white">{t('hero.aircraft')}</span>{' '}
              {flight.aircraft.model}
            </span>
          ) : null}
          {flight.distanceKm ? (
            <span className="inline-flex items-center gap-1">
              <span className="font-semibold text-white">{t('hero.distance')}</span>{' '}
              {flight.distanceKm.toLocaleString()} km
            </span>
          ) : null}
          {flight.lastUpdatedUtc ? (
            <span className="text-white/55">
              {t('hero.updated', { relative: relativeToNow(flight.lastUpdatedUtc) })}
            </span>
          ) : null}
        </div>

        {actions ? <div className="mt-5 flex flex-wrap gap-2">{actions}</div> : null}
      </div>
    </div>
  );
}
