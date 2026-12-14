import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronRight,
  History,
  NotebookPen,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import type { FlightStatusKey, TrackedFlight } from '@/types/flight';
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
import { Dialog } from '@/components/ui/Dialog';
import { Drawer } from '@/components/ui/Drawer';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Stat } from '@/components/ui/Stat';
import { StaggerGroup, StaggerItem } from '@/components/ui/Stagger';
import { useToast } from '@/components/ui/Toast';
import { DayOffsetBadge } from '@/components/flight/DayOffsetBadge';
import { FlightHero } from '@/components/flight/FlightHero';
import { FlightProgress } from '@/components/flight/FlightProgress';
import { StatusBadge } from '@/components/flight/StatusBadge';
import { TelemetryGrid } from '@/components/flight/TelemetryGrid';
import { TimesBreakdown } from '@/components/flight/TimesBreakdown';
import { useFlights, useSettings } from '@/hooks/useStore';
import { useI18n } from '@/hooks/useI18n';
import { useNow } from '@/hooks/useNow';
import {
  availableMonths,
  buildSummaryForMonth,
} from '@/lib/summary';
import {
  dayOffsetBetweenZones,
  flightDurationMinutes,
  formatDateLong,
  formatDateShort,
  formatDuration,
  formatInZone,
  formatTime,
  monthKeyFromDate,
  monthLabel,
  routeLabel,
  zoneAbbreviation,
} from '@/lib/datetime';
import { STATUS_META } from '@/lib/status';

type StatusFilter = 'all' | FlightStatusKey;
type SortKey = 'newest' | 'oldest' | 'longest';

const STATUS_OPTIONS: { value: StatusFilter; labelKey: string }[] = [
  { value: 'all', labelKey: 'hist.allStatuses' },
  ...(Object.keys(STATUS_META) as FlightStatusKey[]).map((key) => ({
    value: key as StatusFilter,
    labelKey: `status.${key}`,
  })),
];

function FlightDateBlock({ flight }: { flight: TrackedFlight }) {
  const zone = flight.departure.airport.timeZone;
  const iso = flight.departure.times.scheduledUtc;
  return (
    <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-sand-100 dark:bg-white/5">
      <span className="text-[9px] font-bold uppercase text-ek-red dark:text-ek-gold">
        {formatInZone(iso, zone, 'MMM')}
      </span>
      <span className="text-sm font-extrabold leading-none text-slate-900 dark:text-white">
        {formatInZone(iso, zone, 'd')}
      </span>
      <span className="mt-0.5 text-[8px] font-semibold uppercase text-slate-400">
        {formatInZone(iso, zone, 'EEE')}
      </span>
    </div>
  );
}

export function HistoryPage() {
  const { t } = useI18n();
  const { settings } = useSettings();
  const { flights, activeFlightId, deleteFlight, setActiveFlight, updateNote, loadDemoData } =
    useFlights();
  const { toast } = useToast();
  const now = useNow(300_000);

  const currentMonth = monthKeyFromDate(now, settings.homeTimeZone);
  const [month, setMonth] = useState(currentMonth);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sort, setSort] = useState<SortKey>('newest');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<TrackedFlight | null>(null);

  const months = useMemo(() => {
    const set = new Set(availableMonths(flights));
    set.add(monthKeyFromDate(now, settings.homeTimeZone));
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [flights, now, settings.homeTimeZone]);

  const effectiveMonth = months.includes(month) ? month : currentMonth;
  const summary = useMemo(
    () => buildSummaryForMonth(flights, effectiveMonth),
    [flights, effectiveMonth],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const matches = summary.flights.filter((flight) => {
      if (statusFilter !== 'all' && flight.status !== statusFilter) return false;
      if (!needle) return true;
      const haystack = [
        flight.number,
        routeLabel(flight),
        flight.departure.airport.city,
        flight.arrival.airport.city,
        flight.departure.airport.name,
        flight.arrival.airport.name,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(needle);
    });

    return matches.sort((a, b) => {
      if (sort === 'longest') return flightDurationMinutes(b) - flightDurationMinutes(a);
      const delta =
        new Date(a.departure.times.scheduledUtc).getTime() -
        new Date(b.departure.times.scheduledUtc).getTime();
      return sort === 'oldest' ? delta : -delta;
    });
  }, [summary.flights, query, statusFilter, sort]);

  const selected = selectedId
    ? flights.find((flight) => flight.id === selectedId) ?? null
    : null;

  const openFlight = (flight: TrackedFlight) => {
    setSelectedId(flight.id);
    setNote(flight.note ?? '');
  };

  const handleSaveNote = () => {
    if (!selected) return;
    updateNote(selected.id, note);
    toast({
      title: t('hist.noteSaved.title'),
      description: t('hist.noteSaved.desc', { number: selected.number }),
      variant: 'success',
    });
  };

  const handleSetActive = () => {
    if (!selected) return;
    setActiveFlight(selected.id);
    toast({
      title: t('hist.focusSet.title', { number: selected.number }),
      description: t('hist.focusSet.desc'),
      variant: 'success',
    });
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    deleteFlight(deleteTarget.id);
    toast({
      title: t('hist.removed.title', { number: deleteTarget.number }),
      description: t('hist.removed.desc'),
      variant: 'info',
    });
    setDeleteTarget(null);
    setSelectedId(null);
  };

  const filtersActive = Boolean(query.trim()) || statusFilter !== 'all' || sort !== 'newest';

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={t('hist.eyebrow')}
        title={t('hist.title')}
        description={t('hist.description')}
        actions={
          <Link to="/track" className={buttonStyles({ size: 'sm' })}>
            <Search className="h-3.5 w-3.5" /> {t('common.trackFlight')}
          </Link>
        }
      />

      {flights.length === 0 ? (
        <EmptyState
          icon={History}
          title={t('hist.empty.title')}
          description={t('hist.empty.desc')}
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={loadDemoData}>{t('common.loadDemoFlights')}</Button>
              <Link to="/track" className={buttonStyles({ variant: 'secondary' })}>
                {t('common.trackFlight')}
              </Link>
            </div>
          }
        />
      ) : (
        <>
          <Card>
            <CardHeader>
              <div>
                <CardTitle>{summary.label}</CardTitle>
                <CardDescription>
                  {t(
                    summary.flightCount === 1
                      ? 'hist.trackedLegs.one'
                      : 'hist.trackedLegs.other',
                    { count: summary.flightCount },
                  )}
                </CardDescription>
              </div>
              <Select
                aria-label={t('hist.chooseMonth')}
                value={effectiveMonth}
                onChange={(event) => setMonth(event.target.value)}
                className="h-9 w-44 text-xs"
              >
                {months.map((key) => (
                  <option key={key} value={key}>
                    {monthLabel(key)}
                  </option>
                ))}
              </Select>
            </CardHeader>
            <CardContent>
              <StaggerGroup className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <StaggerItem>
                  <Stat
                    label={t('hist.stat.flights')}
                    value={summary.flightCount}
                    hint={t('hist.stat.savedLegs')}
                  />
                </StaggerItem>
                <StaggerItem>
                  <Stat
                    label={t('dash.blockHours')}
                    value={formatDuration(summary.totalMinutes)}
                  />
                </StaggerItem>
                <StaggerItem>
                  <Stat
                    label={t('dash.averageLeg')}
                    value={formatDuration(summary.averageMinutes)}
                  />
                </StaggerItem>
                <StaggerItem>
                  <Stat
                    label={t('dash.longestLeg')}
                    value={formatDuration(summary.longestMinutes)}
                  />
                </StaggerItem>
              </StaggerGroup>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-5 sm:pt-6">
              <div className="grid gap-2.5 sm:grid-cols-[minmax(0,1fr)_10rem_10rem]">
                <Input
                  placeholder={t('hist.searchPlaceholder')}
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  icon={<Search className="h-4 w-4" />}
                  aria-label={t('hist.searchAria')}
                  className="h-10"
                />
                <Select
                  aria-label={t('hist.filterStatus')}
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
                  className="h-10"
                >
                  {STATUS_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {t(option.labelKey)}
                    </option>
                  ))}
                </Select>
                <Select
                  aria-label={t('hist.sortAria')}
                  value={sort}
                  onChange={(event) => setSort(event.target.value as SortKey)}
                  className="h-10"
                >
                  <option value="newest">{t('hist.sort.newest')}</option>
                  <option value="oldest">{t('hist.sort.oldest')}</option>
                  <option value="longest">{t('hist.sort.longest')}</option>
                </Select>
              </div>
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <span>
                  {t('hist.showing', {
                    shown: filtered.length,
                    total: summary.flightCount,
                    month: summary.label,
                  })}
                </span>
                {filtersActive ? (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setStatusFilter('all');
                      setSort('newest');
                    }}
                    className="font-semibold text-ek-red hover:underline dark:text-ek-gold"
                  >
                    {t('hist.clearFilters')}
                  </button>
                ) : null}
              </div>
            </CardContent>
          </Card>

          {summary.flightCount === 0 ? (
            <EmptyState
              icon={History}
              title={t('hist.emptyMonth.title', { month: summary.label })}
              description={t('hist.emptyMonth.desc')}
              action={
                <Link to="/track" className={buttonStyles({ size: 'sm' })}>
                  {t('common.trackFlight')}
                </Link>
              }
            />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={Search}
              title={t('hist.noMatch.title')}
              description={t('hist.noMatch.desc')}
            />
          ) : (
            <Card>
              <div className="hidden md:block">
                <div className="grid grid-cols-[6.5rem_minmax(0,1fr)_10rem_7rem_5rem_1.25rem] items-center gap-3 border-b border-sand-200 px-5 py-2.5 text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:border-white/5">
                  <span>{t('hist.col.date')}</span>
                  <span>{t('hist.col.flight')}</span>
                  <span>{t('hist.col.times')}</span>
                  <span>{t('hist.col.status')}</span>
                  <span>{t('hist.col.block')}</span>
                  <span className="sr-only">{t('common.open')}</span>
                </div>
                <div className="divide-y divide-sand-200 dark:divide-white/5">
                  <AnimatePresence initial={false}>
                    {filtered.map((flight) => {
                      const depZone = flight.departure.airport.timeZone;
                      const arrZone = flight.arrival.airport.timeZone;
                      const dep = flight.departure.times.scheduledUtc;
                      const arr = flight.arrival.times.scheduledUtc;
                      return (
                        <motion.button
                          layout
                          key={flight.id}
                          type="button"
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                          onClick={() => openFlight(flight)}
                          className="grid w-full grid-cols-[6.5rem_minmax(0,1fr)_10rem_7rem_5rem_1.25rem] items-center gap-3 px-5 py-3 text-start transition hover:bg-sand-50/80 dark:hover:bg-white/[0.03]"
                      >
                        <FlightDateBlock flight={flight} />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2">
                            <span className="text-sm font-bold text-slate-900 dark:text-white">
                              {flight.number}
                            </span>
                            <span className="text-xs font-semibold text-slate-400">
                              {routeLabel(flight)}
                            </span>
                            {flight.id === activeFlightId ? (
                              <Badge variant="red">{t('hist.inFocus')}</Badge>
                            ) : null}
                            {flight.note ? (
                              <NotebookPen className="h-3 w-3 text-ek-gold" />
                            ) : null}
                          </div>
                          <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                            {flight.departure.airport.city} → {flight.arrival.airport.city}
                            {flight.aircraft?.model ? ` · ${flight.aircraft.model}` : ''}
                          </p>
                        </div>
                        <div className="tnum text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                          <div>
                            {formatTime(dep, depZone)}{' '}
                            <span className="text-[9px] text-slate-400">
                              {zoneAbbreviation(dep, depZone)}
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            {formatTime(arr, arrZone)}{' '}
                            <span className="text-[9px] text-slate-400">
                              {zoneAbbreviation(arr, arrZone)}
                            </span>
                            <DayOffsetBadge
                              offset={dayOffsetBetweenZones(arr, arrZone, depZone)}
                            />
                          </div>
                        </div>
                        <StatusBadge status={flight.status} />
                        <span className="tnum text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          {formatDuration(flightDurationMinutes(flight))}
                        </span>
                        <ChevronRight className="h-4 w-4 text-slate-300 dark:text-slate-600" />
                        </motion.button>
                      );
                    })}
                  </AnimatePresence>
                </div>
              </div>

              <div className="divide-y divide-sand-200 dark:divide-white/5 md:hidden">
                <AnimatePresence initial={false}>
                  {filtered.map((flight) => {
                    const depZone = flight.departure.airport.timeZone;
                    const arrZone = flight.arrival.airport.timeZone;
                    return (
                      <motion.button
                        layout
                        key={flight.id}
                        type="button"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                        onClick={() => openFlight(flight)}
                        className="flex w-full items-start gap-3 p-4 text-start transition hover:bg-sand-50/80 dark:hover:bg-white/[0.03]"
                      >
                      <FlightDateBlock flight={flight} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2">
                          <span className="text-sm font-bold text-slate-900 dark:text-white">
                            {flight.number}
                          </span>
                          <span className="text-[11px] font-semibold text-slate-400">
                            {routeLabel(flight)}
                          </span>
                          {flight.note ? (
                            <NotebookPen className="h-3 w-3 text-ek-gold" />
                          ) : null}
                        </div>
                        <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                          {flight.departure.airport.city} → {flight.arrival.airport.city}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <StatusBadge status={flight.status} />
                          <span className="tnum text-[10px] text-slate-500 dark:text-slate-400">
                            {formatTime(flight.departure.times.scheduledUtc, depZone)}{' '}
                            {zoneAbbreviation(flight.departure.times.scheduledUtc, depZone)} →{' '}
                            {formatTime(flight.arrival.times.scheduledUtc, arrZone)}{' '}
                            {zoneAbbreviation(flight.arrival.times.scheduledUtc, arrZone)}
                          </span>
                          <span className="tnum text-[10px] font-semibold text-slate-500">
                            {formatDuration(flightDurationMinutes(flight))}
                          </span>
                        </div>
                      </div>
                      <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-slate-300 dark:text-slate-600" />
                      </motion.button>
                    );
                  })}
                </AnimatePresence>
              </div>
            </Card>
          )}
        </>
      )}

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected ? t('hist.detailsTitle', { number: selected.number }) : t('hist.details')}
        description={
          selected
            ? `${routeLabel(selected)} · ${formatDateLong(
                selected.departure.times.scheduledUtc,
                selected.departure.airport.timeZone,
              )}`
            : undefined
        }
        footer={
          selected ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button
                variant="danger"
                size="sm"
                onClick={() => {
                  setDeleteTarget(selected);
                  setSelectedId(null);
                }}
                icon={<Trash2 className="h-3.5 w-3.5" />}
              >
                {t('common.delete')}
              </Button>
              <div className="flex flex-wrap gap-2">
                <Link
                  to="/crew-view"
                  className={buttonStyles({ variant: 'secondary', size: 'sm' })}
                >
                  <Users className="h-3.5 w-3.5" /> {t('common.crewView')}
                </Link>
                <Button size="sm" onClick={handleSetActive}>
                  {t('hist.setFocus')}
                </Button>
              </div>
            </div>
          ) : null
        }
      >
        {selected ? (
          <div className="space-y-4">
            <FlightHero flight={selected} compact />
            <FlightProgress flight={selected} />

            <section>
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {t('hist.times')}
              </h3>
              <TimesBreakdown flight={selected} />
            </section>

            <section>
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {t('hist.detailsSection')}
              </h3>
              <TelemetryGrid flight={selected} />
            </section>

            <section>
              <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                <NotebookPen className="h-3.5 w-3.5" /> {t('hist.note')}
              </h3>
              <textarea
                value={note}
                onChange={(event) => setNote(event.target.value)}
                rows={3}
                placeholder={t('hist.notePlaceholder')}
                className="w-full rounded-xl border border-sand-300 bg-white/80 px-3.5 py-2.5 text-sm text-slate-900 shadow-sm transition placeholder:text-slate-400 focus:border-ek-red focus:outline-none focus:ring-2 focus:ring-ek-red/20 dark:border-slate-700 dark:bg-white/5 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-ek-gold dark:focus:ring-ek-gold/20"
              />
              <div className="mt-2 flex items-center justify-between gap-2">
                <p className="text-[10px] text-slate-400">
                  {t('hist.savedLocally', {
                    date: formatDateShort(selected.savedAt, settings.homeTimeZone),
                  })}
                </p>
                <Button size="sm" variant="secondary" onClick={handleSaveNote}>
                  {t('hist.saveNote')}
                </Button>
              </div>
            </section>
          </div>
        ) : null}
      </Drawer>

      <Dialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={t('hist.deleteTitle')}
        description={
          deleteTarget
            ? t('hist.deleteDesc', {
                number: deleteTarget.number,
                date: formatDateShort(
                  deleteTarget.departure.times.scheduledUtc,
                  deleteTarget.departure.airport.timeZone,
                ),
              })
            : undefined
        }
        size="sm"
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setDeleteTarget(null)}>
              {t('common.cancel')}
            </Button>
            <Button variant="danger" size="sm" onClick={confirmDelete}>
              {t('hist.deleteFlight')}
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {t('hist.deleteWarn')}
        </p>
      </Dialog>
    </div>
  );
}
