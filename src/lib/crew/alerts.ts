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
import { statusMeta } from '@/lib/status';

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
        title: `${flight.number} is cancelled`,
        detail: 'Check the roster and contact the crew member for the revised plan.',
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
        title: `${flight.number} is ${delay} minutes late`,
        detail: `Revised departure ${formatTime(
          effectiveDeparture(flight),
          flight.departure.airport.timeZone,
        )} ${zoneAbbreviation(
          effectiveDeparture(flight),
          flight.departure.airport.timeZone,
        )} from ${flight.departure.airport.iata}.`,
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
        title: `${flight.number} departs in ${formatCountdown(untilDeparture)}`,
        detail: `From ${flight.departure.airport.city} (${flight.departure.airport.iata}). A pre-flight call window is opening.`,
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
        title: `${flight.number} lands in ${formatCountdown(
          progress.remainingMinutes * MINUTE,
        )}`,
        detail: `Arriving at ${flight.arrival.airport.city} (${flight.arrival.airport.iata}).`,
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
        title: `Layover in ${rotation.station.city} ends soon`,
        detail: `Return ${rotation.inbound.number} departs in ${formatCountdown(
          untilEnd,
        )}. Wrap up calls before report time.`,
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
      title: `Call window open · ${contactWindow.stationCity}`,
      detail: `${contactWindow.title} — until ${formatTime(
        contactWindow.endUtc,
        contactWindow.timeZone,
      )} ${zoneAbbreviation(contactWindow.endUtc, contactWindow.timeZone)}.`,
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
        title: `${flight.number} departure gate changed`,
        detail: `${before.departure.airport.iata}: Gate ${before.departure.gate} → ${flight.departure.gate}.`,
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
        title: `${flight.number} arrival gate changed`,
        detail: `${flight.arrival.airport.iata}: Gate ${before.arrival.gate} → ${flight.arrival.gate}.`,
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
        title: `${flight.number} departure terminal changed`,
        detail: `${before.departure.airport.iata}: Terminal ${before.departure.terminal} → ${flight.departure.terminal}.`,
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
        title: `${flight.number} arrival terminal changed`,
        detail: `${flight.arrival.airport.iata}: Terminal ${before.arrival.terminal} → ${flight.arrival.terminal}.`,
        createdAt,
        flightId: flight.id,
      });
    }

    if (before.status !== flight.status && flight.status !== 'unknown') {
      const was = statusMeta(before.status).label;
      const nowLabel = statusMeta(flight.status).label;
      alerts.push({
        id: `status-${flight.id}-${stamp}`,
        level:
          flight.status === 'cancelled' || flight.status === 'diverted'
            ? 'critical'
            : flight.status === 'delayed'
              ? 'warning'
              : 'info',
        kind: 'status',
        title: `${flight.number} is now ${nowLabel}`,
        detail: `Previously ${was}.`,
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
        title: `${flight.number} departure time moved`,
        detail: `${timeLabel(beforeDeparture, depZone)} → ${timeLabel(
          afterDeparture,
          depZone,
        )}.`,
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
        title: `${flight.number} arrival time moved`,
        detail: `${timeLabel(beforeArrival, arrZone)} → ${timeLabel(
          afterArrival,
          arrZone,
        )}.`,
        createdAt,
        flightId: flight.id,
      });
    }
  }

  return sortAlerts(alerts);
}
