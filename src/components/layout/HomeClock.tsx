import { Clock3 } from 'lucide-react';
import { useNow } from '@/hooks/useNow';
import { useI18n } from '@/hooks/useI18n';
import { useSettings } from '@/hooks/useStore';
import {
  formatClock,
  formatDateShort,
  zoneAbbreviation,
} from '@/lib/datetime';
import { cn } from '@/lib/cn';

export function HomeClock({ className }: { className?: string }) {
  const { t } = useI18n();
  const { settings } = useSettings();
  const now = useNow(1_000);
  const timeZone = settings.homeTimeZone;

  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sand-200/70 text-slate-500 dark:bg-white/5 dark:text-slate-300">
        <Clock3 className="h-4 w-4" />
      </span>
      <div className="leading-tight">
        <div className="tnum text-sm font-bold text-slate-900 dark:text-white">
          {formatClock(now, timeZone)}{' '}
          <span className="text-[10px] font-semibold text-slate-400">
            {zoneAbbreviation(now, timeZone)}
          </span>
        </div>
        <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
          {t('clock.home')} · {formatDateShort(now, timeZone)}
        </div>
      </div>
    </div>
  );
}
