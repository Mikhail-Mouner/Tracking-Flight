import { useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import {
  Check,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Monitor,
  Moon,
  RotateCcw,
  ShieldCheck,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import type { ImportPreview, ThemePreference } from '@/types/settings';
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
import { useFlights, useSettings } from '@/hooks/useStore';
import { useI18n } from '@/hooks/useI18n';
import { LANGUAGES } from '@/lib/i18n';
import {
  buildExportEnvelope,
  downloadJson,
  exportFileName,
  parseImportPayload,
  readJsonFile,
} from '@/lib/exportImport';
import { formatDateLong } from '@/lib/datetime';
import { cn } from '@/lib/cn';

const THEME_OPTIONS: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
];

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong.';
}

export function SettingsPage() {
  const { settings, updateSettings } = useSettings();
  const { t } = useI18n();
  const { flights, activeFlightId, clearFlights, loadDemoData, importData } = useFlights();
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

  const saveProfile = () => {
    updateSettings({
      displayName: displayName.trim() || undefined,
      crewName: crewName.trim() || undefined,
    });
    toast({
      title: 'Profile saved',
      description: 'Greetings and the dashboard avatar are updated.',
      variant: 'success',
    });
  };

  const saveApiKey = () => {
    const trimmed = apiKey.trim();
    updateSettings({ apiKey: trimmed || undefined });
    toast({
      title: trimmed ? 'API key saved' : 'API key cleared',
      description: trimmed
        ? 'Live AeroDataBox lookups will use this key.'
        : 'Lookups will use demo data unless a key exists in the environment.',
      variant: trimmed ? 'success' : 'info',
    });
  };

  const handleZoneChange = (zone: string) => {
    updateSettings({ homeTimeZone: zone });
    toast({
      title: 'Home time zone updated',
      description: `${timeZoneLabel(zone)} (${zone}) is now home.`,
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
      title: 'Backup downloaded',
      description: `${flights.length} flight${flights.length === 1 ? '' : 's'} exported${
        settings.includeKeyInExport ? ' including your API key' : ''
      }.`,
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
      toast({ title: 'Import failed', description: message, variant: 'error' });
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
      title: 'Backup imported',
      description: `${preview.flights.length} flight${
        preview.flights.length === 1 ? '' : 's'
      } ${importMode === 'replace' ? 'replaced your board' : 'merged into your board'}.`,
      variant: 'success',
    });
    setPreview(null);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Preferences"
        title="Settings"
        description="Set your home time zone, tune the theme, connect live data, and keep a local backup."
        actions={
          <Badge
            variant={settings.demoMode ? 'gold' : 'emerald'}
            dot={settings.demoMode ? 'bg-ek-gold' : 'bg-emerald-500'}
          >
            {settings.demoMode ? 'Demo mode' : 'Live data enabled'}
          </Badge>
        }
      />

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Family profile</CardTitle>
              <CardDescription>
                Names and the home time zone that shape family-facing clocks.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Your name"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              placeholder="e.g. Layla"
              hint="Used in the dashboard greeting."
              autoComplete="name"
            />
            <Input
              label="Crew member"
              value={crewName}
              onChange={(event) => setCrewName(event.target.value)}
              placeholder="e.g. Amira"
              hint="Optional — the person flying."
              autoComplete="off"
            />
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Home time zone
              </label>
              <TimeZoneCombobox
                value={settings.homeTimeZone}
                onChange={handleZoneChange}
              />
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                Search by city or zone. This drives “home” times, day offsets, and
                contact windows.
              </p>
            </div>
          </CardContent>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-sand-200 px-5 py-3 dark:border-white/5 sm:px-6">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Home: {timeZoneLabel(settings.homeTimeZone)} · {settings.homeTimeZone}
            </p>
            <Button size="sm" onClick={saveProfile}>
              Save profile
            </Button>
          </div>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Appearance</CardTitle>
              <CardDescription>Choose how the board looks.</CardDescription>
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
                    {option.label}
                    {active ? <Check className="h-3 w-3" /> : null}
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
              System follows your device. The theme is saved in this browser and applied
              before the app paints.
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
            <CardTitle>Live flight data</CardTitle>
            <CardDescription>
              Optional AeroDataBox via RapidAPI. Demo data always works without a key.
            </CardDescription>
          </div>
          <Badge variant={settings.apiKey ? 'emerald' : 'neutral'}>
            {settings.apiKey ? 'Key saved' : 'No key'}
          </Badge>
        </CardHeader>
        <CardContent className="space-y-5">
          <Switch
            checked={settings.demoMode}
            onCheckedChange={(checked) => updateSettings({ demoMode: checked })}
            label="Demo mode"
            description="Generate deterministic, realistic flights. Turn this off to request live data when a key is available."
          />

          <div className="border-t border-sand-200 pt-4 dark:border-white/5">
            <div className="flex flex-wrap items-end gap-2">
              <div className="min-w-0 flex-1">
                <Input
                  label="AeroDataBox RapidAPI key"
                  type={showKey ? 'text' : 'password'}
                  value={apiKey}
                  onChange={(event) => setApiKey(event.target.value)}
                  placeholder="Paste your X-RapidAPI-Key"
                  icon={<KeyRound className="h-4 w-4" />}
                  autoComplete="off"
                  spellCheck={false}
                  hint="Stored only in this browser. Sent only to RapidAPI as the X-RapidAPI-Key header."
                  suffix={
                    <button
                      type="button"
                      onClick={() => setShowKey((current) => !current)}
                      aria-label={showKey ? 'Hide API key' : 'Show API key'}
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
                Save key
              </Button>
            </div>
          </div>

          <div className="rounded-xl border border-sand-200 p-3.5 dark:border-white/5">
            <Switch
              checked={settings.includeKeyInExport}
              onCheckedChange={(checked) => updateSettings({ includeKeyInExport: checked })}
              label="Include API key in exports"
              description="Off by default. Only enable if you are storing the backup somewhere private."
            />
          </div>

          <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
            The free AeroDataBox tier has a small monthly quota, so lookups are manual and
            cached for a few minutes. If live data fails, a demo flight is shown with a clear
            fallback label.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Backup & data</CardTitle>
            <CardDescription>
              {flights.length} flight{flights.length === 1 ? '' : 's'} stored locally in this
              browser.
            </CardDescription>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleExport}
            icon={<Download className="h-3.5 w-3.5" />}
          >
            Export JSON
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sand-200 p-4 dark:border-white/5">
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                Import a backup
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Choose a JSON export. You can merge it with your board or replace
                everything.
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
              Choose file
            </Button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-sand-200 p-4 dark:border-white/5">
              <p className="text-sm font-bold text-slate-900 dark:text-white">Demo board</p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Restore the sample rotation and history without touching your settings.
              </p>
              <Button
                variant="secondary"
                size="sm"
                className="mt-3"
                onClick={() => {
                  loadDemoData();
                  toast({
                    title: 'Demo flights loaded',
                    description: 'The sample rotation is back on your board.',
                    variant: 'info',
                  });
                }}
                icon={<RotateCcw className="h-3.5 w-3.5" />}
              >
                Reload demo
              </Button>
            </div>

            <div className="rounded-xl border border-rose-200/70 bg-rose-50/40 p-4 dark:border-rose-900/40 dark:bg-rose-950/10">
              <p className="text-sm font-bold text-slate-900 dark:text-white">Clear flight log</p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Remove every saved flight and note. Your profile, theme, and API key stay.
              </p>
              <Button
                variant="danger"
                size="sm"
                className="mt-3"
                onClick={() => setClearOpen(true)}
                disabled={flights.length === 0}
                icon={<Trash2 className="h-3.5 w-3.5" />}
              >
                Clear all flights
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
              Local-first and private
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Flights, notes, and settings live in this browser's localStorage. Nothing is
              sent to a server of ours. Live lookups go directly from this browser to
              AeroDataBox through RapidAPI using your key. Back up before clearing browser
              data.
            </p>
          </div>
        </CardContent>
      </Card>

      <Dialog
        open={Boolean(preview)}
        onClose={() => setPreview(null)}
        title="Review backup"
        description={
          preview
            ? `${preview.flights.length} flight${
                preview.flights.length === 1 ? '' : 's'
              } found in this file.`
            : undefined
        }
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setPreview(null)}>
              Cancel
            </Button>
            <Button size="sm" onClick={handleImport}>
              {importMode === 'replace' ? 'Replace board' : 'Merge flights'}
            </Button>
          </>
        }
      >
        {preview ? (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl bg-sand-50 p-3 dark:bg-white/[0.04]">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  Flights
                </p>
                <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                  {preview.flights.length}
                </p>
              </div>
              <div className="rounded-xl bg-sand-50 p-3 dark:bg-white/[0.04]">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  Skipped
                </p>
                <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                  {preview.skipped}
                </p>
              </div>
              <div className="rounded-xl bg-sand-50 p-3 dark:bg-white/[0.04]">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  Settings
                </p>
                <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                  {preview.settings ? 'Included' : 'None'}
                </p>
              </div>
            </div>

            {preview.exportedAt ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Exported {formatDateLong(preview.exportedAt, settings.homeTimeZone)}
              </p>
            ) : null}

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Import mode
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  aria-pressed={importMode === 'merge'}
                  onClick={() => setImportMode('merge')}
                  className={cn(
                    'rounded-xl border p-3 text-left transition',
                    importMode === 'merge'
                      ? 'border-ek-red/50 bg-ek-red/5 dark:border-ek-gold/50 dark:bg-ek-gold/10'
                      : 'border-sand-200 hover:bg-sand-50 dark:border-white/10 dark:hover:bg-white/5',
                  )}
                >
                  <p className="text-sm font-bold text-slate-900 dark:text-white">Merge</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                    Keep existing flights and add newer copies from the backup.
                  </p>
                </button>
                <button
                  type="button"
                  aria-pressed={importMode === 'replace'}
                  onClick={() => setImportMode('replace')}
                  className={cn(
                    'rounded-xl border p-3 text-left transition',
                    importMode === 'replace'
                      ? 'border-rose-400/60 bg-rose-50/60 dark:border-rose-800 dark:bg-rose-950/20'
                      : 'border-sand-200 hover:bg-sand-50 dark:border-white/10 dark:hover:bg-white/5',
                  )}
                >
                  <p className="text-sm font-bold text-slate-900 dark:text-white">Replace</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                    Delete the current log and use only the flights in this file.
                  </p>
                </button>
              </div>
            </div>

            {preview.settings ? (
              <div className="rounded-xl border border-sand-200 p-3.5 dark:border-white/5">
                <Switch
                  checked={restoreSettings}
                  onCheckedChange={setRestoreSettings}
                  label="Restore settings too"
                  description="Home time zone, theme, profile, demo mode, and API key from the backup."
                />
              </div>
            ) : null}

            {importMode === 'replace' ? (
              <p className="rounded-xl bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700 dark:bg-rose-950/30 dark:text-rose-200">
                Replace removes every flight currently on this board.
              </p>
            ) : null}
          </div>
        ) : null}
      </Dialog>

      <Dialog
        open={clearOpen}
        onClose={() => setClearOpen(false)}
        title="Clear the flight log?"
        description="This removes saved flights and notes from this browser."
        size="sm"
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setClearOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                clearFlights();
                setClearOpen(false);
                toast({
                  title: 'Flight log cleared',
                  description: 'Settings and API key were left untouched.',
                  variant: 'info',
                });
              }}
            >
              Clear all
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Your profile, home time zone, theme, and API key will stay. Export a backup first
          if you may want these flights later.
        </p>
      </Dialog>
    </div>
  );
}
