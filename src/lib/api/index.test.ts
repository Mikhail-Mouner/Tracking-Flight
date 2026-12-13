import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { lookupFlight } from '@/lib/api';

describe('lookupFlight', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('uses deterministic mock data in demo mode without calling the network', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    const result = await lookupFlight({
      number: 'ek 201',
      date: '2026-04-01',
      demoMode: true,
    });

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(result.source).toBe('mock');
    expect(result.flight.number).toBe('EK201');
    expect(result.flight.departure.airport.iata).toBe('DXB');
    expect(result.notice).toContain('Demo mode is on');
  });

  it('falls back to mock data when the live request fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new TypeError('network down')),
    );

    const result = await lookupFlight({
      number: 'EK201',
      date: '2026-04-02',
      demoMode: false,
      apiKey: 'test-key',
    });

    expect(result.source).toBe('mock');
    expect(result.fallbackReason).toBe('NETWORK');
    expect(result.flight.fallbackReason).toBe('NETWORK');
    expect(result.notice).toContain('Showing demo data');
  });

  it('rejects invalid flight numbers before hitting the provider', async () => {
    await expect(
      lookupFlight({
        number: 'BA201',
        date: '2026-04-03',
        demoMode: true,
      }),
    ).rejects.toMatchObject({ code: 'INVALID_NUMBER' });
  });
});
