import type {
  ContactWindow,
  CrewAlert,
  CrewAlertLevel,
  Rotation,
} from '@/types/crew';
import type { Flight, TrackedFlight } from '@/types/flight';
import {
  effectiveArrival,
  effectiveDeparture,
  flightDelayMinutes,
  flightProgress,
  formatCountdown,
  formatTime,
  minutesBetween,
  toDate,
  zoneAbbreviation,
} from '@/lib/datetime';
import { t } from '@/lib/i18n';

const MINUTE = 60_000;
const HOUR = 3_600_000;

const LEVEL_RANK: Record<CrewAlertLevel, number> = {
  critical: 0,
  warning: 1,
  info: 2,
};

function sortAlerts(alerts: CrewAlert[]): CrewAlert[] {
  return alerts.sort((a, b) => {
    const rank = LEVEL_RANK[a.level] - LEVEL_RANK[b.level];
    if (rank !== 0) return rank;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

export function buildOperationalAlerts(
  flights: TrackedFlight[],
  rotations: Rotation[],
  windows: ContactWindow[],
  now: Date = new Date(),
): CrewAlert[] {
  const nowMs = now.getTime();
  const createdAt = now.toISOString();
  const alerts: CrewAlert[] = [];

  for (const flight of flights) {
    const departs = toDate(effectiveDeparture(flight));
    const lands = toDate(effectiveArrival(flight));
    if (!departs || !lands) continue;

    const relevant =
      lands.getTime() > nowMs - 6 * HOUR && departs.getTime() < nowMs + 48 * HOUR;
    if (!relevant) continue;

    if (flight.status === 'cancelled') {
      alerts.push({
        id: `cancelled-${flight.id}`,
        level: 'critical',
        kind: 'cancelled',
        title: t('alt.cancelled.title', { number: flight.number }),
        detail: t('alt.cancelled.detail'),
        createdAt,
        flightId: flight.id,
      });
      continue;
    }

    const delay = flightDelayMinutes(flight);
    if (delay >= 30 && flight.status !== 'landed') {
      alerts.push({
        id: `delay-${flight.id}-${delay}`,
        level: 'warning',
        kind: 'delay',
        title: t('alt.delay.title', { number: flight.number, minutes: delay }),
        detail: t('alt.delay.detail', {
          time: formatTime(effectiveDeparture(flight), flight.departure.airport.timeZone),
          zone: zoneAbbreviation(effectiveDeparture(flight), flight.departure.airport.timeZone),
          iata: flight.departure.airport.iata,
        }),
        createdAt,
        flightId: flight.id,
      });
    }

    const untilDeparture = departs.getTime() - nowMs;
    if (untilDeparture > 0 && untilDeparture <= 3 * HOUR && flight.status !== 'landed') {
      alerts.push({
        id: `departure-${flight.id}`,
        level: 'info',
        kind: 'departure',
        title: t('alt.departure.title', {
          number: flight.number,
          time: formatCountdown(untilDeparture),
        }),
        detail: t('alt.departure.detail', {
          city: flight.departure.airport.city,
          iata: flight.departure.airport.iata,
        }),
        createdAt,
        flightId: flight.id,
      });
    }

    const progress = flightProgress(flight, now);
    if (progress.phase === 'air' && progress.remainingMinutes <= 60) {
      alerts.push({
        id: `landing-${flight.id}`,
        level: 'info',
        kind: 'landing',
        title: t('alt.landing.title', {
          number: flight.number,
          time: formatCountdown(progress.remainingMinutes * MINUTE),
        }),
        detail: t('alt.landing.detail', {
          city: flight.arrival.airport.city,
          iata: flight.arrival.airport.iata,
        }),
        createdAt,
        flightId: flight.id,
      });
    }
  }

  for (const rotation of rotations) {
    if (rotation.phase !== 'active') continue;
    const untilEnd = new Date(rotation.layoverEnd).getTime() - nowMs;
    if (untilEnd > 0 && untilEnd <= 4 * HOUR) {
      alerts.push({
        id: `layover-end-${rotation.key}`,
        level: 'warning',
        kind: 'layover',
        title: t('alt.layoverEnd.title', { city: rotation.station.city }),
        detail: t('alt.layoverEnd.detail', {
          number: rotation.inbound.number,
          time: formatCountdown(untilEnd),
        }),
        createdAt,
      });
    }
  }

  for (const contactWindow of windows) {
    const start = new Date(contactWindow.startUtc).getTime();
    const end = new Date(contactWindow.endUtc).getTime();
    if (nowMs < start || nowMs > end) continue;
    alerts.push({
      id: `window-open-${contactWindow.id}`,
      level: 'info',
      kind: 'contact',
      title: t('alt.windowOpen.title', { city: contactWindow.stationCity }),
      detail: t('alt.windowOpen.detail', {
        title: contactWindow.title,
        time: formatTime(contactWindow.endUtc, contactWindow.timeZone),
        zone: zoneAbbreviation(contactWindow.endUtc, contactWindow.timeZone),
      }),
      createdAt,
    });
  }

  return sortAlerts(alerts);
}

function timeLabel(iso: string, timeZone: string): string {
  return `${formatTime(iso, timeZone)} ${zoneAbbreviation(iso, timeZone)}`;
}

/**
 * Compares a freshly refreshed flight with the saved copy and produces
 * family-facing change alerts for gates, terminals, times, and status.
 */
export function diffFlightAlerts(
  previous: TrackedFlight[],
  next: Flight[],
  now: Date = new Date(),
): CrewAlert[] {
  const previousMap = new Map(previous.map((flight) => [flight.id, flight]));
  const createdAt = now.toISOString();
  const stamp = now.getTime();
  const alerts: CrewAlert[] = [];

  for (const flight of next) {
    const before = previousMap.get(flight.id);
    if (!before) continue;

    const depZone = flight.departure.airport.timeZone;
    const arrZone = flight.arrival.airport.timeZone;

    if (
      before.departure.gate &&
      flight.departure.gate &&
      before.departure.gate !== flight.departure.gate
    ) {
      alerts.push({
        id: `gate-dep-${flight.id}-${stamp}`,
        level: 'warning',
        kind: 'gate',
        title: t('alt.gateDep.title', { number: flight.number }),
        detail: t('alt.gate.detail', {
          iata: before.departure.airport.iata,
          from: before.departure.gate,
          to: flight.departure.gate,
        }),
        createdAt,
        flightId: flight.id,
      });
    }

    if (
      before.arrival.gate &&
      flight.arrival.gate &&
      before.arrival.gate !== flight.arrival.gate
    ) {
      alerts.push({
        id: `gate-arr-${flight.id}-${stamp}`,
        level: 'warning',
        kind: 'gate',
        title: t('alt.gateArr.title', { number: flight.number }),
        detail: t('alt.gate.detail', {
          iata: before.arrival.airport.iata,
          from: before.arrival.gate,
          to: flight.arrival.gate,
        }),
        createdAt,
        flightId: flight.id,
      });
    }

    if (
      before.departure.terminal &&
      flight.departure.terminal &&
      before.departure.terminal !== flight.departure.terminal
    ) {
      alerts.push({
        id: `terminal-dep-${flight.id}-${stamp}`,
        level: 'warning',
        kind: 'gate',
        title: t('alt.termDep.title', { number: flight.number }),
        detail: t('alt.term.detail', {
          iata: before.departure.airport.iata,
          from: before.departure.terminal,
          to: flight.departure.terminal,
        }),
        createdAt,
        flightId: flight.id,
      });
    }

    if (
      before.arrival.terminal &&
      flight.arrival.terminal &&
      before.arrival.terminal !== flight.arrival.terminal
    ) {
      alerts.push({
        id: `terminal-arr-${flight.id}-${stamp}`,
        level: 'warning',
        kind: 'gate',
        title: t('alt.termArr.title', { number: flight.number }),
        detail: t('alt.term.detail', {
          iata: before.arrival.airport.iata,
          from: before.arrival.terminal,
          to: flight.arrival.terminal,
        }),
        createdAt,
        flightId: flight.id,
      });
    }

    if (before.status !== flight.status && flight.status !== 'unknown') {
      const was = t(`status.${before.status}`);
      const nowLabel = t(`status.${flight.status}`);
      alerts.push({
        id: `status-${flight.id}-${stamp}`,
        level:
          flight.status === 'cancelled' || flight.status === 'diverted'
            ? 'critical'
            : flight.status === 'delayed'
              ? 'warning'
              : 'info',
        kind: 'status',
        title: t('alt.status.title', { number: flight.number, status: nowLabel }),
        detail: t('alt.status.detail', { status: was }),
        createdAt,
        flightId: flight.id,
      });
    }

    const beforeDeparture = effectiveDeparture(before);
    const afterDeparture = effectiveDeparture(flight);
    if (
      Math.abs(minutesBetween(beforeDeparture, afterDeparture)) >= 15 &&
      beforeDeparture !== afterDeparture
    ) {
      alerts.push({
        id: `time-dep-${flight.id}-${stamp}`,
        level: 'warning',
        kind: 'time',
        title: t('alt.timeDep.title', { number: flight.number }),
        detail: t('alt.time.detail', {
          from: timeLabel(beforeDeparture, depZone),
          to: timeLabel(afterDeparture, depZone),
        }),
        createdAt,
        flightId: flight.id,
      });
    }

    const beforeArrival = effectiveArrival(before);
    const afterArrival = effectiveArrival(flight);
    if (
      Math.abs(minutesBetween(beforeArrival, afterArrival)) >= 15 &&
      beforeArrival !== afterArrival
    ) {
      alerts.push({
        id: `time-arr-${flight.id}-${stamp}`,
        level: 'warning',
        kind: 'time',
        title: t('alt.timeArr.title', { number: flight.number }),
        detail: t('alt.time.detail', {
          from: timeLabel(beforeArrival, arrZone),
          to: timeLabel(afterArrival, arrZone),
        }),
        createdAt,
        flightId: flight.id,
      });
    }
  }

  return sortAlerts(alerts);
}
