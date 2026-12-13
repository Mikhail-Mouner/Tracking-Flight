import type { Flight } from '@/types/flight';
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
  const duration = flightDurationMinutes(flight);
  const items = [
    {
      label: 'Departure terminal',
      value: flight.departure.terminal ?? '—',
      hint: `Gate ${flight.departure.gate ?? '—'}`,
    },
    {
      label: 'Arrival terminal',
      value: flight.arrival.terminal ?? '—',
      hint: `Gate ${flight.arrival.gate ?? '—'}`,
    },
    {
      label: 'Flight time',
      value: formatDuration(duration),
      hint:
        flight.scheduledDurationMinutes && flight.scheduledDurationMinutes !== duration
          ? `Scheduled ${formatDuration(flight.scheduledDurationMinutes)}`
          : 'Scheduled duration',
    },
    {
      label: 'Aircraft',
      value: flight.aircraft?.model ?? 'Not available',
      hint: flight.aircraft?.reg ?? flight.aircraft?.iataType ?? 'Free tier may omit',
    },
    {
      label: 'Distance',
      value: flight.distanceKm ? `${flight.distanceKm.toLocaleString()} km` : 'Not available',
      hint: 'Great-circle estimate',
    },
    {
      label: 'Last update',
      value: flight.lastUpdatedUtc ? relativeToNow(flight.lastUpdatedUtc, now) : '—',
      hint: flight.source === 'live' ? 'AeroDataBox live' : 'Demo generator',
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
