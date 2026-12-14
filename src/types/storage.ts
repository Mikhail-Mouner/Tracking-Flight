export type StorageMode = 'local' | 'file';

export type FileStorageStatus =
  | 'local'
  | 'unsupported'
  | 'loading'
  | 'connected'
  | 'needs-permission'
  | 'missing'
  | 'error';

export interface StorageConfig {
  mode: StorageMode;
  fileName?: string;
  mirror: boolean;
}

export interface StorageState {
  mode: StorageMode;
  status: FileStorageStatus;
  fileName?: string;
  mirror: boolean;
  error?: string;
}
