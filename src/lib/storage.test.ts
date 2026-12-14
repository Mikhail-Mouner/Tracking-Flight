import { beforeEach, describe, expect, it } from 'vitest';
import type { AppData } from '@/types/settings';
import { createDemoFlights } from '@/lib/mock/demo';
import {
  DATA_KEY,
  LANG_KEY,
  clearAppData,
  createDefaultData,
  defaultSettings,
  parseAppData,
  readLanguagePreference,
  readStoredAppData,
  writeLanguagePreference,
} from '@/lib/storage';

function sampleData(): AppData {
  const demo = createDemoFlights();
  return {
    version: 1,
    settings: { ...defaultSettings(), language: 'ar', apiKey: 'secret' },
    flights: demo.flights,
    activeFlightId: demo.activeFlightId,
    seededDemo: true,
    updatedAt: new Date('2026-01-02T03:04:05.000Z').toISOString(),
  };
}

beforeEach(() => {
  localStorage.clear();
});

describe('parseAppData', () => {
  it('parses stored app data and keeps the API key', () => {
    const data = sampleData();
    const parsed = parseAppData(data);
    expect(parsed.flights).toHaveLength(data.flights.length);
    expect(parsed.activeFlightId).toBe(data.activeFlightId);
    expect(parsed.settings.language).toBe('ar');
    expect(parsed.settings.apiKey).toBe('secret');
    expect(parsed.seededDemo).toBe(true);
    expect(parsed.updatedAt).toBe(data.updatedAt);
  });

  it('accepts the export envelope shape', () => {
    const data = sampleData();
    const parsed = parseAppData({
      app: 'ek-flight-tracker',
      version: 1,
      exportedAt: new Date().toISOString(),
      settings: data.settings,
      flights: data.flights,
      activeFlightId: data.activeFlightId,
    });
    expect(parsed.flights).toHaveLength(data.flights.length);
    expect(parsed.seededDemo).toBe(false);
  });

  it('derives the active flight when the id is invalid', () => {
    const data = sampleData();
    const parsed = parseAppData({ ...data, activeFlightId: 'missing' });
    expect(parsed.activeFlightId).toBe(parsed.flights[0]?.id ?? null);
  });

  it('rejects malformed and future payloads', () => {
    expect(() => parseAppData(null)).toThrow();
    expect(() => parseAppData({})).toThrow();
    expect(() => parseAppData({ version: 2, flights: [] })).toThrow();
    expect(() =>
      parseAppData({ version: 1, flights: [{ number: 'nope' }] }),
    ).toThrow();
  });
});

describe('legacy local data helpers', () => {
  it('reads legacy data for one-time migration', () => {
    const data = sampleData();
    localStorage.setItem(DATA_KEY, JSON.stringify(data));
    expect(readStoredAppData()).toEqual(data);
  });

  it('returns null for missing and invalid legacy data', () => {
    expect(readStoredAppData()).toBeNull();

    localStorage.setItem(DATA_KEY, JSON.stringify({ nope: true }));
    expect(readStoredAppData()).toBeNull();
  });

  it('clears legacy data after migration', () => {
    localStorage.setItem(DATA_KEY, JSON.stringify(sampleData()));
    clearAppData();
    expect(localStorage.getItem(DATA_KEY)).toBeNull();
    expect(createDefaultData().flights).toEqual([]);
  });
});

describe('language preference', () => {
  it('writes and reads the language bootstrap key', () => {
    expect(readLanguagePreference()).toBeNull();
    writeLanguagePreference('ar');
    expect(localStorage.getItem(LANG_KEY)).toBe('ar');
    expect(readLanguagePreference()).toBe('ar');
  });

  it('ignores unsupported language values', () => {
    localStorage.setItem(LANG_KEY, 'fr');
    expect(readLanguagePreference()).toBeNull();
  });
});
