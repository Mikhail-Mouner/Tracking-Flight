import type { TrackedFlight } from './flight';
import type { Language } from '@/lib/i18n';

export type ThemePreference = 'light' | 'dark' | 'system';

export interface Settings {
  version: 1;
  homeTimeZone: string;
  theme: ThemePreference;
  language: Language;
  displayName?: string;
  crewName?: string;
  demoMode: boolean;
  apiKey?: string;
  includeKeyInExport: boolean;
}

export type LocalPreferenceKey = 'language' | 'theme' | 'includeKeyInExport';

export interface LocalPreferences {
  language: Language;
  theme: ThemePreference;
  includeKeyInExport: boolean;
}

export type SharedSettings = Omit<
  Settings,
  'language' | 'theme' | 'includeKeyInExport'
>;

export interface SharedAppData {
  version: 1;
  settings: SharedSettings;
  flights: TrackedFlight[];
  activeFlightId: string | null;
  seededDemo: boolean;
  updatedAt: string;
}

export interface AppData {
  version: 1;
  settings: Settings;
  flights: TrackedFlight[];
  activeFlightId: string | null;
  seededDemo: boolean;
  updatedAt: string;
}

export interface ExportEnvelope {
  app: 'ek-flight-tracker';
  version: 1;
  exportedAt: string;
  settings: Settings;
  flights: TrackedFlight[];
  activeFlightId: string | null;
}

export interface ImportPreview {
  flights: TrackedFlight[];
  settings?: Settings;
  activeFlightId?: string | null;
  exportedAt?: string;
  skipped: number;
}
