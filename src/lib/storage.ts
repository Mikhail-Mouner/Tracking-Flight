import type { AppData, Settings, ThemePreference } from '@/types/settings';
import type { TrackedFlight } from '@/types/flight';
import type { Language } from '@/lib/i18n';
import { deviceTimeZone, isSupportedTimeZone } from '@/lib/datetime';
import { sanitizeFlight, sanitizeSettings, isRecord } from '@/lib/validation';
import { isLanguage, t } from '@/lib/i18n';

export const DATA_KEY = 'ekflight.data.v1';
export const STORAGE_KEY = 'ekflight.storage.v1';
export const THEME_KEY = 'ekflight.theme';
export const LANG_KEY = 'ekflight.language';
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

export function readLanguagePreference(): Language | null {
  try {
    const stored = localStorage.getItem(LANG_KEY);
    return isLanguage(stored) ? stored : null;
  } catch {
    return null;
  }
}

export function writeLanguagePreference(language: Language): void {
  try {
    localStorage.setItem(LANG_KEY, language);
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

export function parseAppData(raw: unknown): AppData {
  if (!isRecord(raw)) {
    throw new Error(t('import.invalidBackup'));
  }

  const version = raw.version;
  if (typeof version === 'number' && version > 1) {
    throw new Error(t('import.newerVersion'));
  }

  if (!Array.isArray(raw.flights)) {
    throw new Error(t('import.missingFlights'));
  }

  const flights = raw.flights
    .map((flight) => sanitizeFlight(flight))
    .filter((flight): flight is TrackedFlight => Boolean(flight));

  if (raw.flights.length > 0 && flights.length === 0) {
    throw new Error(t('import.noneReadable'));
  }

  const settings = raw.settings ? sanitizeSettings(raw.settings) : null;
  const activeFlightId =
    typeof raw.activeFlightId === 'string' &&
    flights.some((flight) => flight.id === raw.activeFlightId)
      ? raw.activeFlightId
      : flights[0]?.id ?? null;

  return {
    version: 1,
    settings: settings ?? defaultSettings(),
    flights,
    activeFlightId,
    seededDemo: raw.seededDemo === true,
    updatedAt:
      typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
  };
}

export function readStoredAppData(): AppData | null {
  const raw = readRaw<unknown>(DATA_KEY);
  if (raw === null) return null;
  try {
    return parseAppData(raw);
  } catch {
    return null;
  }
}

export function loadAppData(): AppData {
  return readStoredAppData() ?? createDefaultData();
}

export function saveAppData(data: AppData): boolean {
  try {
    localStorage.setItem(DATA_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function clearAppData(): void {
  try {
    localStorage.removeItem(DATA_KEY);
  } catch {
    /* ignore */
  }
}

export function isValidHomeZone(timeZone: string): boolean {
  return isSupportedTimeZone(timeZone);
}
