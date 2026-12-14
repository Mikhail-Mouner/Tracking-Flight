import type { FlightStatusKey } from '@/types/flight';
import { Badge } from '@/components/ui/Badge';
import { useI18n } from '@/hooks/useI18n';
import { progressText } from '@/lib/i18n';
import { statusMeta } from '@/lib/status';
import { cn } from '@/lib/cn';

export function StatusBadge({
  status,
  className,
  withDot = true,
}: {
  status: FlightStatusKey;
  className?: string;
  withDot?: boolean;
}) {
  const meta = statusMeta(status);
  const { t } = useI18n();
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold leading-none ring-1 ring-inset',
        meta.badge,
        className,
      )}
    >
      {withDot ? <span className={cn('h-1.5 w-1.5 rounded-full', meta.dot)} /> : null}
      {t(`status.${status}`)}
    </span>
  );
}

export function ProgressBadge({ label }: { label: string }) {
  return (
    <Badge
      variant={
        label === 'Landed'
          ? 'emerald'
          : label === 'Delayed'
            ? 'amber'
            : label === 'En Route' || label === 'Landing Soon'
              ? 'sky'
              : 'neutral'
      }
      dot={label === 'En Route' ? 'bg-sky-500' : undefined}
    >
      {progressText(label)}
    </Badge>
  );
}
