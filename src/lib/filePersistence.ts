import type { AppData } from '@/types/settings';
import { saveAppData } from '@/lib/storage';
import {
  fileErrorMessage,
  isMissingFileError,
  writeDataFile,
} from '@/lib/fileSystemAccess';

export type FilePersistenceEvent =
  | { state: 'saving' }
  | { state: 'saved' }
  | { state: 'error'; error: string; missing: boolean };

export interface FilePersistenceOptions {
  delay?: number;
  onEvent?: (event: FilePersistenceEvent) => void;
}

export class FilePersistence {
  private handle: FileSystemFileHandle | null = null;
  private mirror = true;
  private latest: AppData | null = null;
  private dirty = false;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private chain: Promise<void> = Promise.resolve();
  private readonly delay: number;
  private readonly onEvent?: (event: FilePersistenceEvent) => void;

  constructor(options: FilePersistenceOptions = {}) {
    this.delay = options.delay ?? 500;
    this.onEvent = options.onEvent;
  }

  attach(handle: FileSystemFileHandle, options: { mirror: boolean }): void {
    this.clearTimer();
    this.handle = handle;
    this.mirror = options.mirror;
    this.latest = null;
    this.dirty = false;
  }

  detach(): void {
    this.clearTimer();
    this.handle = null;
    this.latest = null;
    this.dirty = false;
  }

  setMirror(mirror: boolean): void {
    this.mirror = mirror;
  }

  isAttached(): boolean {
    return this.handle !== null;
  }

  save(data: AppData): void {
    if (this.mirror) saveAppData(data);
    if (!this.handle) return;
    this.latest = data;
    this.dirty = true;
    this.clearTimer();
    this.timer = setTimeout(() => {
      this.timer = null;
      void this.flush();
    }, this.delay);
  }

  flush(): Promise<void> {
    this.clearTimer();
    const run = async () => {
      while (this.dirty && this.handle) {
        const handle = this.handle;
        const data = this.latest;
        if (!data) break;
        this.dirty = false;
        this.onEvent?.({ state: 'saving' });
        try {
          await writeDataFile(handle, data);
          this.onEvent?.({ state: 'saved' });
        } catch (error) {
          this.onEvent?.({
            state: 'error',
            error: fileErrorMessage(error),
            missing: isMissingFileError(error),
          });
          if (!this.dirty) {
            this.latest = data;
            this.dirty = true;
          }
          break;
        }
      }
    };
    const next = this.chain.then(run, run);
    this.chain = next.catch(() => undefined);
    return next;
  }

  private clearTimer(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }
}
