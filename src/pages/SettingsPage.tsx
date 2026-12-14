import { useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import {
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Monitor,
  Moon,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import type { ImportPreview, ThemePreference } from '@/types/settings';
import type { CloudStorageStatus } from '@/types/storage';
import { PageHeader } from '@/components/layout/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { Dialog } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { Switch } from '@/components/ui/Switch';
import { TimeZoneCombobox, timeZoneLabel } from '@/components/ui/TimeZoneCombobox';
import { useToast } from '@/components/ui/Toast';
import { useFlights, useSettings, useStorage } from '@/hooks/useStore';
import { useI18n } from '@/hooks/useI18n';
import { LANGUAGES, t as translate } from '@/lib/i18n';
import {
  buildExportEnvelope,
  downloadJson,
  exportFileName,
  parseImportPayload,
  readJsonFile,
} from '@/lib/exportImport';
import { formatDateLong, formatTime } from '@/lib/datetime';
import { cn } from '@/lib/cn';

const THEME_OPTIONS: { value: ThemePreference; labelKey: string; icon: typeof Sun }[] = [
  { value: 'light', labelKey: 'set.theme.light', icon: Sun },
  { value: 'dark', labelKey: 'set.theme.dark', icon: Moon },
  { value: 'system', labelKey: 'set.theme.system', icon: Monitor },
];

const CLOUD_STATUS_KEYS: Record<CloudStorageStatus, string> = {
  connecting: 'set.cloud.status.connecting',
  connected: 'set.cloud.status.connected',
  error: 'set.cloud.status.error',
};

function cloudBadgeVariant(
  status: CloudStorageStatus,
): 'neutral' | 'emerald' | 'amber' | 'rose' {
  if (status === 'connected') return 'emerald';
  if (status === 'error') return 'rose';
  return 'amber';
}

function errorMessage(error: unknown): string {
  if (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof (error as { message?: unknown }).message === 'string' &&
    (error as { message: string }).message
  ) {
    return (error as { message: string }).message;
  }
  return translate('set.err.generic');
}

export function SettingsPage() {
  const { settings, updateSettings } = useSettings();
  const { t } = useI18n();
  const { flights, activeFlightId, clearFlights, loadDemoData, importData } = useFlights();
  const { storage, retryCloud } = useStorage();
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const [displayName, setDisplayName] = useState(settings.displayName ?? '');
  const [crewName, setCrewName] = useState(settings.crewName ?? '');
  const [apiKey, setApiKey] = useState(settings.apiKey ?? '');
  const [showKey, setShowKey] = useState(false);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [restoreSettings, setRestoreSettings] = useState(true);
  const [importError, setImportError] = useState<string | null>(null);
  const [clearOpen, setClearOpen] = useState(false);
  const [cloudBusy, setCloudBusy] = useState(false);
  const [copiedUid, setCopiedUid] = useState(false);

  const saveProfile = () => {
    updateSettings({
      displayName: displayName.trim() || undefined,
      crewName: crewName.trim() || undefined,
    });
    toast({
      title: t('set.toast.profileSaved.title'),
      description: t('set.toast.profileSaved.desc'),
      variant: 'success',
    });
  };

  const saveApiKey = () => {
    const trimmed = apiKey.trim();
    updateSettings({ apiKey: trimmed || undefined });
    toast({
      title: trimmed ? t('set.toast.keySaved.title') : t('set.toast.keyCleared.title'),
      description: trimmed
        ? t('set.toast.keySaved.desc')
        : t('set.toast.keyCleared.desc'),
      variant: trimmed ? 'success' : 'info',
    });
  };

  const handleZoneChange = (zone: string) => {
    updateSettings({ homeTimeZone: zone });
    toast({
      title: t('set.toast.zone.title'),
      description: t('set.toast.zone.desc', { label: timeZoneLabel(zone), zone }),
      variant: 'success',
    });
  };

  const handleExport = () => {
    const envelope = buildExportEnvelope({
      version: 1,
      settings,
      flights,
      activeFlightId,
      seededDemo: true,
      updatedAt: new Date().toISOString(),
    });
    downloadJson(exportFileName(), envelope);
    toast({
      title: t('set.toast.export.title'),
      description:
        t(
          flights.length === 1
            ? 'set.toast.export.desc.one'
            : 'set.toast.export.desc.other',
          { count: flights.length },
        ) + (settings.includeKeyInExport ? t('set.toast.export.withKey') : ''),
      variant: 'success',
    });
  };

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const raw = await readJsonFile(file);
      const parsed = parseImportPayload(raw);
      setPreview(parsed);
      setImportMode('merge');
      setRestoreSettings(Boolean(parsed.settings));
      setImportError(null);
    } catch (error) {
      const message = errorMessage(error);
      setImportError(message);
      toast({ title: t('set.toast.importFailed.title'), description: message, variant: 'error' });
    }
  };

  const handleImport = () => {
    if (!preview) return;
    importData(preview, importMode, restoreSettings && Boolean(preview.settings));
    if (restoreSettings && preview.settings) {
      setDisplayName(preview.settings.displayName ?? '');
      setCrewName(preview.settings.crewName ?? '');
      setApiKey(preview.settings.apiKey ?? '');
    }
    toast({
      title: t('set.toast.imported.title'),
      description: t(
        preview.flights.length === 1
          ? importMode === 'replace'
            ? 'set.toast.imported.one.replaced'
            : 'set.toast.imported.one.merged'
          : importMode === 'replace'
            ? 'set.toast.imported.other.replaced'
            : 'set.toast.imported.other.merged',
        { count: preview.flights.length },
      ),
      variant: 'success',
    });
    setPreview(null);
  };

  const handleRetryCloud = async () => {
    setCloudBusy(true);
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
        description: errorMessage(error),
        variant: 'error',
      });
    } finally {
      setCloudBusy(false);
    }
  };

  const copyUid = async () => {
    if (!storage.uid) return;
    try {
      await navigator.clipboard.writeText(storage.uid);
      setCopiedUid(true);
      toast({
        title: t('set.cloud.uidCopied.title'),
        description: t('set.cloud.uidCopied.desc'),
        variant: 'success',
      });
      setTimeout(() => setCopiedUid(false), 2_000);
    } catch {
      toast({
        title: t('set.cloud.toast.error.title'),
        description: t('set.err.generic'),
        variant: 'error',
      });
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={t('set.eyebrow')}
        title={t('set.title')}
        description={t('set.description')}
        actions={
          <Badge
            variant={settings.demoMode ? 'gold' : 'emerald'}
            dot={settings.demoMode ? 'bg-ek-gold' : 'bg-emerald-500'}
          >
            {settings.demoMode ? t('set.demoMode') : t('set.liveDataEnabled')}
          </Badge>
        }
      />

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>{t('set.profile.title')}</CardTitle>
              <CardDescription>
                {t('set.profile.desc')}
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Input
              label={t('set.yourName')}
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              placeholder={t('set.yourNamePlaceholder')}
              hint={t('set.yourNameHint')}
              autoComplete="name"
            />
            <Input
              label={t('set.crewMember')}
              value={crewName}
              onChange={(event) => setCrewName(event.target.value)}
              placeholder={t('set.crewMemberPlaceholder')}
              hint={t('set.crewMemberHint')}
              autoComplete="off"
            />
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {t('set.homeTz')}
              </label>
              <TimeZoneCombobox
                value={settings.homeTimeZone}
                onChange={handleZoneChange}
              />
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                {t('set.homeTzHint')}
              </p>
            </div>
          </CardContent>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-sand-200 px-5 py-3 dark:border-white/5 sm:px-6">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {t('set.homeLine', {
                label: timeZoneLabel(settings.homeTimeZone),
                zone: settings.homeTimeZone,
              })}
            </p>
            <Button size="sm" onClick={saveProfile}>
              {t('set.saveProfile')}
            </Button>
          </div>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>{t('set.appearance.title')}</CardTitle>
              <CardDescription>{t('set.appearance.desc')}</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-2">
              {THEME_OPTIONS.map((option) => {
                const active = settings.theme === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => updateSettings({ theme: option.value })}
                    aria-pressed={active}
                    className={cn(
                      'flex flex-col items-center gap-2 rounded-xl border p-3 text-xs font-semibold transition',
                      active
                        ? 'border-ek-red/50 bg-ek-red/5 text-ek-red dark:border-ek-gold/50 dark:bg-ek-gold/10 dark:text-ek-gold'
                        : 'border-sand-200 bg-white/60 text-slate-600 hover:border-slate-300 hover:bg-sand-50 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.06]',
                    )}
                  >
                    <option.icon className="h-5 w-5" />
                    {t(option.labelKey)}
                    {active ? <Check className="h-3 w-3" /> : null}
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
              {t('set.appearance.hint')}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>{t('set.language.title')}</CardTitle>
            <CardDescription>{t('set.language.desc')}</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-2 sm:max-w-md sm:grid-cols-2">
            {LANGUAGES.map((option) => {
              const active = settings.language === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => updateSettings({ language: option.value })}
                  aria-pressed={active}
                  className={cn(
                    'flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-semibold transition',
                    active
                      ? 'border-ek-red/50 bg-ek-red/5 text-ek-red dark:border-ek-gold/50 dark:bg-ek-gold/10 dark:text-ek-gold'
                      : 'border-sand-200 bg-white/60 text-slate-600 hover:border-slate-300 hover:bg-sand-50 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.06]',
                  )}
                >
                  <span>{option.label}</span>
                  {active ? <Check className="h-3.5 w-3.5" /> : null}
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
            {t('set.language.hint')}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>{t('set.live.title')}</CardTitle>
            <CardDescription>
              {t('set.live.desc')}
            </CardDescription>
          </div>
          <Badge variant={settings.apiKey ? 'emerald' : 'neutral'}>
            {settings.apiKey ? t('set.keySaved') : t('set.noKey')}
          </Badge>
        </CardHeader>
        <CardContent className="space-y-5">
          <Switch
            checked={settings.demoMode}
            onCheckedChange={(checked) => updateSettings({ demoMode: checked })}
            label={t('set.demoMode')}
            description={t('set.demoModeDesc')}
          />

          <div className="border-t border-sand-200 pt-4 dark:border-white/5">
            <div className="flex flex-wrap items-end gap-2">
              <div className="min-w-0 flex-1">
                <Input
                  label={t('set.apiKey')}
                  type={showKey ? 'text' : 'password'}
                  value={apiKey}
                  onChange={(event) => setApiKey(event.target.value)}
                  placeholder={t('set.apiKeyPlaceholder')}
                  icon={<KeyRound className="h-4 w-4" />}
                  autoComplete="off"
                  spellCheck={false}
                  hint={t('set.apiKeyHint')}
                  suffix={
                    <button
                      type="button"
                      onClick={() => setShowKey((current) => !current)}
                      aria-label={showKey ? t('set.hideKey') : t('set.showKey')}
                      className="rounded-md p-1 text-slate-400 transition hover:bg-sand-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
                    >
                      {showKey ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  }
                />
              </div>
              <Button variant="secondary" onClick={saveApiKey} className="h-12">
                {t('set.saveKey')}
              </Button>
            </div>
          </div>

          <div className="rounded-xl border border-sand-200 p-3.5 dark:border-white/5">
            <Switch
              checked={settings.includeKeyInExport}
              onCheckedChange={(checked) => updateSettings({ includeKeyInExport: checked })}
              label={t('set.includeKey')}
              description={t('set.includeKeyDesc')}
            />
          </div>

          <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
            {t('set.liveHint')}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>{t('set.cloud.title')}</CardTitle>
            <CardDescription>{t('set.cloud.desc')}</CardDescription>
          </div>
          <Badge
            variant={cloudBadgeVariant(storage.status)}
            dot={
              storage.status === 'connected'
                ? 'bg-emerald-500'
                : storage.status === 'error'
                  ? 'bg-rose-500'
                  : 'bg-amber-500'
            }
          >
            {t(CLOUD_STATUS_KEYS[storage.status])}
          </Badge>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-xl border border-sand-200 p-4 dark:border-white/5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  {t('set.cloud.account')}
                </p>
                <p className="truncate font-mono text-sm font-bold text-slate-900 dark:text-white">
                  {storage.uid ?? '—'}
                </p>
              </div>
              <Badge
                variant={cloudBadgeVariant(storage.status)}
                dot={
                  storage.status === 'connected'
                    ? 'bg-emerald-500'
                    : storage.status === 'error'
                      ? 'bg-rose-500'
                      : 'bg-amber-500'
                }
              >
                {t(CLOUD_STATUS_KEYS[storage.status])}
              </Badge>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={copyUid}
                disabled={!storage.uid}
                icon={
                  copiedUid ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )
                }
              >
                {copiedUid ? t('set.cloud.uidCopied') : t('set.cloud.copyUid')}
              </Button>
              <Button
                size="sm"
                onClick={handleRetryCloud}
                loading={cloudBusy}
                icon={<RefreshCw className="h-3.5 w-3.5" />}
              >
                {t('set.cloud.retry')}
              </Button>
            </div>

            <p className="mt-3 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
              {storage.lastSyncedAt
                ? t('set.cloud.lastSynced', {
                    date: formatDateLong(storage.lastSyncedAt, settings.homeTimeZone),
                    time: formatTime(storage.lastSyncedAt, settings.homeTimeZone),
                  })
                : t('set.cloud.notSynced')}
            </p>

            {storage.error ? (
              <p role="alert" className="mt-2 text-xs font-medium text-rose-600 dark:text-rose-300">
                {storage.error}
              </p>
            ) : null}
          </div>

          <div className="rounded-xl border border-amber-200/70 bg-amber-50/50 p-3.5 dark:border-amber-900/40 dark:bg-amber-950/15">
            <p className="text-[11px] leading-relaxed text-amber-800 dark:text-amber-200">
              {t('set.cloud.anonymousWarning')}
            </p>
          </div>

          <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
            {t('set.cloud.keyWarning')}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>{t('set.backup.title')}</CardTitle>
            <CardDescription>
              {t(
                flights.length === 1
                  ? 'set.backup.desc.one'
                  : 'set.backup.desc.other',
                { count: flights.length },
              )}
            </CardDescription>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleExport}
            icon={<Download className="h-3.5 w-3.5" />}
          >
            {t('set.export')}
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sand-200 p-4 dark:border-white/5">
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {t('set.import.title')}
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {t('set.import.desc')}
              </p>
              {importError ? (
                <p role="alert" className="mt-2 text-xs font-medium text-rose-600 dark:text-rose-300">
                  {importError}
                </p>
              ) : null}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              onChange={handleFile}
            />
            <Button
              variant="secondary"
              size="sm"
              onClick={() => fileRef.current?.click()}
              icon={<Upload className="h-3.5 w-3.5" />}
            >
              {t('set.chooseFile')}
            </Button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-sand-200 p-4 dark:border-white/5">
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {t('set.demoBoard.title')}
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {t('set.demoBoard.desc')}
              </p>
              <Button
                variant="secondary"
                size="sm"
                className="mt-3"
                onClick={() => {
                  loadDemoData();
                  toast({
                    title: t('set.toast.demoLoaded.title'),
                    description: t('set.toast.demoLoaded.desc'),
                    variant: 'info',
                  });
                }}
                icon={<RotateCcw className="h-3.5 w-3.5" />}
              >
                {t('set.reloadDemo')}
              </Button>
            </div>

            <div className="rounded-xl border border-rose-200/70 bg-rose-50/40 p-4 dark:border-rose-900/40 dark:bg-rose-950/10">
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {t('set.clearLog.title')}
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {t('set.clearLog.desc')}
              </p>
              <Button
                variant="danger"
                size="sm"
                className="mt-3"
                onClick={() => setClearOpen(true)}
                disabled={flights.length === 0}
                icon={<Trash2 className="h-3.5 w-3.5" />}
              >
                {t('set.clearAll')}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-col gap-3 py-5 sm:flex-row sm:items-start">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-300">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              {t('set.privacy.title')}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              {t('set.privacy.desc')}
            </p>
          </div>
        </CardContent>
      </Card>

      <Dialog
        open={Boolean(preview)}
        onClose={() => setPreview(null)}
        title={t('set.review.title')}
        description={
          preview
            ? t(
                preview.flights.length === 1
                  ? 'set.review.desc.one'
                  : 'set.review.desc.other',
                { count: preview.flights.length },
              )
            : undefined
        }
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setPreview(null)}>
              {t('common.cancel')}
            </Button>
            <Button size="sm" onClick={handleImport}>
              {importMode === 'replace' ? t('set.review.replaceBtn') : t('set.review.mergeBtn')}
            </Button>
          </>
        }
      >
        {preview ? (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl bg-sand-50 p-3 dark:bg-white/[0.04]">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  {t('set.review.flights')}
                </p>
                <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                  {preview.flights.length}
                </p>
              </div>
              <div className="rounded-xl bg-sand-50 p-3 dark:bg-white/[0.04]">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  {t('set.review.skipped')}
                </p>
                <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                  {preview.skipped}
                </p>
              </div>
              <div className="rounded-xl bg-sand-50 p-3 dark:bg-white/[0.04]">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  {t('set.review.settings')}
                </p>
                <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                  {preview.settings ? t('set.review.included') : t('set.review.none')}
                </p>
              </div>
            </div>

            {preview.exportedAt ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('set.review.exported', {
                  date: formatDateLong(preview.exportedAt, settings.homeTimeZone),
                })}
              </p>
            ) : null}

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {t('set.review.importMode')}
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  aria-pressed={importMode === 'merge'}
                  onClick={() => setImportMode('merge')}
                  className={cn(
                    'rounded-xl border p-3 text-start transition',
                    importMode === 'merge'
                      ? 'border-ek-red/50 bg-ek-red/5 dark:border-ek-gold/50 dark:bg-ek-gold/10'
                      : 'border-sand-200 hover:bg-sand-50 dark:border-white/10 dark:hover:bg-white/5',
                  )}
                >
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {t('set.review.merge')}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                    {t('set.review.mergeDesc')}
                  </p>
                </button>
                <button
                  type="button"
                  aria-pressed={importMode === 'replace'}
                  onClick={() => setImportMode('replace')}
                  className={cn(
                    'rounded-xl border p-3 text-start transition',
                    importMode === 'replace'
                      ? 'border-rose-400/60 bg-rose-50/60 dark:border-rose-800 dark:bg-rose-950/20'
                      : 'border-sand-200 hover:bg-sand-50 dark:border-white/10 dark:hover:bg-white/5',
                  )}
                >
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {t('set.review.replace')}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                    {t('set.review.replaceDesc')}
                  </p>
                </button>
              </div>
            </div>

            {preview.settings ? (
              <div className="rounded-xl border border-sand-200 p-3.5 dark:border-white/5">
                <Switch
                  checked={restoreSettings}
                  onCheckedChange={setRestoreSettings}
                  label={t('set.review.restore')}
                  description={t('set.review.restoreDesc')}
                />
              </div>
            ) : null}

            {importMode === 'replace' ? (
              <p className="rounded-xl bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700 dark:bg-rose-950/30 dark:text-rose-200">
                {t('set.review.replaceWarn')}
              </p>
            ) : null}
          </div>
        ) : null}
      </Dialog>

      <Dialog
        open={clearOpen}
        onClose={() => setClearOpen(false)}
        title={t('set.clear.title')}
        description={t('set.clear.desc')}
        size="sm"
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setClearOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                clearFlights();
                setClearOpen(false);
                toast({
                  title: t('set.toast.cleared.title'),
                  description: t('set.toast.cleared.desc'),
                  variant: 'info',
                });
              }}
            >
              {t('set.clear.confirm')}
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {t('set.clear.warn')}
        </p>
      </Dialog>
    </div>
  );
}
