import { beforeEach, describe, expect, it } from 'vitest';
import type { AppData } from '@/types/settings';
import { createDemoFlights } from '@/lib/mock/demo';
import {
  DATA_KEY,
  LANG_KEY,
  clearAppData,
  createDefaultData,
  defaultSettings,
  loadAppData,
  parseAppData,
  readLanguagePreference,
  readStoredAppData,
  saveAppData,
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

describe('local app data helpers', () => {
  it('round-trips through localStorage', () => {
    const data = sampleData();
    expect(saveAppData(data)).toBe(true);
    expect(readStoredAppData()).toEqual(data);
    expect(loadAppData().flights).toHaveLength(data.flights.length);
  });

  it('returns null or defaults for missing and invalid data', () => {
    expect(readStoredAppData()).toBeNull();
    expect(loadAppData().flights).toEqual([]);

    localStorage.setItem(DATA_KEY, JSON.stringify({ nope: true }));
    expect(readStoredAppData()).toBeNull();
    expect(loadAppData().settings.version).toBe(1);
  });

  it('clears stored app data', () => {
    saveAppData(sampleData());
    clearAppData();
    expect(localStorage.getItem(DATA_KEY)).toBeNull();
    expect(loadAppData()).toEqual(
      expect.objectContaining({ flights: [], activeFlightId: null }),
    );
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
