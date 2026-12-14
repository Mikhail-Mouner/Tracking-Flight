import { t } from '@/lib/i18n';

export const DEFAULT_DATA_FILE_NAME = 'ek-flight-tracker-data.json';
const MAX_FILE_BYTES = 5 * 1024 * 1024;

const JSON_TYPES: FilePickerAcceptType[] = [
  {
    description: 'JSON data',
    accept: { 'application/json': ['.json'] },
  },
];

export function isFileSystemAccessSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.showSaveFilePicker === 'function' &&
    typeof window.showOpenFilePicker === 'function'
  );
}

export async function pickNewDataFile(): Promise<FileSystemFileHandle> {
  if (!window.showSaveFilePicker) {
    throw new Error(t('set.storage.err.unsupported'));
  }
  return window.showSaveFilePicker({
    suggestedName: DEFAULT_DATA_FILE_NAME,
    types: JSON_TYPES,
  });
}

export async function pickExistingDataFile(): Promise<FileSystemFileHandle> {
  if (!window.showOpenFilePicker) {
    throw new Error(t('set.storage.err.unsupported'));
  }
  const handles = await window.showOpenFilePicker({
    types: JSON_TYPES,
    multiple: false,
  });
  const handle = handles[0];
  if (!handle) {
    throw new DOMException('No file selected', 'AbortError');
  }
  return handle;
}

function readFileText(file: File): Promise<string> {
  if (typeof file.text === 'function') return file.text();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(t('set.storage.err.unreadable')));
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.readAsText(file);
  });
}

export async function readDataFile(handle: FileSystemFileHandle): Promise<unknown> {
  const file = await handle.getFile();
  if (file.size > MAX_FILE_BYTES) {
    throw new Error(t('set.storage.err.tooLarge'));
  }
  let text: string;
  try {
    text = await readFileText(file);
  } catch {
    throw new Error(t('set.storage.err.unreadable'));
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new Error(t('set.storage.err.invalidJson'));
  }
}

export async function writeDataFile(
  handle: FileSystemFileHandle,
  data: unknown,
): Promise<void> {
  const writable = await handle.createWritable();
  try {
    await writable.write(JSON.stringify(data, null, 2));
    await writable.close();
  } catch (error) {
    try {
      await writable.abort();
    } catch {
      /* ignore */
    }
    throw error;
  }
}

export async function queryFilePermission(
  handle: FileSystemFileHandle,
): Promise<PermissionState> {
  if (typeof handle.queryPermission !== 'function') return 'granted';
  try {
    return await handle.queryPermission({ mode: 'readwrite' });
  } catch {
    return 'prompt';
  }
}

export async function requestFilePermission(
  handle: FileSystemFileHandle,
): Promise<PermissionState> {
  if (typeof handle.requestPermission !== 'function') return 'granted';
  try {
    return await handle.requestPermission({ mode: 'readwrite' });
  } catch {
    return 'denied';
  }
}

export function isPickerAbort(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    (error as { name?: string }).name === 'AbortError'
  );
}

export function isMissingFileError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    (error as { name?: string }).name === 'NotFoundError'
  );
}

export function fileErrorMessage(error: unknown): string {
  if (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof (error as { message?: unknown }).message === 'string' &&
    (error as { message: string }).message
  ) {
    return (error as { message: string }).message;
  }
  return t('set.err.generic');
}
