export type StorageMode = 'cloud';

export type CloudStorageStatus = 'connecting' | 'connected' | 'error';

export interface StorageState {
  mode: StorageMode;
  status: CloudStorageStatus;
  uid?: string;
  lastSyncedAt?: string;
  error?: string;
}
