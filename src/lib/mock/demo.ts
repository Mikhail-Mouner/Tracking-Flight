import type { Flight, TrackedFlight } from '@/types/flight';
import { findRoute } from '@/lib/routes';
import { addMinutes } from '@/lib/datetime';
import { buildFlight } from '@/lib/mock/generate';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

function track(flight: Flight, savedAt: string): TrackedFlight {
  return { ...flight, savedAt };
}

function requireRouteHit(number: string) {
  const hit = findRoute(number);
  if (!hit) throw new Error(`Missing demo route for ${number}`);
  return hit;
}

/**
 * Seeds a realistic rotation plus history so every dashboard and crew-view
 * feature can be explored without an API key. All flights are marked demo.
 */
export function createDemoFlights(now = new Date()): {
  flights: TrackedFlight[];
  activeFlightId: string;
} {
  const ek201 = requireRouteHit('EK201');
  const ek202 = requireRouteHit('EK202');
  const ek412 = requireRouteHit('EK412');
  const ek413 = requireRouteHit('EK413');

  const activeDepartureActual = new Date(now.getTime() - 5 * HOUR);
  const activeDepartureScheduled = new Date(activeDepartureActual.getTime() - 25 * MINUTE);
  const activeArrivalScheduled = new Date(
    activeDepartureScheduled.getTime() + ek201.route.outDuration * MINUTE,
  );
  const activeArrivalEstimated = new Date(activeArrivalScheduled.getTime() + 20 * MINUTE);

  const inFlight = buildFlight({
    number: 'EK201',
    route: ek201.route,
    direction: 'outbound',
    departureScheduledUtc: activeDepartureScheduled.toISOString(),
    departureActualUtc: activeDepartureActual.toISOString(),
    arrivalScheduledUtc: activeArrivalScheduled.toISOString(),
    arrivalEstimatedUtc: activeArrivalEstimated.toISOString(),
    status: 'enroute',
    statusRaw: 'EnRoute',
    departureGate: 'B99',
    arrivalGate: 'C99',
    now,
    seed: 201,
  });

  const returnDepartureScheduled = new Date(now.getTime() + 20 * HOUR);
  const returnDepartureEstimated = new Date(returnDepartureScheduled.getTime() + 35 * MINUTE);
  const returnArrivalScheduled = new Date(
    returnDepartureScheduled.getTime() + ek202.route.inDuration * MINUTE,
  );
  const returnArrivalEstimated = new Date(returnArrivalScheduled.getTime() + 35 * MINUTE);

  const returnLeg = buildFlight({
    number: 'EK202',
    route: ek202.route,
    direction: 'inbound',
    departureScheduledUtc: returnDepartureScheduled.toISOString(),
    departureEstimatedUtc: returnDepartureEstimated.toISOString(),
    arrivalScheduledUtc: returnArrivalScheduled.toISOString(),
    arrivalEstimatedUtc: returnArrivalEstimated.toISOString(),
    status: 'delayed',
    statusRaw: 'Delayed',
    departureGate: 'A99',
    arrivalGate: 'D99',
    now,
    seed: 202,
  });

  const completedArrival = new Date(now.getTime() - 9 * DAY);
  const completedDeparture = new Date(
    completedArrival.getTime() - ek412.route.outDuration * MINUTE,
  );
  const completedOutbound = buildFlight({
    number: 'EK412',
    route: ek412.route,
    direction: 'outbound',
    departureScheduledUtc: completedDeparture.toISOString(),
    departureActualUtc: addMinutes(completedDeparture.toISOString(), 4),
    arrivalScheduledUtc: completedArrival.toISOString(),
    arrivalActualUtc: addMinutes(completedArrival.toISOString(), 4),
    status: 'landed',
    statusRaw: 'Arrived',
    now,
    seed: 412,
  });

  const previousArrival = new Date(now.getTime() - 7 * DAY);
  const previousDeparture = new Date(
    previousArrival.getTime() - ek413.route.inDuration * MINUTE,
  );
  const completedInbound = buildFlight({
    number: 'EK413',
    route: ek413.route,
    direction: 'inbound',
    departureScheduledUtc: previousDeparture.toISOString(),
    departureActualUtc: previousDeparture.toISOString(),
    arrivalScheduledUtc: previousArrival.toISOString(),
    arrivalActualUtc: addMinutes(previousArrival.toISOString(), 2),
    status: 'landed',
    statusRaw: 'Arrived',
    now,
    seed: 413,
  });

  const flights = [
    track(completedOutbound, new Date(completedArrival.getTime() + 10 * MINUTE).toISOString()),
    track(completedInbound, new Date(previousArrival.getTime() + 10 * MINUTE).toISOString()),
    track(inFlight, new Date(now.getTime() - 10 * MINUTE).toISOString()),
    track(returnLeg, new Date(now.getTime() - 8 * MINUTE).toISOString()),
  ].sort(
    (a, b) =>
      new Date(a.departure.times.scheduledUtc).getTime() -
      new Date(b.departure.times.scheduledUtc).getTime(),
  );

  return { flights, activeFlightId: inFlight.id };
}
