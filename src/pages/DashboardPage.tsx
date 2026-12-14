import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  PlaneTakeoff,
  Radar,
  Search,
  Timer,
  TrendingUp,
} from 'lucide-react';
import type { Flight } from '@/types/flight';
import { PageHeader } from '@/components/layout/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonStyles } from '@/components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Stat } from '@/components/ui/Stat';
import { StaggerGroup, StaggerItem } from '@/components/ui/Stagger';
import { DayOffsetBadge } from '@/components/flight/DayOffsetBadge';
import { DualTimeCard } from '@/components/flight/DualTimeCard';
import { FlightGlobe } from '@/components/flight/FlightGlobe';
import { FlightHero } from '@/components/flight/FlightHero';
import { FlightProgress } from '@/components/flight/FlightProgress';
import { RouteLine } from '@/components/flight/RouteLine';
import { StatusBadge } from '@/components/flight/StatusBadge';
import { useFlights, useSettings } from '@/hooks/useStore';
import { useI18n } from '@/hooks/useI18n';
import { useNow } from '@/hooks/useNow';
import { buildMonthlySummary } from '@/lib/summary';
import {
  dayOffsetBetweenZones,
  effectiveArrival,
  effectiveDeparture,
  flightDurationMinutes,
  formatClock,
  formatDateShort,
  formatDuration,
  formatInZone,
  formatTime,
  relativeToNow,
  routeLabel,
  zoneAbbreviation,
} from '@/lib/datetime';

function LiveClocks({ flight, homeTimeZone }: { flight: Flight; homeTimeZone: string }) {
  const { t } = useI18n();
  const now = useNow(1_000);
  const tiles = [
    {
      label: t('dash.home'),
      city: homeTimeZone.split('/').pop()?.replaceAll('_', ' ') ?? t('dash.home'),
      timeZone: homeTimeZone,
      showOffset: false,
    },
    {
      label: t('dash.departure'),
      city: flight.departure.airport.city,
      timeZone: flight.departure.airport.timeZone,
      showOffset: true,
    },
    {
      label: t('dash.arrival'),
      city: flight.arrival.airport.city,
      timeZone: flight.arrival.airport.timeZone,
      showOffset: true,
    },
  ];

  return (
    <Card>
      <CardHeader className="pb-1">
        <div>
          <CardTitle>{t('dash.timeZones.title')}</CardTitle>
          <CardDescription>{t('dash.timeZones.desc')}</CardDescription>
        </div>
      </CardHeader>
      <CardContent className="pt-3">
        <div className="grid grid-cols-3 gap-2">
          {tiles.map((tile) => (
            <div
              key={tile.label + tile.timeZone}
              className="rounded-xl border border-sand-200 bg-sand-50/70 p-2.5 dark:border-white/5 dark:bg-white/[0.03]"
            >
              <p className="text-[9px] font-bold uppercase tracking-wide text-slate-400">
                {tile.label}
              </p>
              <p className="mt-0.5 truncate text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                {tile.city}
              </p>
              <p className="tnum mt-1 text-base font-extrabold text-slate-900 dark:text-white">
                {formatClock(now, tile.timeZone)}
              </p>
              <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[9px] text-slate-400">
                {zoneAbbreviation(now, tile.timeZone)}
                {tile.showOffset ? (
                  <DayOffsetBadge
                    offset={dayOffsetBetweenZones(now, tile.timeZone, homeTimeZone)}
                  />
                ) : (
                  <span className="font-semibold text-slate-400">{t('dash.homeLower')}</span>
                )}
              </div>
              <p className="mt-0.5 truncate text-[9px] text-slate-400">
                {formatDateShort(now, tile.timeZone)}
              </p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function NextFlightCard({ flight }: { flight: Flight | null }) {
  const { t } = useI18n();
  if (!flight) {
    return (
      <Card>
        <CardHeader>
          <div>
            <CardTitle>{t('dash.nextDeparture.title')}</CardTitle>
            <CardDescription>{t('dash.nextDeparture.none')}</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <Link to="/track" className={buttonStyles({ variant: 'secondary', size: 'sm' })}>
            <Search className="h-3.5 w-3.5" /> {t('common.trackFlight')}
          </Link>
        </CardContent>
      </Card>
    );
  }

  const departure = effectiveDeparture(flight);
  const arrival = effectiveArrival(flight);

  return (
    <Card>
      <CardHeader className="pb-1">
        <div>
          <CardTitle>{t('dash.nextDeparture.title')}</CardTitle>
          <CardDescription>{relativeToNow(departure)}</CardDescription>
        </div>
        <StatusBadge status={flight.status} />
      </CardHeader>
      <CardContent className="pt-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-base font-extrabold text-slate-900 dark:text-white">
            {flight.number}
          </p>
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            {routeLabel(flight)}
          </span>
        </div>
        <RouteLine
          departure={flight.departure.airport}
          arrival={flight.arrival.airport}
          className="mt-2"
        />
        <div className="mt-3 grid grid-cols-2 gap-3 rounded-xl border border-sand-200 p-3 dark:border-white/5">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-wide text-slate-400">
              {t('dash.departs')}
            </p>
            <p className="tnum text-sm font-bold text-slate-900 dark:text-white">
              {formatTime(departure, flight.departure.airport.timeZone)}
            </p>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              {formatDateShort(departure, flight.departure.airport.timeZone)}
            </p>
          </div>
          <div className="text-end">
            <p className="text-[9px] font-bold uppercase tracking-wide text-slate-400">
              {t('dash.arrives')}
            </p>
            <p className="tnum text-sm font-bold text-slate-900 dark:text-white">
              {formatTime(arrival, flight.arrival.airport.timeZone)}
            </p>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              {formatDateShort(arrival, flight.arrival.airport.timeZone)}
            </p>
          </div>
        </div>
        <Link
          to="/crew-view"
          className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-ek-red transition hover:gap-2 dark:text-ek-gold"
        >
          {t('dash.openLayoverPlan')} <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </CardContent>
    </Card>
  );
}

export function DashboardPage() {
  const { t } = useI18n();
  const { flights, activeFlight, loadDemoData } = useFlights();
  const { settings } = useSettings();
  const now = useNow(30_000);

  const summary = useMemo(
    () => buildMonthlySummary(flights, now, settings.homeTimeZone),
    [flights, now, settings.homeTimeZone],
  );

  const upcoming = useMemo(
    () =>
      flights
        .filter(
          (flight) =>
            flight.status !== 'cancelled' &&
            new Date(effectiveDeparture(flight)).getTime() > now.getTime(),
        )
        .sort(
          (a, b) =>
            new Date(effectiveDeparture(a)).getTime() -
            new Date(effectiveDeparture(b)).getTime(),
        )[0] ?? null,
    [flights, now],
  );

  const recent = useMemo(
    () =>
      [...flights].sort(
        (a, b) =>
          new Date(b.departure.times.scheduledUtc).getTime() -
          new Date(a.departure.times.scheduledUtc).getTime(),
      ),
    [flights],
  );

  const focusFlight = activeFlight ?? upcoming ?? recent[0] ?? null;

  const hour = Number(formatInZone(now, settings.homeTimeZone, 'H'));
  const greeting =
    hour < 12
      ? t('dash.greeting.morning')
      : hour < 17
        ? t('dash.greeting.afternoon')
        : t('dash.greeting.evening');
  const firstName = settings.displayName?.trim().split(/\s+/)[0];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t('dash.eyebrow')}
        title={`${greeting}${firstName ? `, ${firstName}` : ''}`}
        description={t('dash.description')}
        actions={
          <>
            <Badge
              variant={settings.demoMode ? 'gold' : 'emerald'}
              dot={settings.demoMode ? 'bg-ek-gold' : 'bg-emerald-500'}
            >
              {settings.demoMode ? t('dash.demoMode') : t('dash.live')}
            </Badge>
            <Link to="/track" className={buttonStyles({ size: 'sm' })}>
              <Search className="h-3.5 w-3.5" /> {t('common.trackFlight')}
            </Link>
          </>
        }
      />

      <Card>
        <CardContent className="pt-5 sm:pt-6">
          <StaggerGroup className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StaggerItem>
              <Stat
                label={summary.label}
                value={t(
                  summary.flightCount === 1
                    ? 'dash.flightsCount.one'
                    : 'dash.flightsCount.other',
                  { count: summary.flightCount },
                )}
                hint={t('dash.trackedThisMonth')}
                icon={<CalendarDays className="h-3.5 w-3.5" />}
              />
            </StaggerItem>
            <StaggerItem>
              <Stat
                label={t('dash.blockHours')}
                value={formatDuration(summary.totalMinutes)}
                hint={t('dash.scheduled', { dur: formatDuration(summary.scheduledMinutes) })}
                icon={<Timer className="h-3.5 w-3.5" />}
              />
            </StaggerItem>
            <StaggerItem>
              <Stat
                label={t('dash.averageLeg')}
                value={formatDuration(summary.averageMinutes)}
                hint={t('dash.perTrackedFlight')}
                icon={<TrendingUp className="h-3.5 w-3.5" />}
              />
            </StaggerItem>
            <StaggerItem>
              <Stat
                label={t('dash.longestLeg')}
                value={formatDuration(summary.longestMinutes)}
                hint={
                  upcoming
                    ? t('dash.next', { relative: relativeToNow(effectiveDeparture(upcoming)) })
                    : t('dash.noUpcomingLeg')
                }
                icon={<PlaneTakeoff className="h-3.5 w-3.5" />}
              />
            </StaggerItem>
          </StaggerGroup>
        </CardContent>
      </Card>

      <FlightGlobe flight={focusFlight} />

      {flights.length === 0 || !focusFlight ? (
        <EmptyState
          icon={Radar}
          title={t('dash.empty.title')}
          description={t('dash.empty.desc')}
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={loadDemoData}>
                <PlaneTakeoff className="h-4 w-4" /> {t('common.loadDemoFlights')}
              </Button>
              <Link to="/track" className={buttonStyles({ variant: 'secondary' })}>
                <Search className="h-4 w-4" /> {t('common.trackFlight')}
              </Link>
            </div>
          }
        />
      ) : (
        <>
          <section className="space-y-3" aria-label={t('dash.flightInFocus')}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {t('dash.flightInFocus')}
              </h2>
              <Link
                to="/history"
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 transition hover:text-ek-red dark:text-slate-400 dark:hover:text-ek-gold"
              >
                {t('common.allSavedFlights')} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <FlightHero
              flight={focusFlight}
              actions={
                <>
                  <Link to="/track" className={buttonStyles({ variant: 'gold', size: 'sm' })}>
                    <Search className="h-3.5 w-3.5" /> {t('dash.trackAnother')}
                  </Link>
                  <Link
                    to="/crew-view"
                    className={buttonStyles({
                      size: 'sm',
                      className:
                        'border border-white/25 bg-white/10 text-white hover:bg-white/15',
                    })}
                  >
                    {t('common.crewView')} <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </>
              }
            />
            <FlightProgress flight={focusFlight} now={now} />
          </section>

          <div className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            <DualTimeCard flight={focusFlight} homeTimeZone={settings.homeTimeZone} />
            <div className="space-y-5">
              <LiveClocks flight={focusFlight} homeTimeZone={settings.homeTimeZone} />
              <NextFlightCard flight={upcoming} />
            </div>
          </div>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>{t('dash.recent.title')}</CardTitle>
                <CardDescription>{t('dash.recent.desc')}</CardDescription>
              </div>
              <Link
                to="/history"
                className={buttonStyles({ variant: 'ghost', size: 'sm' })}
              >
                {t('common.viewHistory')} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </CardHeader>
            <CardContent>
              <ul className="divide-y divide-sand-200 dark:divide-white/5">
                {recent.slice(0, 4).map((flight) => (
                  <li key={flight.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-sand-100 dark:bg-white/5">
                      <span className="text-[9px] font-bold uppercase text-ek-red dark:text-ek-gold">
                        {formatInZone(
                          flight.departure.times.scheduledUtc,
                          flight.departure.airport.timeZone,
                          'MMM',
                        )}
                      </span>
                      <span className="text-sm font-extrabold leading-none text-slate-900 dark:text-white">
                        {formatInZone(
                          flight.departure.times.scheduledUtc,
                          flight.departure.airport.timeZone,
                          'd',
                        )}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2">
                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                          {flight.number}
                        </p>
                        <p className="text-xs font-semibold text-slate-400">
                          {routeLabel(flight)}
                        </p>
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {flight.departure.airport.city} → {flight.arrival.airport.city} ·{' '}
                        {formatDuration(flightDurationMinutes(flight))}
                      </p>
                    </div>
                    <StatusBadge status={flight.status} />
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
