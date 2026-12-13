import { cn } from '@/lib/cn';

export function Logo({
  showText = true,
  className,
}: {
  showText?: boolean;
  className?: string;
}) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ek-red text-[13px] font-extrabold tracking-tight text-white shadow-lg shadow-ek-red/25">
        EK
      </span>
      {showText ? (
        <div className="leading-tight">
          <p className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white">
            Flight Deck
          </p>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
            Crew families
          </p>
        </div>
      ) : null}
    </div>
  );
}
