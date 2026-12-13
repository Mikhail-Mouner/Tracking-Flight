import type {
  ContactWindow,
  ContactWindowState,
  Rotation,
} from '@/types/crew';
import type { TrackedFlight } from '@/types/flight';
import {
  effectiveArrival,
  effectiveDeparture,
  toDate,
} from '@/lib/datetime';

const MINUTE = 60_000;
const HOUR = 3_600_000;

function windowStateFor(startMs: number, endMs: number, nowMs: number): ContactWindowState {
  if (nowMs < startMs) return 'upcoming';
  if (nowMs > endMs) return 'closed';
  return 'open';
}

export function contactWindowState(
  contactWindow: ContactWindow,
  now: Date = new Date(),
): ContactWindowState {
  return windowStateFor(
    new Date(contactWindow.startUtc).getTime(),
    new Date(contactWindow.endUtc).getTime(),
    now.getTime(),
  );
}

/**
 * Family-friendly calling windows:
 * - pre-flight: 2 hours to 30 minutes before departure
 * - post-flight: 15–75 minutes after landing
 * - layover: after settling in, stopping before return reporting time
 */
export function buildContactWindows(
  flights: TrackedFlight[],
  rotations: Rotation[],
  now: Date = new Date(),
): ContactWindow[] {
  const nowMs = now.getTime();
  const windows: ContactWindow[] = [];

  for (const flight of flights) {
    if (flight.status === 'cancelled') continue;

    const departs = toDate(effectiveDeparture(flight));
    if (departs) {
      const depMs = departs.getTime();
      const startMs = depMs - 2 * HOUR;
      const endMs = depMs - 30 * MINUTE;
      if (depMs > nowMs && depMs - nowMs <= 72 * HOUR && endMs > nowMs) {
        windows.push({
          id: `pre-${flight.id}`,
          kind: 'preflight',
          title: `${flight.number} pre-flight call`,
          detail:
            'Crew report is usually around 90 minutes before departure. Keep the call short and confirm the plan.',
          startUtc: new Date(startMs).toISOString(),
          endUtc: new Date(endMs).toISOString(),
          timeZone: flight.departure.airport.timeZone,
          stationCity: flight.departure.airport.city,
          flightNumber: flight.number,
        });
      }
    }

    const lands = toDate(effectiveArrival(flight));
    if (lands) {
      const landMs = lands.getTime();
      const startMs = landMs + 15 * MINUTE;
      const endMs = landMs + 75 * MINUTE;
      if (startMs < nowMs + 48 * HOUR && endMs > nowMs) {
        windows.push({
          id: `post-${flight.id}`,
          kind: 'postflight',
          title: `${flight.number} landing check-in`,
          detail:
            'The crew should be off the aircraft and heading through the airport. A quick message usually lands well.',
          startUtc: new Date(startMs).toISOString(),
          endUtc: new Date(endMs).toISOString(),
          timeZone: flight.arrival.airport.timeZone,
          stationCity: flight.arrival.airport.city,
          flightNumber: flight.number,
        });
      }
    }
  }

  for (const rotation of rotations) {
    if (rotation.phase === 'complete' || rotation.layoverMinutes <= 0) continue;

    const startMs = new Date(rotation.layoverStart).getTime();
    const endMs = new Date(rotation.layoverEnd).getTime();
    const settle = Math.min(90, Math.max(30, Math.round(rotation.layoverMinutes * 0.15)));
    const report = Math.min(180, Math.max(45, Math.round(rotation.layoverMinutes * 0.25)));

    let windowStart = startMs + settle * MINUTE;
    let windowEnd = endMs - report * MINUTE;
    if (windowEnd <= windowStart) {
      const midpoint = startMs + (endMs - startMs) / 2;
      windowStart = midpoint - 30 * MINUTE;
      windowEnd = midpoint + 30 * MINUTE;
    }
    if (windowEnd <= nowMs) continue;

    windows.push({
      id: `layover-${rotation.key}`,
      kind: 'layover',
      title: `Layover call · ${rotation.station.city}`,
      detail:
        'Settled-in window at the hotel. Avoid the final reporting hours before the return leg.',
      startUtc: new Date(windowStart).toISOString(),
      endUtc: new Date(windowEnd).toISOString(),
      timeZone: rotation.station.timeZone,
      stationCity: rotation.station.city,
      flightNumber: `${rotation.outbound.number}/${rotation.inbound.number}`,
      rotationKey: rotation.key,
    });
  }

  return windows.sort(
    (a, b) => new Date(a.startUtc).getTime() - new Date(b.startUtc).getTime(),
  );
}
