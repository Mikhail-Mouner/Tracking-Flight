import type { Flight } from '@/types/flight';
import { useI18n } from '@/hooks/useI18n';
import { cn } from '@/lib/cn';
import {
  flightDurationMinutes,
  formatDuration,
  relativeToNow,
} from '@/lib/datetime';

export function TelemetryGrid({
  flight,
  now = new Date(),
  className,
}: {
  flight: Flight;
  now?: Date;
  className?: string;
}) {
  const { t } = useI18n();
  const duration = flightDurationMinutes(flight);
  const items = [
    {
      label: t('tel.depTerminal'),
      value: flight.departure.terminal ?? '—',
      hint: t('tel.gateHint', { gate: flight.departure.gate ?? '—' }),
    },
    {
      label: t('tel.arrTerminal'),
      value: flight.arrival.terminal ?? '—',
      hint: t('tel.gateHint', { gate: flight.arrival.gate ?? '—' }),
    },
    {
      label: t('tel.flightTime'),
      value: formatDuration(duration),
      hint:
        flight.scheduledDurationMinutes && flight.scheduledDurationMinutes !== duration
          ? t('tel.scheduledDur', { dur: formatDuration(flight.scheduledDurationMinutes) })
          : t('tel.scheduledDuration'),
    },
    {
      label: t('tel.aircraft'),
      value: flight.aircraft?.model ?? t('common.notAvailable'),
      hint: flight.aircraft?.reg ?? flight.aircraft?.iataType ?? t('tel.freeTier'),
    },
    {
      label: t('tel.distance'),
      value: flight.distanceKm
        ? `${flight.distanceKm.toLocaleString()} km`
        : t('common.notAvailable'),
      hint: t('tel.distanceHint'),
    },
    {
      label: t('tel.lastUpdate'),
      value: flight.lastUpdatedUtc ? relativeToNow(flight.lastUpdatedUtc, now) : '—',
      hint: flight.source === 'live' ? t('tel.liveSource') : t('tel.demoSource'),
    },
  ];

  return (
    <dl className={cn('grid grid-cols-2 gap-3 sm:grid-cols-3', className)}>
      {items.map((item) => (
        <div
          key={item.label}
          className="rounded-xl border border-sand-200 bg-sand-50/70 p-3 dark:border-white/5 dark:bg-white/[0.03]"
        >
          <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {item.label}
          </dt>
          <dd className="mt-1 text-sm font-bold text-slate-900 dark:text-white">{item.value}</dd>
          <dd className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{item.hint}</dd>
        </div>
      ))}
    </dl>
  );
}
