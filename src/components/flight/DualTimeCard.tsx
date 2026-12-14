import type { Flight, FlightEndpoint, TimeSet } from '@/types/flight';
import { PlaneLanding, PlaneTakeoff } from 'lucide-react';
import { TimeInZone } from '@/components/flight/TimeInZone';
import { Badge } from '@/components/ui/Badge';
import { useI18n } from '@/hooks/useI18n';
import { cn } from '@/lib/cn';
import { formatTime, zoneAbbreviation } from '@/lib/datetime';

interface ResolvedTime {
  primary: string;
  scheduled: string;
  kind: 'Scheduled' | 'Estimated' | 'Actual';
  changed: boolean;
}

function resolveTime(times: TimeSet): ResolvedTime {
  const primary = times.actualUtc ?? times.estimatedUtc ?? times.scheduledUtc;
  const kind = times.actualUtc ? 'Actual' : times.estimatedUtc ? 'Estimated' : 'Scheduled';
  return {
    primary,
    scheduled: times.scheduledUtc,
    kind,
    changed: primary !== times.scheduledUtc,
  };
}

function TimeGroup({
  title,
  icon: Icon,
  endpoint,
  resolved,
  homeTimeZone,
}: {
  title: string;
  icon: typeof PlaneTakeoff;
  endpoint: FlightEndpoint;
  resolved: ResolvedTime;
  homeTimeZone: string;
}) {
  const { t } = useI18n();
  const localZone = endpoint.airport.timeZone;

  return (
    <div className="surface-subtle p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-ek-red shadow-sm dark:bg-white/10 dark:text-ek-gold">
            <Icon className="h-4.5 w-4.5" />
          </span>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ek-red dark:text-ek-gold">
              {title}
            </p>
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              {endpoint.airport.city}{' '}
              <span className="text-slate-400">({endpoint.airport.iata})</span>
            </p>
          </div>
        </div>
        <Badge
          variant={resolved.kind === 'Actual' ? 'emerald' : resolved.kind === 'Estimated' ? 'sky' : 'neutral'}
        >
          {t(`common.${resolved.kind.toLowerCase()}`)}
        </Badge>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 divide-x divide-sand-200 dark:divide-slate-700/70 rtl:divide-x-reverse">
        <TimeInZone
          iso={resolved.primary}
          timeZone={localZone}
          referenceTimeZone={localZone}
          label={t('dual.airportLocal')}
          className="pe-3"
        />
        <TimeInZone
          iso={resolved.primary}
          timeZone={homeTimeZone}
          referenceTimeZone={localZone}
          label={t('dual.familyHome')}
          align="right"
          className="ps-3"
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-sand-200 pt-2.5 text-[11px] text-slate-500 dark:border-slate-700/70 dark:text-slate-400">
        <span>
          {endpoint.terminal
            ? t('dual.terminal', { terminal: endpoint.terminal })
            : t('dual.terminalDash')}
          {endpoint.gate ? t('dual.gateSuffix', { gate: endpoint.gate }) : ''}
        </span>
        {resolved.changed ? (
          <span className="font-medium text-amber-700 dark:text-amber-300">
            {t('dual.scheduled', {
              time: formatTime(resolved.scheduled, localZone),
              zone: zoneAbbreviation(resolved.scheduled, localZone),
            })}
          </span>
        ) : null}
      </div>
    </div>
  );
}

export function DualTimeCard({
  flight,
  homeTimeZone,
  className,
  title,
}: {
  flight: Flight;
  homeTimeZone: string;
  className?: string;
  title?: string;
}) {
  const { t } = useI18n();
  const heading = title ?? t('dual.title');
  return (
    <section className={cn(className)} aria-label={heading}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white">{heading}</h2>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          {t('dual.homeZone')}{' '}
          <span className="font-semibold">{homeTimeZone.replaceAll('_', ' ')}</span>
        </p>
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <TimeGroup
          title={t('dual.takeoff')}
          icon={PlaneTakeoff}
          endpoint={flight.departure}
          resolved={resolveTime(flight.departure.times)}
          homeTimeZone={homeTimeZone}
        />
        <TimeGroup
          title={t('dual.landing')}
          icon={PlaneLanding}
          endpoint={flight.arrival}
          resolved={resolveTime(flight.arrival.times)}
          homeTimeZone={homeTimeZone}
        />
      </div>
    </section>
  );
}
