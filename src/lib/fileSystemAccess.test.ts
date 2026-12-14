import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_DATA_FILE_NAME,
  isFileSystemAccessSupported,
  isMissingFileError,
  isPickerAbort,
  pickExistingDataFile,
  pickNewDataFile,
  queryFilePermission,
  readDataFile,
  requestFilePermission,
  writeDataFile,
} from '@/lib/fileSystemAccess';

const originalSave = window.showSaveFilePicker;
const originalOpen = window.showOpenFilePicker;

function handleWithFile(file: { size: number; text: () => Promise<string> }): FileSystemFileHandle {
  return {
    kind: 'file',
    name: 'data.json',
    getFile: async () => file,
  } as unknown as FileSystemFileHandle;
}

function handleWithoutText(file: { size: number }): FileSystemFileHandle {
  return {
    kind: 'file',
    name: 'data.json',
    getFile: async () => file,
  } as unknown as FileSystemFileHandle;
}

beforeEach(() => {
  delete window.showSaveFilePicker;
  delete window.showOpenFilePicker;
});

afterEach(() => {
  window.showSaveFilePicker = originalSave;
  window.showOpenFilePicker = originalOpen;
  vi.restoreAllMocks();
});

describe('File System Access support', () => {
  it('is unavailable until both pickers exist', () => {
    expect(isFileSystemAccessSupported()).toBe(false);
    window.showSaveFilePicker = vi.fn();
    expect(isFileSystemAccessSupported()).toBe(false);
    window.showOpenFilePicker = vi.fn();
    expect(isFileSystemAccessSupported()).toBe(true);
  });

  it('creates and opens files through the pickers', async () => {
    const handle = handleWithFile({ size: 0, text: async () => '' });
    const save = vi.fn(async () => handle);
    const open = vi.fn(async () => [handle]);
    window.showSaveFilePicker = save;
    window.showOpenFilePicker = open;

    expect(await pickNewDataFile()).toBe(handle);
    expect(save).toHaveBeenCalledWith(
      expect.objectContaining({ suggestedName: DEFAULT_DATA_FILE_NAME }),
    );

    expect(await pickExistingDataFile()).toBe(handle);
    expect(open).toHaveBeenCalledWith(expect.objectContaining({ multiple: false }));
  });

  it('rejects an empty open result as an aborted picker', async () => {
    window.showOpenFilePicker = vi.fn(async () => []);
    await expect(pickExistingDataFile()).rejects.toSatisfy((error: unknown) =>
      isPickerAbort(error),
    );
  });
});

describe('reading and writing', () => {
  it('parses JSON data', async () => {
    const handle = handleWithFile({
      size: 10,
      text: async () => '{"hello":"world"}',
    });
    await expect(readDataFile(handle)).resolves.toEqual({ hello: 'world' });
  });

  it('rejects invalid JSON and oversized files', async () => {
    await expect(
      readDataFile(handleWithFile({ size: 4, text: async () => 'nope' })),
    ).rejects.toThrow(/JSON/);

    await expect(
      readDataFile(handleWithoutText({ size: 6 * 1024 * 1024 })),
    ).rejects.toThrow(/large/);
  });

  it('writes pretty JSON and closes the stream', async () => {
    const written: string[] = [];
    const close = vi.fn(async () => undefined);
    const write = vi.fn(async (value: string) => {
      written.push(value);
    });
    const handle = {
      createWritable: async () => ({ write, close, abort: vi.fn() }),
    } as unknown as FileSystemFileHandle;

    await writeDataFile(handle, { hello: 'world' });
    expect(written[0]).toContain('"hello": "world"');
    expect(close).toHaveBeenCalled();
  });

  it('aborts the stream when writing fails', async () => {
    const abort = vi.fn(async () => undefined);
    const handle = {
      createWritable: async () => ({
        write: async () => {
          throw new Error('disk full');
        },
        close: vi.fn(),
        abort,
      }),
    } as unknown as FileSystemFileHandle;

    await expect(writeDataFile(handle, {})).rejects.toThrow('disk full');
    expect(abort).toHaveBeenCalled();
  });
});

describe('permissions and errors', () => {
  it('queries and requests read/write permission', async () => {
    const handle = {
      queryPermission: async () => 'prompt',
      requestPermission: async () => 'granted',
    } as unknown as FileSystemFileHandle;
    expect(await queryFilePermission(handle)).toBe('prompt');
    expect(await requestFilePermission(handle)).toBe('granted');
  });

  it('treats handles without permission methods as granted', async () => {
    const handle = {} as FileSystemFileHandle;
    expect(await queryFilePermission(handle)).toBe('granted');
    expect(await requestFilePermission(handle)).toBe('granted');
  });

  it('recognises picker aborts and missing files', () => {
    expect(isPickerAbort(new DOMException('cancel', 'AbortError'))).toBe(true);
    expect(isPickerAbort(new Error('x'))).toBe(false);
    expect(isMissingFileError(new DOMException('gone', 'NotFoundError'))).toBe(true);
    expect(isMissingFileError(new Error('x'))).toBe(false);
  });
});
