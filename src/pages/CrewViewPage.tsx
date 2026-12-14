import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  ClipboardCopy,
  Info,
  Moon,
  Phone,
  Plane,
  PlaneLanding,
  RefreshCw,
  TriangleAlert,
  Users,
  X,
} from 'lucide-react';
import type { ContactWindow, CrewAlert, CrewAlertLevel, Rotation } from '@/types/crew';
import type { Flight, TrackedFlight } from '@/types/flight';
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
import { useToast } from '@/components/ui/Toast';
import { DayOffsetBadge } from '@/components/flight/DayOffsetBadge';
import { FlightHero } from '@/components/flight/FlightHero';
import { FlightProgress } from '@/components/flight/FlightProgress';
import { useFlightApi } from '@/hooks/useFlightApi';
import { useFlights, useSettings } from '@/hooks/useStore';
import { useI18n } from '@/hooks/useI18n';
import { useNow } from '@/hooks/useNow';
import { buildContactWindows, contactWindowState } from '@/lib/crew/contactWindows';
import { buildOperationalAlerts, diffFlightAlerts } from '@/lib/crew/alerts';
import { buildCrewSummary, copyTextToClipboard } from '@/lib/crew/copySummary';
import { buildRotations } from '@/lib/crew/rotations';
import {
  dayOffsetBetweenZones,
  effectiveArrival,
  effectiveDeparture,
  flightProgress,
  formatCountdown,
  formatDateShort,
  formatDuration,
  formatTime,
  relativeToNow,
  zoneAbbreviation,
} from '@/lib/datetime';
import { cn } from '@/lib/cn';

const WINDOW_ICONS = {
  preflight: Phone,
  layover: Moon,
  postflight: PlaneLanding,
} as const;

const ALERT_LEVELS: Record<
  CrewAlertLevel,
  { card: string; icon: string; labelKey: string; badge: 'rose' | 'amber' | 'sky' }
> = {
  critical: {
    card: 'border-rose-200 bg-rose-50/80 dark:border-rose-900/60 dark:bg-rose-950/30',
    icon: 'text-rose-600 dark:text-rose-400',
    labelKey: 'crew.alertLevel.critical',
    badge: 'rose',
  },
  warning: {
    card: 'border-amber-200 bg-amber-50/80 dark:border-amber-900/60 dark:bg-amber-950/30',
    icon: 'text-amber-600 dark:text-amber-400',
    labelKey: 'crew.alertLevel.warning',
    badge: 'amber',
  },
  info: {
    card: 'border-sky-200 bg-sky-50/80 dark:border-sky-900/60 dark:bg-sky-950/30',
    icon: 'text-sky-600 dark:text-sky-400',
    labelKey: 'crew.alertLevel.info',
    badge: 'sky',
  },
};

const ALERT_RANK: Record<CrewAlertLevel, number> = {
  critical: 0,
  warning: 1,
  info: 2,
};

function homeRange(window: ContactWindow, homeTimeZone: string) {
  const offset = dayOffsetBetweenZones(window.startUtc, window.timeZone, homeTimeZone);
  return {
    offset,
    label: `${formatTime(window.startUtc, homeTimeZone)}–${formatTime(
      window.endUtc,
      homeTimeZone,
    )} ${zoneAbbreviation(window.startUtc, homeTimeZone)}`,
  };
}

function ContactWindowRow({
  contactWindow,
  now,
  homeTimeZone,
}: {
  contactWindow: ContactWindow;
  now: Date;
  homeTimeZone: string;
}) {
  const { t } = useI18n();
  const state = contactWindowState(contactWindow, now);
  const Icon = WINDOW_ICONS[contactWindow.kind];
  const zone = contactWindow.timeZone;
  const home = homeRange(contactWindow, homeTimeZone);

  return (
    <li className="flex gap-3 py-3.5 first:pt-0 last:pb-0">
      <span
        className={cn(
          'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
          state === 'open'
            ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-300'
            : 'bg-sand-100 text-slate-500 dark:bg-white/5 dark:text-slate-400',
        )}
      >
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-bold text-slate-900 dark:text-white">
            {contactWindow.title}
          </p>
          <Badge
            variant={state === 'open' ? 'emerald' : state === 'upcoming' ? 'sky' : 'neutral'}
            dot={state === 'open' ? 'bg-emerald-500' : undefined}
          >
            {state === 'open'
              ? t('crew.window.openNow')
              : state === 'upcoming'
                ? t('crew.window.upcoming')
                : t('crew.window.closed')}
          </Badge>
        </div>
        <p className="tnum mt-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
          {formatDateShort(contactWindow.startUtc, zone)} ·{' '}
          {formatTime(contactWindow.startUtc, zone)}–
          {formatTime(contactWindow.endUtc, zone)}{' '}
          {zoneAbbreviation(contactWindow.startUtc, zone)}
        </p>
        <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="tnum">
            {home.label} {t('cs.homeSuffix')}
          </span>
          <DayOffsetBadge offset={home.offset} />
          <span className="text-slate-300 dark:text-slate-600">·</span>
          <span>{contactWindow.stationCity}</span>
        </p>
        <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
          {contactWindow.detail}
        </p>
      </div>
    </li>
  );
}

function RotationCard({
  rotation,
  now,
  homeTimeZone,
}: {
  rotation: Rotation;
  now: Date;
  homeTimeZone: string;
}) {
  const { t } = useI18n();
  const zone = rotation.station.timeZone;
  const phaseBadge =
    rotation.phase === 'active' ? 'gold' : rotation.phase === 'upcoming' ? 'sky' : 'neutral';
  const phaseLabel =
    rotation.phase === 'active'
      ? t('crew.rotation.inCity', { city: rotation.station.city })
      : rotation.phase === 'upcoming'
        ? t('crew.rotation.toCity', { city: rotation.station.city })
        : t('crew.rotation.complete', { city: rotation.station.city });
  const remainingMs = new Date(rotation.layoverEnd).getTime() - now.getTime();
  const untilLabel =
    rotation.phase === 'active'
      ? t('crew.rotation.untilReturn', { time: formatCountdown(remainingMs) })
      : rotation.phase === 'upcoming'
        ? t('crew.rotation.starts', { relative: relativeToNow(rotation.layoverStart, now) })
        : t('crew.rotation.returnCompleted', {
            relative: relativeToNow(rotation.layoverEnd, now),
          });

  return (
    <Card>
      <CardContent className="pt-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ek-red dark:text-ek-gold">
              {t('crew.rotation.eyebrow')}
            </p>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              {rotation.station.city}{' '}
              <span className="text-slate-400">({rotation.station.iata})</span>
            </h3>
            <p className="mt-0.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {rotation.outbound.number} → {rotation.inbound.number} ·{' '}
              {t('crew.rotation.ground', {
                dur: formatDuration(rotation.layoverMinutes),
              })}
            </p>
          </div>
          <Badge variant={phaseBadge} dot={rotation.phase === 'active' ? 'bg-ek-gold' : undefined}>
            {phaseLabel}
          </Badge>
        </div>

        <div className="mt-3">
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>{untilLabel}</span>
            <span className="tnum font-bold">{rotation.progress}%</span>
          </div>
          <div
            role="progressbar"
            aria-label={t('crew.rotation.progressAria', { city: rotation.station.city })}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={rotation.progress}
            className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-sand-200 dark:bg-white/10"
          >
            <div
              className={cn(
                'h-full rounded-full transition-[width] duration-700',
                rotation.phase === 'complete'
                  ? 'bg-emerald-500'
                  : 'bg-gradient-to-r from-ek-red to-ek-gold',
              )}
              style={{ width: `${rotation.progress}%` }}
            />
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <div className="rounded-xl border border-sand-200 p-3 dark:border-white/5">
            <p className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wide text-slate-400">
              <PlaneLanding className="h-3 w-3" /> {t('crew.rotation.landed')}
            </p>
            <p className="tnum mt-1 text-sm font-bold text-slate-900 dark:text-white">
              {formatTime(rotation.layoverStart, zone)}{' '}
              {zoneAbbreviation(rotation.layoverStart, zone)}
            </p>
            <p className="tnum mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
              {formatTime(rotation.layoverStart, homeTimeZone)} {t('cs.homeSuffix')}{' '}
              <DayOffsetBadge
                offset={dayOffsetBetweenZones(
                  rotation.layoverStart,
                  zone,
                  homeTimeZone,
                )}
              />
            </p>
          </div>
          <div className="rounded-xl border border-sand-200 p-3 dark:border-white/5">
            <p className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wide text-slate-400">
              <Plane className="h-3 w-3 rotate-45" /> {t('crew.rotation.return')}
            </p>
            <p className="tnum mt-1 text-sm font-bold text-slate-900 dark:text-white">
              {formatTime(rotation.layoverEnd, zone)}{' '}
              {zoneAbbreviation(rotation.layoverEnd, zone)}
            </p>
            <p className="tnum mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
              {formatTime(rotation.layoverEnd, homeTimeZone)} {t('cs.homeSuffix')}{' '}
              <DayOffsetBadge
                offset={dayOffsetBetweenZones(
                  rotation.layoverEnd,
                  zone,
                  homeTimeZone,
                )}
              />
            </p>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <span>
            {t('crew.rotation.returnLine', {
              number: rotation.inbound.number,
              iata: rotation.inbound.arrival.airport.iata,
            })}
          </span>
          <span className="font-semibold text-slate-700 dark:text-slate-200">
            {flightProgress(rotation.inbound, now).label}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

export function CrewViewPage() {
  const { t } = useI18n();
  const { flights, activeFlight, activeFlightId, saveFlights, loadDemoData } = useFlights();
  const { settings } = useSettings();
  const { toast } = useToast();
  const { lookup } = useFlightApi();
  const now = useNow(30_000);

  const [dismissed, setDismissed] = useState<Set<string>>(() => new Set());
  const [refreshAlerts, setRefreshAlerts] = useState<CrewAlert[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const rotations = useMemo(() => buildRotations(flights, now), [flights, now]);
  const windows = useMemo(
    () => buildContactWindows(flights, rotations, now),
    [flights, rotations, now],
  );
  const operationalAlerts = useMemo(
    () => buildOperationalAlerts(flights, rotations, windows, now),
    [flights, rotations, windows, now],
  );

  const visibleAlerts = useMemo(
    () =>
      [...refreshAlerts, ...operationalAlerts]
        .filter((alert) => !dismissed.has(alert.id))
        .sort((a, b) => ALERT_RANK[a.level] - ALERT_RANK[b.level]),
    [refreshAlerts, operationalAlerts, dismissed],
  );

  const openWindows = windows.filter(
    (window) => contactWindowState(window, now) === 'open',
  ).length;

  const focusFlight = useMemo<TrackedFlight | null>(() => {
    if (activeFlight && activeFlight.status !== 'cancelled') return activeFlight;
    const active = flights.find((flight) => {
      const departs = new Date(effectiveDeparture(flight)).getTime();
      const lands = new Date(effectiveArrival(flight)).getTime();
      return (
        flight.status !== 'cancelled' &&
        departs <= now.getTime() &&
        lands >= now.getTime()
      );
    });
    if (active) return active;
    const upcoming = flights
      .filter((flight) => new Date(effectiveDeparture(flight)).getTime() > now.getTime())
      .sort(
        (a, b) =>
          new Date(effectiveDeparture(a)).getTime() -
          new Date(effectiveDeparture(b)).getTime(),
      )[0];
    return upcoming ?? flights[0] ?? null;
  }, [activeFlight, flights, now]);

  const summaryText = useMemo(
    () =>
      buildCrewSummary({
        flights,
        rotations,
        windows,
        homeTimeZone: settings.homeTimeZone,
        activeFlightId,
        now,
      }),
    [flights, rotations, windows, settings.homeTimeZone, activeFlightId, now],
  );

  const refreshTargets = useMemo(() => {
    const nowMs = now.getTime();
    return flights
      .filter((flight) => {
        const departs = new Date(effectiveDeparture(flight)).getTime();
        const lands = new Date(effectiveArrival(flight)).getTime();
        return (
          Number.isFinite(departs) &&
          Number.isFinite(lands) &&
          flight.status !== 'cancelled' &&
          lands > nowMs - 6 * 3_600_000 &&
          departs < nowMs + 48 * 3_600_000
        );
      })
      .sort(
        (a, b) =>
          new Date(effectiveDeparture(a)).getTime() -
          new Date(effectiveDeparture(b)).getTime(),
      )
      .slice(0, 6);
  }, [flights, now]);

  const handleCopy = async () => {
    const copied = await copyTextToClipboard(summaryText);
    toast({
      title: copied ? t('crew.toast.copied.title') : t('crew.toast.copyFailed.title'),
      description: copied
        ? t('crew.toast.copied.desc')
        : t('crew.toast.copyFailed.desc'),
      variant: copied ? 'success' : 'error',
    });
  };

  const handleRefresh = async () => {
    if (!refreshTargets.length) {
      toast({
        title: t('crew.toast.nothing.title'),
        description: t('crew.toast.nothing.desc'),
        variant: 'info',
      });
      return;
    }

    setRefreshing(true);
    const updates: Flight[] = [];
    const changes: CrewAlert[] = [];
    let liveCount = 0;

    for (const flight of refreshTargets) {
      const outcome = await lookup(flight.number, flight.dateLocal);
      if (!outcome) continue;
      updates.push(outcome.flight);
      if (outcome.source === 'live') liveCount += 1;
      changes.push(...diffFlightAlerts([flight], [outcome.flight], new Date()));
    }

    if (updates.length) {
      saveFlights(updates);
    }

    if (changes.length) {
      setRefreshAlerts((previous) => {
        const map = new Map(previous.map((alert) => [alert.id, alert]));
        for (const alert of changes) map.set(alert.id, alert);
        return Array.from(map.values()).slice(-24);
      });
    }

    setRefreshing(false);
    toast({
      title: t(
        updates.length === 1
          ? 'crew.toast.refreshed.title.one'
          : 'crew.toast.refreshed.title.other',
        { count: updates.length },
      ),
      description: changes.length
        ? t(
            changes.length === 1
              ? 'crew.toast.refreshed.changes.one'
              : 'crew.toast.refreshed.changes.other',
            { count: changes.length },
          )
        : liveCount
          ? t('crew.toast.refreshed.live')
          : t('crew.toast.refreshed.demo'),
      variant: changes.length ? 'warning' : 'success',
    });
  };

  if (!flights.length) {
    return (
      <div className="space-y-5">
        <PageHeader
          eyebrow={t('crew.eyebrow')}
          title={t('crew.title')}
          description={t('crew.description.empty')}
        />
        <EmptyState
          icon={Users}
          title={t('crew.empty.title')}
          description={t('crew.empty.desc')}
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={loadDemoData}>
                <Users className="h-4 w-4" /> {t('common.loadDemoRotation')}
              </Button>
              <Link to="/track" className={buttonStyles({ variant: 'secondary' })}>
                {t('common.trackFlight')}
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={t('crew.eyebrow')}
        title={t('crew.title')}
        description={t('crew.description')}
        actions={
          <>
            <Badge
              variant={settings.demoMode ? 'gold' : 'emerald'}
              dot={settings.demoMode ? 'bg-ek-gold' : 'bg-emerald-500'}
            >
              {settings.demoMode ? t('crew.demoRotation') : t('crew.liveRotation')}
            </Badge>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleRefresh}
              loading={refreshing}
              icon={<RefreshCw className="h-3.5 w-3.5" />}
            >
              {t('crew.refreshFlights')}
            </Button>
            <Button
              variant="gold"
              size="sm"
              onClick={handleCopy}
              icon={<ClipboardCopy className="h-3.5 w-3.5" />}
            >
              {t('crew.copySummary')}
            </Button>
          </>
        }
      />

      {focusFlight ? (
        <section className="space-y-3" aria-label={t('a11y.flightInFocus')}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              {t('dash.flightInFocus')}
            </h2>
            <Link
              to="/track"
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 transition hover:text-ek-red dark:text-slate-400 dark:hover:text-ek-gold"
            >
              {t('crew.updateTimes')} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <FlightHero flight={focusFlight} />
          <FlightProgress flight={focusFlight} now={now} />
        </section>
      ) : null}

      {visibleAlerts.length > 0 ? (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>{t('crew.alerts.title')}</CardTitle>
              <CardDescription>
                {t('crew.alerts.desc')}
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="amber">{visibleAlerts.length}</Badge>
              {refreshAlerts.length > 0 ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setRefreshAlerts([])}
                >
                  {t('crew.clearUpdates')}
                </Button>
              ) : null}
            </div>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {visibleAlerts.map((alert) => {
                const tone = ALERT_LEVELS[alert.level];
                const Icon = alert.level === 'info' ? Info : TriangleAlert;
                return (
                  <li
                    key={alert.id}
                    className={cn('flex items-start gap-3 rounded-xl border p-3', tone.card)}
                  >
                    <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', tone.icon)} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-slate-900 dark:text-white">
                            {alert.title}
                          </p>
                          <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                            {alert.detail}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setDismissed((previous) => {
                              const next = new Set(previous);
                              next.add(alert.id);
                              return next;
                            })
                          }
                          aria-label={t('crew.dismiss', { title: alert.title })}
                          className="rounded-md p-1 text-slate-400 transition hover:bg-white/60 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400">
                        <Badge variant={tone.badge}>{t(tone.labelKey)}</Badge>
                        <span className="capitalize">{t(`crew.kind.${alert.kind}`)}</span>
                        {alert.flightId ? <span>{t('crew.savedOnBoard')}</span> : null}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>{t('crew.windows.title')}</CardTitle>
              <CardDescription>
                {t('crew.windows.desc')}
              </CardDescription>
            </div>
            <Badge
              variant={openWindows ? 'emerald' : 'neutral'}
              dot={openWindows ? 'bg-emerald-500' : undefined}
            >
              {openWindows
                ? t('crew.windows.open', { count: openWindows })
                : t('crew.windows.noneOpen')}
            </Badge>
          </CardHeader>
          <CardContent>
            {windows.length ? (
              <ul className="divide-y divide-sand-200 dark:divide-white/5">
                {windows.map((window) => (
                  <ContactWindowRow
                    key={window.id}
                    contactWindow={window}
                    now={now}
                    homeTimeZone={settings.homeTimeZone}
                  />
                ))}
              </ul>
            ) : (
              <div className="rounded-xl border border-dashed border-sand-300 p-5 text-center dark:border-slate-700">
                <CalendarClock className="mx-auto h-6 w-6 text-slate-400" />
                <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
                  {t('crew.windows.empty.title')}
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                  {t('crew.windows.empty.desc')}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              {t('crew.rotations.title')}
            </h2>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {t('crew.rotations.subtitle')}
            </span>
          </div>
          {rotations.length ? (
            rotations.map((rotation) => (
              <RotationCard
                key={rotation.key}
                rotation={rotation}
                now={now}
                homeTimeZone={settings.homeTimeZone}
              />
            ))
          ) : (
            <Card>
              <CardContent className="py-8 text-center">
                <Moon className="mx-auto h-6 w-6 text-slate-400" />
                <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
                  {t('crew.rotations.empty.title')}
                </p>
                <p className="mx-auto mt-1 max-w-sm text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                  {t('crew.rotations.empty.desc')}
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>{t('crew.summary.title')}</CardTitle>
            <CardDescription>
              {t('crew.summary.desc')}
            </CardDescription>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleCopy}
            icon={<ClipboardCopy className="h-3.5 w-3.5" />}
          >
            {t('common.copy')}
          </Button>
        </CardHeader>
        <CardContent>
          <pre className="overflow-x-auto whitespace-pre-wrap rounded-xl border border-sand-200 bg-sand-50/70 p-4 text-[11px] leading-relaxed text-slate-600 dark:border-white/5 dark:bg-white/[0.03] dark:text-slate-300">
            {summaryText}
          </pre>
        </CardContent>
      </Card>
    </div>
  );
}
