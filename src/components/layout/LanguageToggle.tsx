import { Languages } from 'lucide-react';
import { useSettings } from '@/hooks/useStore';
import { useI18n } from '@/hooks/useI18n';
import { cn } from '@/lib/cn';

export function LanguageToggle({ className }: { className?: string }) {
  const { updateSettings } = useSettings();
  const { language, t } = useI18n();
  const next = language === 'en' ? 'ar' : 'en';
  const short = language === 'en' ? 'EN' : 'ع';
  const label = t('a11y.switchLanguage');

  return (
    <button
      type="button"
      onClick={() => updateSettings({ language: next })}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex h-9 items-center gap-1.5 rounded-xl border border-sand-300 bg-white/70 px-2.5 text-slate-600 transition hover:bg-sand-50 hover:text-slate-900 dark:border-slate-700 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white',
        className,
      )}
    >
      <Languages className="h-4 w-4" />
      <span className="text-[11px] font-bold">{short}</span>
    </button>
  );
}
