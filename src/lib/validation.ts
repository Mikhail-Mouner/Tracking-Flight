import type { Airport, FlightStatusKey, TimeSet, TrackedFlight } from '@/types/flight';
import type { ImportPreview, Settings, ThemePreference } from '@/types/settings';
import { deviceTimeZone, isSupportedTimeZone, toDate } from '@/lib/datetime';
import { DEFAULT_LANGUAGE, isLanguage } from '@/lib/i18n';

const STATUS_KEYS: FlightStatusKey[] = [
  'scheduled',
  'boarding',
  'delayed',
  'enroute',
  'landing',
  'landed',
  'cancelled',
  'diverted',
  'unknown',
];

const THEMES: ThemePreference[] = ['light', 'dark', 'system'];

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function asBoolean(value: unknown): boolean | undefined {
  return typeof value === 'boolean' ? value : undefined;
}

function asNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function toIso(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const date = toDate(value);
  return date ? date.toISOString() : undefined;
}

function sanitizeAirport(value: unknown): Airport | null {
  if (!isRecord(value)) return null;
  const iata = asString(value.iata)?.toUpperCase();
  const timeZone = asString(value.timeZone);
  if (!iata || !/^[A-Z]{3}$/.test(iata)) return null;
  if (!timeZone || !isSupportedTimeZone(timeZone)) return null;

  return {
    iata,
    timeZone,
    name: asString(value.name) ?? iata,
    city: asString(value.city) ?? iata,
    countryCode: asString(value.countryCode) ?? 'XX',
    ...(asString(value.icao) ? { icao: asString(value.icao) } : {}),
    ...(asString(value.terminal) ? { terminal: asString(value.terminal) } : {}),
  };
}

function sanitizeTimes(value: unknown): TimeSet | null {
  if (!isRecord(value)) return null;
  const scheduledUtc = toIso(value.scheduledUtc);
  if (!scheduledUtc) return null;
  return {
    scheduledUtc,
    ...(toIso(value.estimatedUtc) ? { estimatedUtc: toIso(value.estimatedUtc) } : {}),
    ...(toIso(value.actualUtc) ? { actualUtc: toIso(value.actualUtc) } : {}),
  };
}

function sanitizeEndpoint(value: unknown) {
  if (!isRecord(value)) return null;
  const airport = sanitizeAirport(value.airport);
  const times = sanitizeTimes(value.times);
  if (!airport || !times) return null;
  return {
    airport,
    times,
    ...(asString(value.terminal) ? { terminal: asString(value.terminal) } : {}),
    ...(asString(value.gate) ? { gate: asString(value.gate) } : {}),
    ...(asString(value.baggageBelt) ? { baggageBelt: asString(value.baggageBelt) } : {}),
    ...(asString(value.checkInDesk) ? { checkInDesk: asString(value.checkInDesk) } : {}),
  };
}

export function sanitizeFlight(value: unknown): TrackedFlight | null {
  if (!isRecord(value)) return null;

  const number = asString(value.number)?.toUpperCase();
  if (!number || !/^EK\d{1,4}$/.test(number)) return null;

  const departure = sanitizeEndpoint(value.departure);
  const arrival = sanitizeEndpoint(value.arrival);
  if (!departure || !arrival) return null;

  const scheduledDuration = asNumber(value.scheduledDurationMinutes);
  const duration = asNumber(value.durationMinutes);
  const status = STATUS_KEYS.includes(value.status as FlightStatusKey)
    ? (value.status as FlightStatusKey)
    : 'unknown';

  const dateLocal = asString(value.dateLocal) && /^\d{4}-\d{2}-\d{2}$/.test(String(value.dateLocal))
    ? String(value.dateLocal)
    : departure.times.scheduledUtc.slice(0, 10);

  const aircraft = isRecord(value.aircraft)
    ? {
        ...(asString(value.aircraft.model) ? { model: asString(value.aircraft.model) } : {}),
        ...(asString(value.aircraft.reg) ? { reg: asString(value.aircraft.reg) } : {}),
        ...(asString(value.aircraft.iataType) ? { iataType: asString(value.aircraft.iataType) } : {}),
      }
    : undefined;

  return {
    id: asString(value.id) ?? `${number}-${dateLocal}`,
    number,
    dateLocal,
    status,
    departure,
    arrival,
    durationMinutes: duration && duration > 0
      ? Math.round(duration)
      : Math.max(0, Math.round(scheduledDuration ?? 0)),
    scheduledDurationMinutes: scheduledDuration && scheduledDuration > 0
      ? Math.round(scheduledDuration)
      : Math.max(0, Math.round(duration ?? 0)),
    source: value.source === 'live' ? 'live' : 'mock',
    fetchedAt: toIso(value.fetchedAt) ?? new Date().toISOString(),
    savedAt: toIso(value.savedAt) ?? new Date().toISOString(),
    ...(asString(value.statusRaw) ? { statusRaw: asString(value.statusRaw) } : {}),
    ...(aircraft && Object.keys(aircraft).length ? { aircraft } : {}),
    ...(asNumber(value.distanceKm) ? { distanceKm: asNumber(value.distanceKm) } : {}),
    ...(toIso(value.lastUpdatedUtc) ? { lastUpdatedUtc: toIso(value.lastUpdatedUtc) } : {}),
    ...(asBoolean(value.demo) ? { demo: true } : {}),
    ...(asString(value.fallbackReason) ? { fallbackReason: asString(value.fallbackReason) } : {}),
    ...(asString(value.note) ? { note: asString(value.note) } : {}),
  };
}

export function sanitizeSettings(value: unknown): Settings | null {
  if (!isRecord(value)) return null;
  const homeTimeZone = asString(value.homeTimeZone);
  const theme = THEMES.includes(value.theme as ThemePreference)
    ? (value.theme as ThemePreference)
    : 'system';

  return {
    version: 1,
    homeTimeZone:
      homeTimeZone && isSupportedTimeZone(homeTimeZone) ? homeTimeZone : deviceTimeZone(),
    theme,
    language: isLanguage(value.language) ? value.language : DEFAULT_LANGUAGE,
    demoMode: asBoolean(value.demoMode) ?? true,
    includeKeyInExport: asBoolean(value.includeKeyInExport) ?? false,
    ...(asString(value.displayName) ? { displayName: asString(value.displayName) } : {}),
    ...(asString(value.crewName) ? { crewName: asString(value.crewName) } : {}),
    ...(asString(value.apiKey) ? { apiKey: asString(value.apiKey) } : {}),
  };
}

export function parseImportPayload(raw: unknown): ImportPreview {
  if (!isRecord(raw)) {
    throw new Error('This file does not contain a valid flight tracker backup.');
  }

  const version = raw.version;
  if (typeof version === 'number' && version > 1) {
    throw new Error(
      'This backup was created by a newer version of the app. Update the app and try again.',
    );
  }

  if (!Array.isArray(raw.flights)) {
    throw new Error('The backup file is missing its flights list.');
  }

  const flights: TrackedFlight[] = [];
  let skipped = 0;
  for (const item of raw.flights) {
    const flight = sanitizeFlight(item);
    if (flight) {
      flights.push(flight);
    } else {
      skipped += 1;
    }
  }

  if (raw.flights.length > 0 && flights.length === 0) {
    throw new Error('None of the flights in this backup file could be read.');
  }

  const settings = raw.settings ? sanitizeSettings(raw.settings) ?? undefined : undefined;
  const activeFlightId =
    typeof raw.activeFlightId === 'string' &&
    flights.some((flight) => flight.id === raw.activeFlightId)
      ? raw.activeFlightId
      : null;

  return {
    flights,
    settings,
    activeFlightId,
    exportedAt: toIso(raw.exportedAt),
    skipped,
  };
}
