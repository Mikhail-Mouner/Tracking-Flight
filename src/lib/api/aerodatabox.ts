import { fromZonedTime } from 'date-fns-tz';
import { parseISO, isValid } from 'date-fns';
import type { Airport, Flight, FlightStatusKey, TimeSet } from '@/types/flight';
import { getAirport } from '@/lib/airports';
import {
  isSupportedTimeZone,
  minutesBetween,
  zoneDateKey,
} from '@/lib/datetime';
import { FlightApiError } from '@/lib/api/errors';
import { normalizeFlightNumber } from '@/lib/flightNumber';

const HOST = 'aerodatabox.p.rapidapi.com';
const BASE_URL = `https://${HOST}`;

interface AdbTime {
  utc?: string;
  local?: string;
}

interface AdbAirport {
  iata?: string;
  icao?: string;
  name?: string;
  municipalityName?: string;
  countryCode?: string;
  timeZone?: string;
  shortName?: string;
}

interface AdbMovement {
  airport?: AdbAirport;
  scheduledTime?: AdbTime;
  revisedTime?: AdbTime;
  predictedTime?: AdbTime;
  runwayTime?: AdbTime;
  terminal?: string;
  gate?: string;
  baggageBelt?: string;
  checkInDesk?: string;
  quality?: string[];
}

interface AdbFlight {
  number?: string;
  callSign?: string;
  status?: string;
  departure?: AdbMovement;
  arrival?: AdbMovement;
  aircraft?: {
    model?: string;
    reg?: string;
    iataType?: string;
  };
  airline?: { name?: string; iata?: string };
  lastUpdatedUtc?: string;
  greatCircleDistance?: { km?: number };
  isCargo?: boolean;
}

const STATUS_MAP: Record<string, FlightStatusKey> = {
  Unknown: 'unknown',
  Expected: 'scheduled',
  CheckIn: 'scheduled',
  GateClosed: 'scheduled',
  Boarding: 'boarding',
  Departed: 'enroute',
  EnRoute: 'enroute',
  Approaching: 'landing',
  Arrived: 'landed',
  Delayed: 'delayed',
  Canceled: 'cancelled',
  CanceledUncertain: 'cancelled',
  Diverted: 'diverted',
};

function timeToIso(time: AdbTime | undefined, timeZone: string): string | undefined {
  if (!time) return undefined;
  if (time.utc) {
    const parsed = parseISO(time.utc);
    if (isValid(parsed)) return parsed.toISOString();
  }
  if (!time.local) return undefined;

  const normalized = time.local.includes(' ') && !time.local.includes('T')
    ? time.local.replace(' ', 'T')
    : time.local;
  const hasZone = /(Z|[+-]\d{2}:?\d{2})$/.test(normalized);

  if (hasZone) {
    const parsed = parseISO(normalized);
    if (isValid(parsed)) return parsed.toISOString();
  }

  try {
    return fromZonedTime(normalized, timeZone).toISOString();
  } catch {
    return undefined;
  }
}

function mapAirport(adb: AdbAirport | undefined, fallbackIata?: string): Airport {
  const iata = (adb?.iata ?? fallbackIata ?? '').toUpperCase();
  if (!/^[A-Z]{3}$/.test(iata)) {
    throw new FlightApiError('UNKNOWN', 'The flight data did not include a valid airport.');
  }
  const bundled = getAirport(iata);
  const timeZone = adb?.timeZone || bundled?.timeZone;
  if (!timeZone || !isSupportedTimeZone(timeZone)) {
    throw new FlightApiError('UNKNOWN', `No time zone is available for ${iata}.`);
  }

  return {
    iata,
    timeZone,
    name: bundled?.name ?? adb?.name ?? iata,
    city: bundled?.city ?? adb?.municipalityName ?? iata,
    countryCode: bundled?.countryCode ?? adb?.countryCode ?? 'XX',
    ...(bundled?.icao ?? adb?.icao ? { icao: bundled?.icao ?? adb?.icao } : {}),
    ...(bundled?.terminal ? { terminal: bundled.terminal } : {}),
  };
}

function buildTimes(movement: AdbMovement | undefined, timeZone: string): TimeSet {
  const scheduledUtc = timeToIso(movement?.scheduledTime, timeZone);
  if (!scheduledUtc) {
    throw new FlightApiError(
      'UNKNOWN',
      'The flight data did not include a scheduled time.',
    );
  }
  const estimatedUtc =
    timeToIso(movement?.revisedTime, timeZone) ??
    timeToIso(movement?.predictedTime, timeZone);
  const actualUtc = timeToIso(movement?.runwayTime, timeZone);

  return {
    scheduledUtc,
    ...(estimatedUtc ? { estimatedUtc } : {}),
    ...(actualUtc ? { actualUtc } : {}),
  };
}

function mapStatus(raw: string | undefined): { status: FlightStatusKey; statusRaw: string } {
  const statusRaw = raw ?? 'Unknown';
  return { status: STATUS_MAP[statusRaw] ?? 'unknown', statusRaw };
}

export function mapAeroDataBoxFlight(
  item: AdbFlight,
  requestedNumber: string,
  now = new Date(),
): Flight {
  if (!item.departure?.airport || !item.arrival?.airport) {
    throw new FlightApiError(
      'NOT_FOUND',
      'The live service returned a flight without route information.',
    );
  }

  const departureAirport = mapAirport(item.departure.airport);
  const arrivalAirport = mapAirport(item.arrival.airport);
  const departureTimes = buildTimes(item.departure, departureAirport.timeZone);
  const arrivalTimes = buildTimes(item.arrival, arrivalAirport.timeZone);

  const normalized = normalizeFlightNumber(item.number ?? requestedNumber);
  const number = normalized.ok ? normalized.value : requestedNumber;

  const scheduledDuration = Math.max(
    0,
    minutesBetween(departureTimes.scheduledUtc, arrivalTimes.scheduledUtc),
  );
  const effectiveDuration = Math.max(
    0,
    minutesBetween(
      departureTimes.actualUtc ?? departureTimes.estimatedUtc ?? departureTimes.scheduledUtc,
      arrivalTimes.actualUtc ?? arrivalTimes.estimatedUtc ?? arrivalTimes.scheduledUtc,
    ),
  );

  const dateLocal = zoneDateKey(departureTimes.scheduledUtc, departureAirport.timeZone);
  const { status, statusRaw } = mapStatus(item.status);

  return {
    id: `${number}-${dateLocal}`,
    number,
    dateLocal,
    status,
    statusRaw,
    departure: {
      airport: departureAirport,
      times: departureTimes,
      ...(item.departure.terminal ?? departureAirport.terminal
        ? { terminal: item.departure.terminal ?? departureAirport.terminal }
        : {}),
      ...(item.departure.gate ? { gate: item.departure.gate } : {}),
      ...(item.departure.checkInDesk ? { checkInDesk: item.departure.checkInDesk } : {}),
    },
    arrival: {
      airport: arrivalAirport,
      times: arrivalTimes,
      ...(item.arrival.terminal ?? arrivalAirport.terminal
        ? { terminal: item.arrival.terminal ?? arrivalAirport.terminal }
        : {}),
      ...(item.arrival.gate ? { gate: item.arrival.gate } : {}),
      ...(item.arrival.baggageBelt ? { baggageBelt: item.arrival.baggageBelt } : {}),
    },
    durationMinutes: effectiveDuration || scheduledDuration,
    scheduledDurationMinutes: scheduledDuration || effectiveDuration,
    ...(item.aircraft
      ? {
          aircraft: {
            ...(item.aircraft.model ? { model: item.aircraft.model } : {}),
            ...(item.aircraft.reg ? { reg: item.aircraft.reg } : {}),
            ...(item.aircraft.iataType ? { iataType: item.aircraft.iataType } : {}),
          },
        }
      : {}),
    ...(item.greatCircleDistance?.km
      ? { distanceKm: Math.round(item.greatCircleDistance.km) }
      : {}),
    ...(item.lastUpdatedUtc ? { lastUpdatedUtc: item.lastUpdatedUtc } : {}),
    source: 'live',
    demo: false,
    fetchedAt: now.toISOString(),
  };
}

function errorForResponse(status: number, body: string): FlightApiError {
  const lower = body.toLowerCase();
  if (status === 429) {
    return new FlightApiError(
      'RATE_LIMITED',
      'The live flight API is rate limited. Try again in a moment.',
      status,
    );
  }
  if (status === 401) {
    return new FlightApiError(
      'INVALID_KEY',
      'The RapidAPI key is missing or invalid.',
      status,
    );
  }
  if (status === 403) {
    if (/(quota|exceeded|usage limit|run out)/i.test(lower)) {
      return new FlightApiError(
        'QUOTA',
        'The AeroDataBox quota for this key has been used up.',
        status,
      );
    }
    return new FlightApiError(
      'INVALID_KEY',
      'The RapidAPI key was rejected or is not subscribed to AeroDataBox.',
      status,
    );
  }
  if (status === 400) {
    return new FlightApiError(
      'INVALID_NUMBER',
      'The flight number or date was rejected by the live service.',
      status,
    );
  }
  if (status === 404) {
    return new FlightApiError('NOT_FOUND', 'That flight was not found.', status);
  }
  return new FlightApiError(
    'SERVER',
    'The flight data service returned an error.',
    status,
  );
}

export async function fetchAeroDataBoxFlight(
  number: string,
  date: string,
  apiKey: string,
  signal?: AbortSignal,
): Promise<Flight> {
  const url = `${BASE_URL}/flights/number/${encodeURIComponent(number)}/${date}?dateLocalRole=Departure`;
  let response: Response;

  try {
    response = await fetch(url, {
      method: 'GET',
      headers: {
        'X-RapidAPI-Key': apiKey,
        'X-RapidAPI-Host': HOST,
        Accept: 'application/json',
      },
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new FlightApiError(
      'NETWORK',
      'Live data could not be reached. This can happen if the browser blocks the request.',
    );
  }

  if (response.status === 204) {
    throw new FlightApiError('NOT_FOUND', 'That flight was not found for this date.', 204);
  }

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw errorForResponse(response.status, body);
  }

  const data = (await response.json().catch(() => null)) as AdbFlight[] | AdbFlight | null;
  const items = Array.isArray(data) ? data : data ? [data] : [];
  if (items.length === 0) {
    throw new FlightApiError('NOT_FOUND', 'That flight was not found for this date.');
  }

  const item =
    items.find((entry) => entry.departure?.airport && entry.arrival?.airport) ?? items[0];
  return mapAeroDataBoxFlight(item, number);
}
