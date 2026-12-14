import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearStorageConfig,
  defaultStorageConfig,
  readStorageConfig,
  writeStorageConfig,
} from '@/lib/storageConfig';
import { STORAGE_KEY } from '@/lib/storage';

beforeEach(() => {
  localStorage.clear();
});

describe('storage config', () => {
  it('defaults to local storage with a mirror', () => {
    expect(readStorageConfig()).toEqual(defaultStorageConfig());
    expect(defaultStorageConfig()).toEqual({ mode: 'local', mirror: true });
  });

  it('round-trips a file configuration', () => {
    const saved = writeStorageConfig({
      mode: 'file',
      fileName: 'my-data.json',
      mirror: false,
    });
    expect(saved).toBe(true);
    expect(readStorageConfig()).toEqual({
      mode: 'file',
      fileName: 'my-data.json',
      mirror: false,
    });
  });

  it('falls back to local for malformed payloads', () => {
    localStorage.setItem(STORAGE_KEY, '{not json');
    expect(readStorageConfig()).toEqual(defaultStorageConfig());

    localStorage.setItem(STORAGE_KEY, JSON.stringify({ mode: 'nope' }));
    expect(readStorageConfig()).toEqual({ mode: 'local', mirror: true });
  });

  it('drops blank file names and defaults mirror to on', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ mode: 'file', fileName: '   ', mirror: 'no' }),
    );
    expect(readStorageConfig()).toEqual({ mode: 'file', mirror: true });
  });

  it('clears the configuration', () => {
    writeStorageConfig({ mode: 'file', fileName: 'x.json', mirror: true });
    clearStorageConfig();
    expect(readStorageConfig()).toEqual(defaultStorageConfig());
  });
});
