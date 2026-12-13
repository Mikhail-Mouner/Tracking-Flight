import { Moon, Sun } from 'lucide-react';
import { useSettings } from '@/hooks/useStore';
import { cn } from '@/lib/cn';

export function ThemeToggle({
  withLabel = false,
  className,
}: {
  withLabel?: boolean;
  className?: string;
}) {
  const { resolvedTheme, updateSettings } = useSettings();
  const isDark = resolvedTheme === 'dark';
  const next = isDark ? 'light' : 'dark';

  return (
    <button
      type="button"
      onClick={() => updateSettings({ theme: next })}
      aria-label={`Switch to ${next} mode`}
      title={`Switch to ${next} mode`}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-xl border border-sand-300 bg-white/70 text-slate-600 transition hover:bg-sand-50 hover:text-slate-900 dark:border-slate-700 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white',
        withLabel ? 'h-10 px-3 text-xs font-semibold' : 'h-9 w-9',
        className,
      )}
    >
      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      {withLabel ? <span>{isDark ? 'Light mode' : 'Dark mode'}</span> : null}
    </button>
  );
}
