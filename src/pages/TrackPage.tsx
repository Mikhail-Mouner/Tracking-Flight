import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  BookmarkPlus,
  Info,
  RefreshCw,
  Search,
  TriangleAlert,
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
import { CardSkeleton } from '@/components/ui/Skeleton';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { DualTimeCard } from '@/components/flight/DualTimeCard';
import { FlightHero } from '@/components/flight/FlightHero';
import { FlightProgress } from '@/components/flight/FlightProgress';
import { TelemetryGrid } from '@/components/flight/TelemetryGrid';
import { TimesBreakdown } from '@/components/flight/TimesBreakdown';
import { useFlightApi } from '@/hooks/useFlightApi';
import { useI18n } from '@/hooks/useI18n';
import { useFlights, useSettings } from '@/hooks/useStore';
import { useNow } from '@/hooks/useNow';
import { formatDateShort, todayInZone, zoneDateKey } from '@/lib/datetime';
import { cn } from '@/lib/cn';

const QUICK_NUMBERS = ['EK201', 'EK202', 'EK412', 'EK413'];
const DAY = 86_400_000;

function Notice({
  tone,
  children,
}: {
  tone: 'info' | 'warning';
  children: React.ReactNode;
}) {
  const Icon = tone === 'warning' ? TriangleAlert : Info;
  return (
    <div
      className={cn(
        'flex items-start gap-2.5 rounded-xl border p-3.5 text-xs leading-relaxed',
        tone === 'warning'
          ? 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200'
          : 'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-900/60 dark:bg-sky-950/30 dark:text-sky-200',
      )}
      role="status"
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <p>{children}</p>
    </div>
  );
}

export function TrackPage() {
  const { t } = useI18n();
  const { settings } = useSettings();
  const { flights, activeFlight, saveFlight } = useFlights();
  const { lookup, reset, result, error, isLoading } = useFlightApi();
  const { toast } = useToast();
  const now = useNow(30_000);

  const [number, setNumber] = useState('');
  const [date, setDate] = useState(() => todayInZone(settings.homeTimeZone));
  const [preview, setPreview] = useState<Flight | null>(null);

  const displayFlight = result?.flight ?? (isLoading ? preview ?? activeFlight : preview ?? activeFlight);
  const isTracked = displayFlight
    ? flights.some((flight) => flight.id === displayFlight.id)
    : false;
  const showSkeleton = isLoading && !displayFlight;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setPreview(null);
    const outcome = await lookup(number, date);
    if (outcome) {
      toast({
        title: t('track.toast.found.title', { number: outcome.flight.number }),
        description:
          outcome.source === 'live'
            ? t('track.toast.found.live')
            : outcome.fallbackReason
              ? t('track.toast.found.demoFallback')
              : t('track.toast.found.demo'),
        variant: outcome.source === 'live' ? 'success' : 'info',
      });
    }
  };

  const handleSave = (flight: Flight) => {
    saveFlight(flight);
    toast({
      title: isTracked
        ? t('track.toast.updated.title', { number: flight.number })
        : t('track.toast.saved.title', { number: flight.number }),
      description: t('track.toast.saved.desc'),
      variant: 'success',
    });
  };

  const handleRefresh = async (flight: Flight) => {
    const outcome = await lookup(flight.number, flight.dateLocal);
    if (!outcome) return;
    if (flights.some((item) => item.id === outcome.flight.id)) {
      saveFlight(outcome.flight);
    }
    toast({
      title: t('track.toast.refreshed.title', { number: outcome.flight.number }),
      description:
        outcome.source === 'live'
          ? t('track.toast.refreshed.live')
          : t('track.toast.refreshed.demo'),
      variant: outcome.source === 'live' ? 'success' : 'info',
    });
  };

  const setRelativeDate = (offsetDays: number) => {
    setDate(zoneDateKey(new Date(Date.now() + offsetDays * DAY), settings.homeTimeZone));
  };

  const openSaved = (flight: Flight) => {
    setPreview(flight);
    setNumber(flight.number);
    setDate(flight.dateLocal);
    reset();
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={t('track.eyebrow')}
        title={t('track.title')}
        description={t('track.description')}
        actions={
          <Badge
            variant={settings.demoMode ? 'gold' : 'emerald'}
            dot={settings.demoMode ? 'bg-ek-gold' : 'bg-emerald-500'}
          >
            {settings.demoMode ? t('dash.demoMode') : t('track.liveApi')}
          </Badge>
        }
      />

      <Card>
        <CardContent className="pt-5 sm:pt-6">
          <form
            onSubmit={submit}
            className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_11rem_auto] sm:items-end"
          >
            <Input
              label={t('track.flightNumber')}
              placeholder="EK201"
              value={number}
              onChange={(event) => setNumber(event.target.value)}
              icon={<Search className="h-4 w-4" />}
              autoComplete="off"
              spellCheck={false}
              hint={t('track.flightNumberHint')}
            />
            <Input
              label={t('track.departureDate')}
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
            <Button type="submit" loading={isLoading} className="h-12">
              <Search className="h-4 w-4" /> {t('track.lookup')}
            </Button>
          </form>

          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="font-semibold">{t('track.quickPicks')}</span>
            {QUICK_NUMBERS.map((quick) => (
              <button
                key={quick}
                type="button"
                onClick={() => setNumber(quick)}
                className="rounded-full border border-sand-300 bg-white/70 px-2.5 py-1 font-semibold text-slate-600 transition hover:border-ek-red/40 hover:text-ek-red dark:border-slate-700 dark:bg-white/5 dark:text-slate-300 dark:hover:border-ek-gold/40 dark:hover:text-ek-gold"
              >
                {quick}
              </button>
            ))}
            <span className="mx-1 h-3 w-px bg-sand-300 dark:bg-slate-700" />
            <button
              type="button"
              onClick={() => setRelativeDate(0)}
              className="font-semibold underline-offset-2 hover:text-ek-red hover:underline dark:hover:text-ek-gold"
            >
              {t('track.today')}
            </button>
            <button
              type="button"
              onClick={() => setRelativeDate(1)}
              className="font-semibold underline-offset-2 hover:text-ek-red hover:underline dark:hover:text-ek-gold"
            >
              {t('track.tomorrow')}
            </button>
          </div>

          {flights.length > 0 ? (
            <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-sand-200 pt-3 text-[11px] dark:border-white/5">
              <span className="font-semibold text-slate-500 dark:text-slate-400">
                {t('track.onYourBoard')}
              </span>
              {[...flights]
                .sort(
                  (a, b) =>
                    new Date(b.departure.times.scheduledUtc).getTime() -
                    new Date(a.departure.times.scheduledUtc).getTime(),
                )
                .slice(0, 6)
                .map((flight) => (
                  <button
                    key={flight.id}
                    type="button"
                    onClick={() => openSaved(flight)}
                    className={cn(
                      'rounded-full border px-2.5 py-1 font-semibold transition',
                      displayFlight?.id === flight.id
                        ? 'border-ek-red/40 bg-ek-red/10 text-ek-red dark:border-ek-gold/40 dark:bg-ek-gold/10 dark:text-ek-gold'
                        : 'border-sand-300 bg-white/70 text-slate-600 hover:border-ek-red/40 dark:border-slate-700 dark:bg-white/5 dark:text-slate-300',
                    )}
                  >
                    {flight.number}
                    <span className="ms-1 font-normal text-slate-400">
                      {formatDateShort(flight.dateLocal + 'T12:00:00Z', 'UTC')}
                    </span>
                  </button>
                ))}
            </div>
          ) : null}
        </CardContent>
      </Card>

      {error ? (
        <Notice tone="warning">{error.message}</Notice>
      ) : null}

      {result?.notice ? <Notice tone="info">{result.notice}</Notice> : null}

      {showSkeleton ? <CardSkeleton /> : null}

      {displayFlight ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              {result ? t('track.lookupResult') : t('track.savedFlight')}
            </h2>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {isTracked ? t('track.alreadyOnBoard') : t('track.notSaved')}
            </span>
          </div>

          <FlightHero
            flight={displayFlight}
            actions={
              <>
                <Button
                  variant="gold"
                  size="sm"
                  onClick={() => handleSave(displayFlight)}
                  icon={<BookmarkPlus className="h-3.5 w-3.5" />}
                >
                  {isTracked ? t('track.updateSaved') : t('track.saveToMyFlights')}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleRefresh(displayFlight)}
                  loading={isLoading}
                  icon={<RefreshCw className="h-3.5 w-3.5" />}
                  className="border-white/25 bg-white/10 text-white hover:bg-white/15 dark:border-white/25 dark:bg-white/10 dark:text-white dark:hover:bg-white/15"
                >
                  {t('track.refreshLive')}
                </Button>
                <Link
                  to="/crew-view"
                  className={buttonStyles({
                    variant: 'ghost',
                    size: 'sm',
                    className: 'text-white/80 hover:bg-white/10 hover:text-white',
                  })}
                >
                  {t('common.crewView')}
                </Link>
              </>
            }
          />

          <FlightProgress flight={displayFlight} now={now} />

          <div className="grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
            <DualTimeCard flight={displayFlight} homeTimeZone={settings.homeTimeZone} />
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>{t('track.flightDetails')}</CardTitle>
                  <CardDescription>
                    {displayFlight.source === 'live'
                      ? t('track.livePayload')
                      : t('track.demoPayload')}
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <TelemetryGrid flight={displayFlight} now={now} />
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>{t('track.scheduledVsActual')}</CardTitle>
                <CardDescription>{t('track.scheduledVsActualDesc')}</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <TimesBreakdown flight={displayFlight} />
            </CardContent>
          </Card>
        </>
      ) : !showSkeleton ? (
        <Card className="border-dashed">
          <CardContent className="space-y-3 py-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-ek-red/10 text-ek-red dark:bg-ek-gold/15 dark:text-ek-gold">
              <PlaneTakeoffIcon />
            </div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {t('track.ready.title')}
            </h2>
            <p className="mx-auto max-w-md text-sm leading-relaxed text-slate-500 dark:text-slate-400">
              {t('track.ready.desc')}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={() => setNumber('EK201')} variant="secondary" size="sm">
                {t('track.tryEk201')}
              </Button>
              {activeFlight ? (
                <Button onClick={() => openSaved(activeFlight)} size="sm">
                  {t('track.openFlight', { number: activeFlight.number })}
                </Button>
              ) : null}
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

function PlaneTakeoffIcon() {
  return <Search className="h-6 w-6" />;
}
