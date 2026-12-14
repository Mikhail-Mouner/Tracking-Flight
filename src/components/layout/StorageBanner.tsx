import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, RefreshCw, Settings, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useStorage } from '@/hooks/useStore';
import { useI18n } from '@/hooks/useI18n';
import { useToast } from '@/components/ui/Toast';

export function StorageBanner() {
  const { t } = useI18n();
  const { toast } = useToast();
  const navigate = useNavigate();
  const { storage, reconnectStorageFile } = useStorage();
  const [dismissedStatus, setDismissedStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const problem =
    storage.mode === 'file' &&
    (storage.status === 'needs-permission' ||
      storage.status === 'missing' ||
      storage.status === 'error' ||
      storage.status === 'unsupported');

  const bannerKey = `${storage.status}:${storage.fileName ?? ''}`;
  if (!problem || dismissedStatus === bannerKey) return null;

  const description =
    storage.status === 'needs-permission'
      ? t('set.storage.banner.needsPermission')
      : storage.status === 'missing'
        ? t('set.storage.banner.missing')
        : storage.status === 'unsupported'
          ? t('set.storage.banner.unsupported')
          : t('set.storage.banner.error');

  const reconnect = async () => {
    setBusy(true);
    try {
      const direction = await reconnectStorageFile();
      toast({
        title: t('set.storage.toast.reconnected.title'),
        description: t(
          direction === 'write'
            ? 'set.storage.toast.reconnected.browser'
            : 'set.storage.toast.reconnected.file',
          { name: storage.fileName ?? t('set.storage.fileName') },
        ),
        variant: 'success',
      });
    } catch (error) {
      toast({
        title: t('set.storage.toast.error.title'),
        description:
          typeof error === 'object' &&
          error !== null &&
          'message' in error &&
          typeof (error as { message?: unknown }).message === 'string' &&
          (error as { message: string }).message
            ? (error as { message: string }).message
            : t('set.err.generic'),
        variant: 'error',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-amber-300/70 bg-amber-50/80 px-4 py-3 dark:border-amber-500/30 dark:bg-amber-950/20 sm:flex-row sm:items-center">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-200">
        <AlertTriangle className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-amber-900 dark:text-amber-100">
          {description}
        </p>
        {storage.fileName ? (
          <p className="mt-0.5 truncate text-xs text-amber-800/80 dark:text-amber-200/70">
            {storage.fileName}
            {storage.error ? ` · ${storage.error}` : ''}
          </p>
        ) : null}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {storage.status !== 'unsupported' ? (
          <Button
            variant="secondary"
            size="sm"
            onClick={reconnect}
            loading={busy}
            icon={<RefreshCw className="h-3.5 w-3.5" />}
          >
            {t('set.storage.banner.reconnect')}
          </Button>
        ) : null}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/settings')}
          icon={<Settings className="h-3.5 w-3.5" />}
        >
          {t('set.storage.banner.settings')}
        </Button>
        <button
          type="button"
          onClick={() => setDismissedStatus(bannerKey)}
          aria-label={t('common.close')}
          className="rounded-lg p-1.5 text-amber-700/70 transition hover:bg-amber-100 hover:text-amber-900 dark:text-amber-200/70 dark:hover:bg-amber-900/40 dark:hover:text-amber-100"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
