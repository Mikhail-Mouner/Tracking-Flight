import { useState } from 'react';
import { FilePlus2, FolderOpen, HardDrive, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useI18n } from '@/hooks/useI18n';
import { useStore } from '@/hooks/useStore';
import {
  isFileSystemAccessSupported,
  isPickerAbort,
  pickExistingDataFile,
  pickNewDataFile,
} from '@/lib/fileSystemAccess';

function messageFor(error: unknown, fallback: string): string {
  if (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof (error as { message?: unknown }).message === 'string' &&
    (error as { message: string }).message
  ) {
    return (error as { message: string }).message;
  }
  return fallback;
}

export function StorageGate() {
  const { t } = useI18n();
  const {
    storage,
    connectStorageHandle,
    reconnectStorageFile,
    disconnectStorageFile,
  } = useStore();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (caught) {
      if (!isPickerAbort(caught)) {
        setError(messageFor(caught, t('set.err.generic')));
      }
    } finally {
      setBusy(false);
    }
  };

  const openExisting = () =>
    run(async () => {
      const handle = await pickExistingDataFile();
      await connectStorageHandle(handle, { source: 'file', action: 'copy' });
    });

  const createNew = () =>
    run(async () => {
      const handle = await pickNewDataFile();
      await connectStorageHandle(handle, { source: 'current', action: 'copy' });
    });

  const useBrowser = () =>
    run(async () => {
      await disconnectStorageFile('copy');
    });

  const loading = storage.status === 'loading';
  const unsupported =
    storage.status === 'unsupported' || !isFileSystemAccessSupported();
  const canReconnect =
    storage.status === 'needs-permission' ||
    storage.status === 'error' ||
    storage.status === 'missing';

  const description = loading
    ? t('set.storage.gate.loading')
    : unsupported
      ? t('set.storage.gate.unsupported')
      : storage.status === 'needs-permission'
        ? t('set.storage.gate.permission', {
            name: storage.fileName ?? t('set.storage.fileName'),
          })
        : storage.status === 'missing'
          ? t('set.storage.gate.missing')
          : storage.error ?? t('set.storage.gate.error');

  return (
    <div className="flex min-h-screen items-center justify-center bg-sand-50 px-4 py-10 dark:bg-ink-950">
      <div className="w-full max-w-md rounded-2xl border border-sand-200 bg-white p-6 shadow-xl dark:border-white/10 dark:bg-ink-900">
        <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-ek-red/10 text-ek-red dark:bg-ek-gold/15 dark:text-ek-gold">
          <HardDrive className="h-6 w-6" />
        </span>
        <h1 className="text-lg font-bold text-slate-900 dark:text-white">
          {t('set.storage.gate.title')}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {description}
        </p>

        {error ? (
          <p role="alert" className="mt-3 text-sm font-medium text-rose-600 dark:text-rose-300">
            {error}
          </p>
        ) : null}

        {loading ? (
          <div className="mt-6 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin" />
            {t('set.storage.gate.loading')}
          </div>
        ) : (
          <div className="mt-6 flex flex-col gap-2">
            {canReconnect ? (
              <Button
                onClick={() => run(reconnectStorageFile)}
                loading={busy}
                icon={<RefreshCw className="h-4 w-4" />}
              >
                {t('set.storage.reconnect')}
              </Button>
            ) : null}
            {!unsupported ? (
              <>
                <Button
                  variant={canReconnect ? 'secondary' : 'primary'}
                  onClick={openExisting}
                  disabled={busy}
                  icon={<FolderOpen className="h-4 w-4" />}
                >
                  {t('set.storage.open')}
                </Button>
                <Button
                  variant="secondary"
                  onClick={createNew}
                  disabled={busy}
                  icon={<FilePlus2 className="h-4 w-4" />}
                >
                  {t('set.storage.create')}
                </Button>
              </>
            ) : null}
            <Button variant="ghost" onClick={useBrowser} disabled={busy}>
              {t('set.storage.gate.useLocal')}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
