import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AppData } from '@/types/settings';
import { DATA_KEY, createDefaultData } from '@/lib/storage';
import { FilePersistence } from '@/lib/filePersistence';
import type { FilePersistenceEvent } from '@/lib/filePersistence';

function sampleData(marker: string): AppData {
  return {
    ...createDefaultData(),
    settings: { ...createDefaultData().settings, displayName: marker },
    updatedAt: new Date().toISOString(),
  };
}

function writableHandle(
  onWrite?: (data: string) => void,
  failWith?: Error,
): { handle: FileSystemFileHandle; writes: string[] } {
  const writes: string[] = [];
  const handle = {
    kind: 'file',
    name: 'data.json',
    createWritable: async () => ({
      write: async (data: string) => {
        if (failWith) throw failWith;
        writes.push(data);
        onWrite?.(data);
      },
      close: async () => undefined,
      abort: async () => undefined,
    }),
  } as unknown as FileSystemFileHandle;
  return { handle, writes };
}

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('FilePersistence', () => {
  it('mirrors immediately and debounces the file write', async () => {
    const persistence = new FilePersistence({ delay: 500 });
    const { handle, writes } = writableHandle();
    persistence.attach(handle, { mirror: true });

    persistence.save(sampleData('Ada'));
    expect(
      JSON.parse(localStorage.getItem(DATA_KEY) ?? '{}').settings.displayName,
    ).toBe('Ada');
    expect(writes).toHaveLength(0);

    await vi.advanceTimersByTimeAsync(500);
    expect(writes).toHaveLength(1);
    expect(writes[0]).toContain('"displayName": "Ada"');
  });

  it('writes only the latest data when saves overlap', async () => {
    const persistence = new FilePersistence({ delay: 500 });
    const { handle, writes } = writableHandle();
    persistence.attach(handle, { mirror: true });

    persistence.save(sampleData('first'));
    persistence.save(sampleData('second'));
    await persistence.flush();

    expect(writes).toHaveLength(1);
    expect(writes[0]).toContain('"displayName": "second"');
  });

  it('does not mirror after a move', async () => {
    const persistence = new FilePersistence({ delay: 500 });
    const { handle, writes } = writableHandle();
    persistence.attach(handle, { mirror: false });

    persistence.save(sampleData('file only'));
    expect(localStorage.getItem(DATA_KEY)).toBeNull();

    await vi.advanceTimersByTimeAsync(500);
    expect(writes).toHaveLength(1);
  });

  it('stops writing after detach', async () => {
    const persistence = new FilePersistence({ delay: 500 });
    const { handle, writes } = writableHandle();
    persistence.attach(handle, { mirror: true });
    persistence.save(sampleData('gone'));
    persistence.detach();

    await vi.advanceTimersByTimeAsync(500);
    expect(writes).toHaveLength(0);
    expect(persistence.isAttached()).toBe(false);
  });

  it('reports missing files and keeps the browser mirror', async () => {
    const events: FilePersistenceEvent[] = [];
    const persistence = new FilePersistence({
      delay: 500,
      onEvent: (event) => events.push(event),
    });
    const { handle } = writableHandle(
      undefined,
      new DOMException('missing', 'NotFoundError'),
    );
    persistence.attach(handle, { mirror: true });

    persistence.save(sampleData('kept'));
    await persistence.flush();

    expect(localStorage.getItem(DATA_KEY)).not.toBeNull();
    expect(events).toEqual([
      { state: 'saving' },
      { state: 'error', error: 'missing', missing: true },
    ]);
  });
});
