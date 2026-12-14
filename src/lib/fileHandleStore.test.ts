import { beforeEach, describe, expect, it } from 'vitest';
import {
  DATA_FILE_HANDLE_KEY,
  deleteFileHandle,
  getFileHandle,
  putFileHandle,
  resetFileHandleMemory,
} from '@/lib/fileHandleStore';

function fakeHandle(name: string): FileSystemFileHandle {
  return {
    kind: 'file',
    name,
    isSameEntry: async () => false,
  } as unknown as FileSystemFileHandle;
}

beforeEach(() => {
  resetFileHandleMemory();
});

describe('file handle store', () => {
  it('falls back to memory when IndexedDB is unavailable', async () => {
    const handle = fakeHandle('data.json');
    await putFileHandle(handle);
    expect(await getFileHandle()).toBe(handle);
    await deleteFileHandle();
    expect(await getFileHandle()).toBeNull();
  });

  it('supports custom keys', async () => {
    const first = fakeHandle('first.json');
    const second = fakeHandle('second.json');
    await putFileHandle(first, 'first');
    await putFileHandle(second, 'second');
    expect(await getFileHandle('first')).toBe(first);
    expect(await getFileHandle('second')).toBe(second);
    await deleteFileHandle('first');
    expect(await getFileHandle('first')).toBeNull();
    expect(await getFileHandle(DATA_FILE_HANDLE_KEY)).toBeNull();
  });
});
