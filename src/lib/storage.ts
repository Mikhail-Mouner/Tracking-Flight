import type { AppData, Settings, ThemePreference } from '@/types/settings';
import type { TrackedFlight } from '@/types/flight';
import { deviceTimeZone, isSupportedTimeZone } from '@/lib/datetime';
import { sanitizeFlight, sanitizeSettings, isRecord } from '@/lib/validation';

export const DATA_KEY = 'ekflight.data.v1';
export const THEME_KEY = 'ekflight.theme';
export const CACHE_KEY = 'ekflight.cache.v1';

export function defaultSettings(): Settings {
  return {
    version: 1,
    homeTimeZone: deviceTimeZone() || 'UTC',
    theme: 'system',
    language: 'en',
    demoMode: true,
    includeKeyInExport: false,
  };
}

export function createDefaultData(): AppData {
  return {
    version: 1,
    settings: defaultSettings(),
    flights: [],
    activeFlightId: null,
    seededDemo: false,
    updatedAt: new Date().toISOString(),
  };
}

export function readThemePreference(): ThemePreference {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === 'light' || stored === 'dark' || stored === 'system') return stored;
  } catch {
    /* ignore */
  }
  return 'system';
}

export function writeThemePreference(theme: ThemePreference): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* ignore */
  }
}

function readRaw<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function loadAppData(): AppData {
  const fallback = createDefaultData();
  const raw = readRaw<unknown>(DATA_KEY);
  if (!isRecord(raw)) return fallback;

  const settings = raw.settings ? sanitizeSettings(raw.settings) : null;
  const flights = Array.isArray(raw.flights)
    ? raw.flights
        .map((flight) => sanitizeFlight(flight))
        .filter((flight): flight is TrackedFlight => Boolean(flight))
    : [];

  const activeFlightId =
    typeof raw.activeFlightId === 'string' &&
    flights.some((flight) => flight.id === raw.activeFlightId)
      ? raw.activeFlightId
      : flights[0]?.id ?? null;

  return {
    version: 1,
    settings: settings ?? fallback.settings,
    flights,
    activeFlightId,
    seededDemo: raw.seededDemo === true,
    updatedAt:
      typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
  };
}

export function saveAppData(data: AppData): boolean {
  try {
    localStorage.setItem(DATA_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function isValidHomeZone(timeZone: string): boolean {
  return isSupportedTimeZone(timeZone);
}
