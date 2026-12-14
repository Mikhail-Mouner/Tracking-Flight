import { formatDayOffset } from '@/lib/datetime';
import { useI18n } from '@/hooks/useI18n';
import { cn } from '@/lib/cn';

export function DayOffsetBadge({
  offset,
  className,
}: {
  offset: number;
  className?: string;
}) {
  const { t } = useI18n();
  if (!offset) return null;
  return (
    <span
      className={cn(
        'rounded-md bg-ek-gold/20 px-1.5 py-0.5 text-[10px] font-bold leading-none text-[#87671b] ring-1 ring-inset ring-ek-gold/30 dark:text-ek-gold-soft',
        className,
      )}
      title={t(offset > 0 ? 'dayOffset.after' : 'dayOffset.before')}
    >
      {formatDayOffset(offset)}
    </span>
  );
}
