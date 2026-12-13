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
        title: `${outcome.flight.number} found`,
        description:
          outcome.source === 'live'
            ? 'Live AeroDataBox data loaded.'
            : `Demo data loaded${outcome.fallbackReason ? ' (live unavailable)' : ''}.`,
        variant: outcome.source === 'live' ? 'success' : 'info',
      });
    }
  };

  const handleSave = (flight: Flight) => {
    saveFlight(flight);
    toast({
      title: isTracked ? `${flight.number} updated` : `${flight.number} saved`,
      description: 'Your dashboard and crew view now include this flight.',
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
      title: `${outcome.flight.number} refreshed`,
      description:
        outcome.source === 'live'
          ? 'Live status, gates, and times updated.'
          : 'Demo status refreshed. Add an API key for live updates.',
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
        eyebrow="Live lookup"
        title="Track a flight"
        description="Look up any Emirates flight by number and local departure date. Times appear in both airport and home time zones."
        actions={
          <Badge
            variant={settings.demoMode ? 'gold' : 'emerald'}
            dot={settings.demoMode ? 'bg-ek-gold' : 'bg-emerald-500'}
          >
            {settings.demoMode ? 'Demo mode' : 'Live API'}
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
              label="Flight number"
              placeholder="EK201"
              value={number}
              onChange={(event) => setNumber(event.target.value)}
              icon={<Search className="h-4 w-4" />}
              autoComplete="off"
              spellCheck={false}
              hint="EK203, ek 203, or just 203"
            />
            <Input
              label="Departure date"
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
            <Button type="submit" loading={isLoading} className="h-12">
              <Search className="h-4 w-4" /> Look up
            </Button>
          </form>

          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="font-semibold">Quick picks</span>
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
              Today
            </button>
            <button
              type="button"
              onClick={() => setRelativeDate(1)}
              className="font-semibold underline-offset-2 hover:text-ek-red hover:underline dark:hover:text-ek-gold"
            >
              Tomorrow
            </button>
          </div>

          {flights.length > 0 ? (
            <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-sand-200 pt-3 text-[11px] dark:border-white/5">
              <span className="font-semibold text-slate-500 dark:text-slate-400">
                On your board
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
                    <span className="ml-1 font-normal text-slate-400">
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
              {result ? 'Lookup result' : 'Saved flight'}
            </h2>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {isTracked ? 'Already on your board' : 'Not saved yet'}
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
                  {isTracked ? 'Update saved flight' : 'Save to my flights'}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleRefresh(displayFlight)}
                  loading={isLoading}
                  icon={<RefreshCw className="h-3.5 w-3.5" />}
                  className="border-white/25 bg-white/10 text-white hover:bg-white/15 dark:border-white/25 dark:bg-white/10 dark:text-white dark:hover:bg-white/15"
                >
                  Refresh live status
                </Button>
                <Link
                  to="/crew-view"
                  className={buttonStyles({
                    variant: 'ghost',
                    size: 'sm',
                    className: 'text-white/80 hover:bg-white/10 hover:text-white',
                  })}
                >
                  Crew view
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
                  <CardTitle>Flight details</CardTitle>
                  <CardDescription>
                    {displayFlight.source === 'live' ? 'Live AeroDataBox payload' : 'Simulated demo payload'}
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
                <CardTitle>Scheduled vs actual</CardTitle>
                <CardDescription>
                  Latest known times, each formatted in its airport's zone.
                </CardDescription>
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
              Ready when you are
            </h2>
            <p className="mx-auto max-w-md text-sm leading-relaxed text-slate-500 dark:text-slate-400">
              Try EK201 on the demo board, or enter a real Emirates flight number and
              local departure date. Save a result to unlock history and crew view.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={() => setNumber('EK201')} variant="secondary" size="sm">
                Try EK201
              </Button>
              {activeFlight ? (
                <Button onClick={() => openSaved(activeFlight)} size="sm">
                  Open {activeFlight.number}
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
