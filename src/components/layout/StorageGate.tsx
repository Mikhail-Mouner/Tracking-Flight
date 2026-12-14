import { useState } from 'react';
import { Cloud, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useI18n } from '@/hooks/useI18n';
import { useStorage } from '@/hooks/useStore';

export function StorageGate() {
  const { t } = useI18n();
  const { storage, retryCloud } = useStorage();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const connecting = storage.status === 'connecting';
  const description = connecting
    ? t('set.cloud.gate.loading')
    : storage.error ?? t('set.cloud.gate.error');

  const retry = async () => {
    setBusy(true);
    setError(null);
    try {
      await retryCloud();
    } catch (caught) {
      setError(
        caught instanceof Error && caught.message
          ? caught.message
          : t('set.err.generic'),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-sand-50 px-4 py-10 dark:bg-ink-950">
      <div className="w-full max-w-md rounded-2xl border border-sand-200 bg-white p-6 shadow-xl dark:border-white/10 dark:bg-ink-900">
        <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-ek-red/10 text-ek-red dark:bg-ek-gold/15 dark:text-ek-gold">
          <Cloud className="h-6 w-6" />
        </span>
        <h1 className="text-lg font-bold text-slate-900 dark:text-white">
          {t('set.cloud.gate.title')}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {description}
        </p>

        {error ? (
          <p role="alert" className="mt-3 text-sm font-medium text-rose-600 dark:text-rose-300">
            {error}
          </p>
        ) : null}

        {connecting ? (
          <div className="mt-6 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin" />
            {t('set.cloud.gate.loading')}
          </div>
        ) : (
          <div className="mt-6 flex flex-col gap-2">
            <Button
              onClick={retry}
              loading={busy}
              icon={<RefreshCw className="h-4 w-4" />}
            >
              {t('set.cloud.retry')}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
