import type { Flight, FlightSource, FlightStatusKey } from '@/types/flight';
import { getAirport, requireAirport } from '@/lib/airports';
import {
  AIRCRAFT_POOL,
  MOCK_ROUTES,
  findRoute,
  type MockRoute,
  type RouteHit,
} from '@/lib/routes';
import {
  addMinutes,
  isDateString,
  minutesBetween,
  toUtcFromZoned,
  zoneDateKey,
} from '@/lib/datetime';
import { FlightApiError } from '@/lib/api/errors';
import { t } from '@/lib/i18n';
import { hashString, mulberry32, pick, randomInt } from '@/lib/mock/random';

const GATE_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'] as const;

const RAW_STATUS: Record<FlightStatusKey, string> = {
  scheduled: 'Expected',
  boarding: 'Boarding',
  delayed: 'Delayed',
  enroute: 'EnRoute',
  landing: 'Approaching',
  landed: 'Arrived',
  cancelled: 'Canceled',
  diverted: 'Diverted',
  unknown: 'Unknown',
};

function makeGate(seed: number): string {
  const random = mulberry32(seed);
  return `${pick(GATE_LETTERS, random)}${randomInt(random, 1, 48)}`;
}

function makeRegistration(seed: number): string {
  const random = mulberry32(seed);
  const letters = 'ABCDEFGHJKLMNPRSTUVWXYZ';
  const first = letters[randomInt(random, 0, letters.length - 1)];
  const second = letters[randomInt(random, 0, letters.length - 1)];
  return `A6-E${first}${second}${randomInt(random, 10, 99)}`;
}

export function resolveRoute(number: string): RouteHit {
  const hit = findRoute(number);
  if (hit) return hit;

  const routeSeed = hashString(`${number}:route`);
  const base = MOCK_ROUTES[routeSeed % MOCK_ROUTES.length] as MockRoute;
  const timeSeed = hashString(`${number}:time`);
  const totalMinutes = (timeSeed % 288) * 5;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return {
    direction: 'outbound',
    route: {
      ...base,
      outbound: number,
      inbound: `EK${((Number(number.replace(/\D/g, '')) || 1) + 1)}`,
      outDepart: `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`,
      aircraft: pick(AIRCRAFT_POOL, mulberry32(routeSeed + 7)),
    },
  };
}

export interface BuildFlightParams {
  number: string;
  route: MockRoute;
  direction: 'outbound' | 'inbound';
  departureScheduledUtc: string;
  arrivalScheduledUtc: string;
  departureEstimatedUtc?: string;
  arrivalEstimatedUtc?: string;
  departureActualUtc?: string;
  arrivalActualUtc?: string;
  status: FlightStatusKey;
  statusRaw?: string;
  source?: FlightSource;
  demo?: boolean;
  now?: Date;
  seed?: number;
  departureGate?: string;
  arrivalGate?: string;
  departureTerminal?: string;
  arrivalTerminal?: string;
}

export function buildFlight(params: BuildFlightParams): Flight {
  const now = params.now ?? new Date();
  const originCode = params.direction === 'outbound' ? params.route.from : params.route.to;
  const destinationCode = params.direction === 'outbound' ? params.route.to : params.route.from;
  const origin = requireAirport(originCode);
  const destination = requireAirport(destinationCode);

  const seed = params.seed ?? hashString(`${params.number}-${params.departureScheduledUtc}`);
  const random = mulberry32(seed);

  const scheduledDuration =
    minutesBetween(params.departureScheduledUtc, params.arrivalScheduledUtc) ||
    (params.direction === 'outbound' ? params.route.outDuration : params.route.inDuration);

  const effectiveDeparture =
    params.departureActualUtc ??
    params.departureEstimatedUtc ??
    params.departureScheduledUtc;
  const effectiveArrival =
    params.arrivalActualUtc ?? params.arrivalEstimatedUtc ?? params.arrivalScheduledUtc;
  const duration = minutesBetween(effectiveDeparture, effectiveArrival) || scheduledDuration;

  const departureGate = params.departureGate ?? makeGate(seed + 11);
  const arrivalGate = params.arrivalGate ?? makeGate(seed + 29);
  const departureTerminal = params.departureTerminal ?? origin.terminal ?? 'T1';
  const arrivalTerminal = params.arrivalTerminal ?? destination.terminal ?? 'T1';

  const dateLocal = zoneDateKey(params.departureScheduledUtc, origin.timeZone);

  return {
    id: `${params.number}-${dateLocal}`,
    number: params.number,
    dateLocal,
    status: params.status,
    statusRaw: params.statusRaw ?? RAW_STATUS[params.status],
    departure: {
      airport: origin,
      terminal: departureTerminal,
      gate: departureGate,
      times: {
        scheduledUtc: params.departureScheduledUtc,
        ...(params.departureEstimatedUtc
          ? { estimatedUtc: params.departureEstimatedUtc }
          : {}),
        ...(params.departureActualUtc ? { actualUtc: params.departureActualUtc } : {}),
      },
    },
    arrival: {
      airport: destination,
      terminal: arrivalTerminal,
      gate: arrivalGate,
      baggageBelt: `${randomInt(random, 1, 18)}`,
      times: {
        scheduledUtc: params.arrivalScheduledUtc,
        ...(params.arrivalEstimatedUtc ? { estimatedUtc: params.arrivalEstimatedUtc } : {}),
        ...(params.arrivalActualUtc ? { actualUtc: params.arrivalActualUtc } : {}),
      },
    },
    durationMinutes: duration,
    scheduledDurationMinutes: scheduledDuration,
    aircraft: {
      model: params.route.aircraft,
      reg: makeRegistration(seed + 3),
      iataType:
        params.route.aircraft.includes('A380')
          ? '388'
          : params.route.aircraft.includes('A350')
            ? '359'
            : params.route.aircraft.includes('200LR')
              ? '77L'
              : '77W',
    },
    distanceKm: Math.round(scheduledDuration * 14),
    lastUpdatedUtc: new Date(now.getTime() - randomInt(random, 0, 7) * 60_000).toISOString(),
    source: params.source ?? 'mock',
    demo: params.demo ?? true,
    fetchedAt: now.toISOString(),
  };
}

function pickDelay(random: () => number): number {
  const roll = random();
  if (roll > 0.94) return 75;
  if (roll > 0.87) return 45;
  if (roll > 0.76) return 25;
  if (roll > 0.62) return 10;
  return 0;
}

export interface MockFlightOptions {
  now?: Date;
}

export function createMockFlight(
  number: string,
  date: string,
  options: MockFlightOptions = {},
): Flight {
  if (!isDateString(date)) {
    throw new FlightApiError('INVALID_NUMBER', t('api.err.invalidDate'));
  }

  const now = options.now ?? new Date();
  const hit = resolveRoute(number);
  const { route, direction } = hit;
  const originCode = direction === 'outbound' ? route.from : route.to;
  const destinationCode = direction === 'outbound' ? route.to : route.from;
  const origin = getAirport(originCode);
  const destination = getAirport(destinationCode);
  if (!origin || !destination) {
    throw new FlightApiError('UNKNOWN', t('api.err.demoNoRoute'));
  }

  const departTime = direction === 'outbound' ? route.outDepart : route.inDepart;
  const duration = direction === 'outbound' ? route.outDuration : route.inDuration;

  const departureScheduledUtc = toUtcFromZoned(date, departTime, origin.timeZone);
  const arrivalScheduledUtc = addMinutes(departureScheduledUtc, duration);

  const seed = hashString(`${number}:${date}`);
  const random = mulberry32(seed);
  const delay = pickDelay(random);
  const cancelled = random() < 0.01 && now.getTime() < new Date(departureScheduledUtc).getTime() - 7_200_000;
  const recovery = delay >= 45 ? 15 : delay >= 25 ? 10 : 0;

  const departureShifted = addMinutes(departureScheduledUtc, delay);
  const arrivalShifted = addMinutes(arrivalScheduledUtc, delay - recovery);

  const departed = now.getTime() >= new Date(departureShifted).getTime();
  const arrived = now.getTime() >= new Date(arrivalShifted).getTime();
  const minutesUntilDeparture = minutesBetween(now.toISOString(), departureShifted);
  const minutesUntilArrival = minutesBetween(now.toISOString(), arrivalShifted);

  let status: FlightStatusKey;
  if (cancelled) {
    status = 'cancelled';
  } else if (arrived) {
    status = 'landed';
  } else if (departed) {
    status = minutesUntilArrival <= 45 ? 'landing' : 'enroute';
  } else if (delay >= 15) {
    status = 'delayed';
  } else if (minutesUntilDeparture <= 90) {
    status = 'boarding';
  } else {
    status = 'scheduled';
  }

  return buildFlight({
    number,
    route,
    direction,
    departureScheduledUtc,
    arrivalScheduledUtc,
    departureEstimatedUtc:
      !cancelled && !arrived && !departed && delay > 0 ? departureShifted : undefined,
    arrivalEstimatedUtc:
      !cancelled && !arrived && delay > 0 ? arrivalShifted : undefined,
    departureActualUtc: !cancelled && departed ? departureShifted : undefined,
    arrivalActualUtc: !cancelled && arrived ? arrivalShifted : undefined,
    status,
    now,
    seed,
  });
}
