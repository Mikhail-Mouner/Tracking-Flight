import type { StorageConfig } from '@/types/storage';
import { STORAGE_KEY } from '@/lib/storage';
import { isRecord } from '@/lib/validation';

export function defaultStorageConfig(): StorageConfig {
  return { mode: 'local', mirror: true };
}

export function readStorageConfig(): StorageConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultStorageConfig();
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return defaultStorageConfig();
    const mode = parsed.mode === 'file' ? 'file' : 'local';
    const fileName =
      typeof parsed.fileName === 'string' && parsed.fileName.trim()
        ? parsed.fileName.trim()
        : undefined;
    return {
      mode,
      ...(fileName ? { fileName } : {}),
      mirror: parsed.mirror !== false,
    };
  } catch {
    return defaultStorageConfig();
  }
}

export function writeStorageConfig(config: StorageConfig): boolean {
  try {
    const payload: StorageConfig = {
      mode: config.mode,
      ...(config.fileName ? { fileName: config.fileName } : {}),
      mirror: config.mirror,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function clearStorageConfig(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}
