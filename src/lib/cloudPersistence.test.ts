import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AppData } from '@/types/settings';
import { createDefaultData } from '@/lib/storage';
import { CloudPersistence } from '@/lib/cloudPersistence';
import type { CloudPersistenceEvent } from '@/lib/cloudPersistence';

vi.mock('@/lib/cloudStorage', () => ({
  saveCloudData: vi.fn(),
  cloudErrorMessage: (error: unknown) =>
    error instanceof Error ? error.message : 'Cloud error',
}));

function data(updatedAt: string): AppData {
  return {
    ...createDefaultData(),
    updatedAt,
  };
}

describe('CloudPersistence', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('debounces writes and keeps only the newest snapshot', async () => {
    const save = vi.fn().mockResolvedValue(undefined);
    const persistence = new CloudPersistence({ delay: 500, save });
    persistence.attach('user-1');

    persistence.save(data('2026-01-01T00:00:00.000Z'));
    await vi.advanceTimersByTimeAsync(200);
    persistence.save(data('2026-01-01T00:00:01.000Z'));
    await vi.advanceTimersByTimeAsync(499);
    expect(save).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);
    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith(
      'user-1',
      expect.objectContaining({ updatedAt: '2026-01-01T00:00:01.000Z' }),
    );
  });

  it('flushes pending writes immediately', async () => {
    const save = vi.fn().mockResolvedValue(undefined);
    const persistence = new CloudPersistence({ delay: 5_000, save });
    persistence.attach('user-1');
    persistence.save(data('2026-01-01T00:00:00.000Z'));

    await persistence.flush();

    expect(save).toHaveBeenCalledTimes(1);
  });

  it('does nothing while detached', async () => {
    const save = vi.fn().mockResolvedValue(undefined);
    const persistence = new CloudPersistence({ delay: 10, save });
    persistence.save(data('2026-01-01T00:00:00.000Z'));

    await vi.advanceTimersByTimeAsync(20);

    expect(save).not.toHaveBeenCalled();
  });

  it('emits saving and saved events and records the synced timestamp', async () => {
    const events: CloudPersistenceEvent[] = [];
    const save = vi.fn().mockResolvedValue(undefined);
    const persistence = new CloudPersistence({
      delay: 10,
      save,
      onEvent: (event) => events.push(event),
    });
    persistence.attach('user-1');
    persistence.save(data('2026-01-01T00:00:00.000Z'));

    await vi.advanceTimersByTimeAsync(10);

    expect(events).toEqual([
      { state: 'saving' },
      { state: 'saved', updatedAt: '2026-01-01T00:00:00.000Z' },
    ]);
  });

  it('reports write failures and retries on the next flush', async () => {
    const events: CloudPersistenceEvent[] = [];
    const save = vi
      .fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(undefined);
    const persistence = new CloudPersistence({
      delay: 10,
      save,
      onEvent: (event) => events.push(event),
    });
    persistence.attach('user-1');
    persistence.save(data('2026-01-01T00:00:00.000Z'));

    await vi.advanceTimersByTimeAsync(10);

    expect(events).toContainEqual({ state: 'error', error: 'offline' });

    await persistence.flush();

    expect(save).toHaveBeenCalledTimes(2);
    expect(events.at(-1)).toEqual({
      state: 'saved',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });
  });

  it('coalesces flushes queued before the first write starts', async () => {
    const save = vi.fn().mockResolvedValue(undefined);
    const persistence = new CloudPersistence({ delay: 10, save });
    persistence.attach('user-1');
    persistence.save(data('2026-01-01T00:00:00.000Z'));

    const first = persistence.flush();
    persistence.save(data('2026-01-01T00:00:01.000Z'));
    const second = persistence.flush();
    await Promise.all([first, second]);

    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith(
      'user-1',
      expect.objectContaining({ updatedAt: '2026-01-01T00:00:01.000Z' }),
    );
  });
});
