import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AppData, SharedAppData } from '@/types/settings';
import { StoreProvider } from '@/hooks/StoreProvider';
import { useStore } from '@/hooks/useStore';
import {
  createDefaultData,
  defaultSettings,
  toSharedData,
} from '@/lib/storage';
import { createDemoFlights } from '@/lib/mock/demo';

const cloud = vi.hoisted(() => {
  const state = {
    data: null as unknown,
    legacy: null as unknown,
    seed: vi.fn(async (data: unknown) => {
      state.data = data;
      return true;
    }),
    save: vi.fn(async (data: unknown) => {
      state.data = data;
    }),
    ensure: vi.fn(async () => ({ uid: 'user-1' })),
  };
  return state;
});

vi.mock('@/lib/cloudStorage', () => ({
  ensureAnonymousUser: cloud.ensure,
  subscribeSharedData: (
    onData: (snapshot: {
      data: unknown;
      fromCache: boolean;
      hasPendingWrites: boolean;
    }) => void,
  ) => {
    queueMicrotask(() =>
      onData({
        data: cloud.data,
        fromCache: false,
        hasPendingWrites: false,
      }),
    );
    return () => undefined;
  },
  seedSharedData: cloud.seed,
  saveSharedData: cloud.save,
  loadSharedData: async () => cloud.data,
  loadLegacyUserData: async () => cloud.legacy,
  cloudErrorMessage: (error: unknown) =>
    error instanceof Error ? error.message : 'Cloud error',
}));

function legacyData(): AppData {
  const demo = createDemoFlights();
  return {
    ...createDefaultData(),
    settings: {
      ...defaultSettings(),
      language: 'ar',
      theme: 'dark',
      includeKeyInExport: true,
      apiKey: 'legacy-key',
      homeTimeZone: 'Asia/Dubai',
    },
    flights: demo.flights,
    activeFlightId: demo.activeFlightId,
    seededDemo: true,
    updatedAt: '2026-01-02T03:04:05.000Z',
  };
}

function Probe() {
  const { settings, flights, updateSettings } = useStore();
  return (
    <div>
      <span data-testid="language">{settings.language}</span>
      <span data-testid="key">{settings.apiKey ?? 'none'}</span>
      <span data-testid="flights">{flights.length}</span>
      <button type="button" onClick={() => updateSettings({ language: 'en' })}>
        language
      </button>
      <button
        type="button"
        onClick={() => updateSettings({ apiKey: 'shared-key' })}
      >
        key
      </button>
    </div>
  );
}

function renderStore() {
  return render(
    <StoreProvider>
      <Probe />
    </StoreProvider>,
  );
}

describe('StoreProvider shared workspace', () => {
  beforeEach(() => {
    localStorage.clear();
    cloud.data = null;
    cloud.legacy = null;
    cloud.seed.mockClear();
    cloud.save.mockClear();
    cloud.ensure.mockClear();
  });

  it('migrates the legacy account into the shared document', async () => {
    cloud.legacy = legacyData();
    renderStore();

    await waitFor(() =>
      expect(Number(screen.getByTestId('flights').textContent)).toBeGreaterThan(0),
    );

    const seeded = cloud.seed.mock.calls[0]?.[0] as SharedAppData;
    expect(seeded.settings.apiKey).toBe('legacy-key');
    expect(seeded.settings.homeTimeZone).toBe('Asia/Dubai');
    expect(seeded.settings).not.toHaveProperty('language');
    expect(seeded.settings).not.toHaveProperty('theme');
    expect(seeded.settings).not.toHaveProperty('includeKeyInExport');
    expect(seeded.flights.length).toBeGreaterThan(0);

    expect(localStorage.getItem('ekflight.language')).toBe('ar');
    expect(localStorage.getItem('ekflight.theme')).toBe('dark');
    expect(localStorage.getItem('ekflight.includeKeyInExport')).toBe('true');
    expect(screen.getByTestId('language')).toHaveTextContent('ar');
  });

  it('hydrates an existing shared document without seeding', async () => {
    const source = legacyData();
    cloud.data = toSharedData({
      ...source,
      settings: { ...source.settings, apiKey: 'shared-key' },
    });

    renderStore();

    await waitFor(() =>
      expect(screen.getByTestId('key')).toHaveTextContent('shared-key'),
    );
    expect(cloud.seed).not.toHaveBeenCalled();
    expect(Number(screen.getByTestId('flights').textContent)).toBe(
      source.flights.length,
    );
  });

  it('keeps language local and saves API key changes to the shared document', async () => {
    renderStore();
    await waitFor(() =>
      expect(Number(screen.getByTestId('flights').textContent)).toBeGreaterThan(0),
    );

    fireEvent.click(screen.getByRole('button', { name: 'language' }));

    await waitFor(() =>
      expect(localStorage.getItem('ekflight.language')).toBe('en'),
    );
    expect(cloud.save).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'key' }));

    await waitFor(() => expect(cloud.save).toHaveBeenCalled(), {
      timeout: 2_000,
    });
    const saved = cloud.save.mock.calls.at(-1)?.[0] as SharedAppData;
    expect(saved.settings.apiKey).toBe('shared-key');
    expect(saved.settings).not.toHaveProperty('language');
  });
});
