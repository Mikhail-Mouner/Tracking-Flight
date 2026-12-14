import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CloudOff, RefreshCw, Settings, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useStorage } from '@/hooks/useStore';
import { useI18n } from '@/hooks/useI18n';
import { useToast } from '@/components/ui/Toast';

export function StorageBanner() {
  const { t } = useI18n();
  const { toast } = useToast();
  const navigate = useNavigate();
  const { storage, retryCloud } = useStorage();
  const [dismissed, setDismissed] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const problem = storage.status === 'error';
  const bannerKey = `${storage.status}:${storage.error ?? ''}`;
  if (!problem || dismissed === bannerKey) return null;

  const description = storage.error ?? t('set.cloud.banner.error');

  const retry = async () => {
    setBusy(true);
    try {
      await retryCloud();
      toast({
        title: t('set.cloud.toast.reconnected.title'),
        description: t('set.cloud.toast.reconnected.desc'),
        variant: 'success',
      });
    } catch (error) {
      toast({
        title: t('set.cloud.toast.error.title'),
        description:
          error instanceof Error && error.message
            ? error.message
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
        <CloudOff className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-amber-900 dark:text-amber-100">
          {description}
        </p>
        {storage.uid ? (
          <p className="mt-0.5 truncate text-xs text-amber-800/80 dark:text-amber-200/70">
            {t('set.cloud.account')}: {storage.uid}
          </p>
        ) : null}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={retry}
          loading={busy}
          icon={<RefreshCw className="h-3.5 w-3.5" />}
        >
          {t('set.cloud.retry')}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/settings')}
          icon={<Settings className="h-3.5 w-3.5" />}
        >
          {t('set.cloud.banner.settings')}
        </Button>
        <button
          type="button"
          onClick={() => setDismissed(bannerKey)}
          aria-label={t('common.close')}
          className="rounded-lg p-1.5 text-amber-700/70 transition hover:bg-amber-100 hover:text-amber-900 dark:text-amber-200/70 dark:hover:bg-amber-900/40 dark:hover:text-amber-100"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
