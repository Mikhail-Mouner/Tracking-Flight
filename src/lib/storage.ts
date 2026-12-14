import type {
  AppData,
  LocalPreferences,
  Settings,
  SharedAppData,
  ThemePreference,
} from '@/types/settings';
import type { TrackedFlight } from '@/types/flight';
import type { Language } from '@/lib/i18n';
import { deviceTimeZone, isSupportedTimeZone } from '@/lib/datetime';
import { sanitizeFlight, sanitizeSettings, isRecord } from '@/lib/validation';
import { DEFAULT_LANGUAGE, isLanguage, t } from '@/lib/i18n';

export const DATA_KEY = 'ekflight.data.v1';
export const THEME_KEY = 'ekflight.theme';
export const LANG_KEY = 'ekflight.language';
export const CACHE_KEY = 'ekflight.cache.v1';
export const INCLUDE_KEY_KEY = 'ekflight.includeKeyInExport';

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

export function readIncludeKeyInExport(): boolean {
  try {
    return localStorage.getItem(INCLUDE_KEY_KEY) === 'true';
  } catch {
    return false;
  }
}

export function writeIncludeKeyInExport(value: boolean): void {
  try {
    localStorage.setItem(INCLUDE_KEY_KEY, String(value));
  } catch {
    /* ignore */
  }
}

export function readLocalPreferences(): LocalPreferences {
  return {
    language: readLanguagePreference() ?? DEFAULT_LANGUAGE,
    theme: readThemePreference(),
    includeKeyInExport: readIncludeKeyInExport(),
  };
}

export function writeLocalPreferences(patch: Partial<LocalPreferences>): void {
  if (patch.language) writeLanguagePreference(patch.language);
  if (patch.theme) writeThemePreference(patch.theme);
  if (typeof patch.includeKeyInExport === 'boolean') {
    writeIncludeKeyInExport(patch.includeKeyInExport);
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

export function toSharedData(data: AppData): SharedAppData {
  const { language, theme: _theme, includeKeyInExport, ...settings } =
    data.settings;
  void language;
  void _theme;
  void includeKeyInExport;
  return {
    version: 1,
    settings,
    flights: data.flights,
    activeFlightId: data.activeFlightId,
    seededDemo: data.seededDemo,
    updatedAt: data.updatedAt,
  };
}

export function mergeSharedData(
  shared: SharedAppData,
  preferences: LocalPreferences,
): AppData {
  return {
    version: 1,
    settings: { ...shared.settings, ...preferences },
    flights: shared.flights,
    activeFlightId: shared.activeFlightId,
    seededDemo: shared.seededDemo,
    updatedAt: shared.updatedAt,
  };
}

export function parseSharedData(raw: unknown): SharedAppData {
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

  const settings = sanitizeSettings({
    ...(isRecord(raw.settings) ? raw.settings : {}),
    language: DEFAULT_LANGUAGE,
    theme: 'system',
    includeKeyInExport: false,
  }) ?? defaultSettings();
  const { language: _language, theme: _theme, includeKeyInExport: _include, ...sharedSettings } =
    settings;
  void _language;
  void _theme;
  void _include;

  const activeFlightId =
    typeof raw.activeFlightId === 'string' &&
    flights.some((flight) => flight.id === raw.activeFlightId)
      ? raw.activeFlightId
      : flights[0]?.id ?? null;

  return {
    version: 1,
    settings: sharedSettings,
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
