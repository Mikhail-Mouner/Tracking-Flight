import { Moon, Sun } from 'lucide-react';
import { useI18n } from '@/hooks/useI18n';
import { useSettings } from '@/hooks/useStore';
import { cn } from '@/lib/cn';

export function ThemeToggle({
  withLabel = false,
  className,
}: {
  withLabel?: boolean;
  className?: string;
}) {
  const { t } = useI18n();
  const { resolvedTheme, updateSettings } = useSettings();
  const isDark = resolvedTheme === 'dark';
  const next = isDark ? 'light' : 'dark';
  const switchLabel = isDark ? t('theme.switchToLight') : t('theme.switchToDark');

  return (
    <button
      type="button"
      onClick={() => updateSettings({ theme: next })}
      aria-label={switchLabel}
      title={switchLabel}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-xl border border-sand-300 bg-white/70 text-slate-600 transition hover:bg-sand-50 hover:text-slate-900 dark:border-slate-700 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white',
        withLabel ? 'h-10 px-3 text-xs font-semibold' : 'h-9 w-9',
        className,
      )}
    >
      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      {withLabel ? (
        <span>{isDark ? t('theme.lightMode') : t('theme.darkMode')}</span>
      ) : null}
    </button>
  );
}
