import type { Flight, FlightStatusKey, TrackedFlight } from '@/types/flight';
import { findRoute } from '@/lib/routes';
import { buildFlight } from '@/lib/mock/generate';

export const NOW = new Date('2026-03-10T10:00:00Z');
export const HOUR = 3_600_000;

export interface LegOptions {
  number: string;
  departureUtc: string;
  arrivalUtc: string;
  status?: FlightStatusKey;
  departureEstimated?: string;
  arrivalEstimated?: string;
  departureActual?: string;
  arrivalActual?: string;
  departureGate?: string;
  arrivalGate?: string;
}

export function emiratesLeg(options: LegOptions): Flight {
  const hit = findRoute(options.number);
  if (!hit) throw new Error(`Missing fixture route for ${options.number}`);

  return buildFlight({
    number: options.number,
    route: hit.route,
    direction: hit.direction,
    departureScheduledUtc: options.departureUtc,
    arrivalScheduledUtc: options.arrivalUtc,
    departureEstimatedUtc: options.departureEstimated,
    arrivalEstimatedUtc: options.arrivalEstimated,
    departureActualUtc: options.departureActual,
    arrivalActualUtc: options.arrivalActual,
    departureGate: options.departureGate,
    arrivalGate: options.arrivalGate,
    status: options.status ?? 'scheduled',
    now: NOW,
  });
}

export function tracked(flight: Flight): TrackedFlight {
  return { ...flight, savedAt: NOW.toISOString() };
}

/**
 * EK201 lands at 08:00Z, two hours before the shared NOW. The EK202 return
 * departs 20 hours after landing by default, creating a 20-hour layover.
 */
export function rotationPair(returnAfterHours = 20) {
  const outboundArrival = '2026-03-10T08:00:00Z';
  const outbound = emiratesLeg({
    number: 'EK201',
    departureUtc: '2026-03-09T18:05:00Z',
    arrivalUtc: outboundArrival,
    departureActual: '2026-03-09T18:05:00Z',
    arrivalActual: outboundArrival,
    status: 'landed',
    departureGate: 'B12',
    arrivalGate: 'C4',
  });

  const returnDeparture = new Date(
    new Date(outboundArrival).getTime() + returnAfterHours * HOUR,
  ).toISOString();
  const returnArrival = new Date(
    new Date(returnDeparture).getTime() + 770 * 60_000,
  ).toISOString();
  const inbound = emiratesLeg({
    number: 'EK202',
    departureUtc: returnDeparture,
    arrivalUtc: returnArrival,
    status: 'scheduled',
    departureGate: 'A9',
    arrivalGate: 'D2',
  });

  return {
    outbound: tracked(outbound),
    inbound: tracked(inbound),
    returnDeparture,
    returnArrival,
  };
}
