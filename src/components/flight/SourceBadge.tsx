import { FlaskConical, Radio, WifiOff } from 'lucide-react';
import { useI18n } from '@/hooks/useI18n';
import { cn } from '@/lib/cn';

export function SourceBadge({
  source,
  fallbackReason,
  onDark = false,
  className,
}: {
  source: 'live' | 'mock';
  fallbackReason?: string;
  onDark?: boolean;
  className?: string;
}) {
  const { t } = useI18n();
  const isLive = source === 'live';
  const Icon = isLive ? Radio : fallbackReason ? WifiOff : FlaskConical;
  const label = isLive
    ? t('source.live')
    : fallbackReason
      ? t('source.fallback')
      : t('source.demo');

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset',
        isLive
          ? onDark
            ? 'bg-emerald-400/15 text-emerald-100 ring-emerald-300/30'
            : 'bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-200 dark:ring-emerald-800'
          : onDark
            ? 'bg-white/10 text-amber-100 ring-white/20'
            : 'bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-900/30 dark:text-amber-200 dark:ring-amber-800',
        className,
      )}
    >
      <Icon className="h-3 w-3" />
      {label}
    </span>
  );
}
