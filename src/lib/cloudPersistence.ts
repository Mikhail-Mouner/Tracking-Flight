import type { AppData } from '@/types/settings';
import { cloudErrorMessage, saveCloudData } from '@/lib/cloudStorage';

export type CloudPersistenceEvent =
  | { state: 'saving' }
  | { state: 'saved'; updatedAt: string }
  | { state: 'error'; error: string };

export interface CloudPersistenceOptions {
  delay?: number;
  onEvent?: (event: CloudPersistenceEvent) => void;
  save?: (uid: string, data: AppData) => Promise<void>;
}

export class CloudPersistence {
  private uid: string | null = null;
  private latest: AppData | null = null;
  private dirty = false;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private chain: Promise<void> = Promise.resolve();
  private readonly delay: number;
  private readonly onEvent?: (event: CloudPersistenceEvent) => void;
  private readonly saveFn: (uid: string, data: AppData) => Promise<void>;

  constructor(options: CloudPersistenceOptions = {}) {
    this.delay = options.delay ?? 500;
    this.onEvent = options.onEvent;
    this.saveFn = options.save ?? saveCloudData;
  }

  attach(uid: string): void {
    this.clearTimer();
    this.uid = uid;
  }

  detach(): void {
    this.clearTimer();
    this.uid = null;
    this.latest = null;
    this.dirty = false;
  }

  isAttached(): boolean {
    return this.uid !== null;
  }

  save(data: AppData): void {
    if (!this.uid) return;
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
      while (this.dirty && this.uid) {
        const uid = this.uid;
        const data = this.latest;
        if (!data) break;
        this.dirty = false;
        this.onEvent?.({ state: 'saving' });
        try {
          await this.saveFn(uid, data);
          this.onEvent?.({ state: 'saved', updatedAt: data.updatedAt });
        } catch (error) {
          this.onEvent?.({
            state: 'error',
            error: cloudErrorMessage(error),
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
