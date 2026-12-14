import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/cn';

const VARIANTS = {
  primary:
    'bg-ek-red text-white shadow-lg shadow-ek-red/25 hover:bg-ek-red-600 active:bg-ek-red-700',
  secondary:
    'border border-sand-300 bg-white/80 text-slate-700 hover:bg-sand-50 dark:border-slate-700 dark:bg-white/5 dark:text-slate-100 dark:hover:bg-white/10',
  ghost:
    'text-slate-600 hover:bg-sand-200/60 dark:text-slate-300 dark:hover:bg-white/10',
  danger:
    'bg-rose-600 text-white shadow-lg shadow-rose-600/20 hover:bg-rose-500',
  gold:
    'bg-ek-gold text-ink-950 shadow-lg shadow-ek-gold/25 hover:bg-[#d8b25c]',
} as const;

const SIZES = {
  sm: 'h-9 gap-1.5 rounded-lg px-3 text-xs',
  md: 'h-11 gap-2 rounded-xl px-4 text-sm',
  lg: 'h-12 gap-2 rounded-xl px-5 text-sm',
  icon: 'h-10 w-10 rounded-xl',
} as const;

export type ButtonVariant = keyof typeof VARIANTS;
export type ButtonSize = keyof typeof SIZES;

const BASE =
  'group inline-flex select-none items-center justify-center font-semibold transition-[color,background-color,border-color,box-shadow,transform] duration-200 motion-safe:active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50';

export function buttonStyles({
  variant = 'primary',
  size = 'md',
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}): string {
  return cn(BASE, VARIANTS[variant], SIZES[size], className);
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  className,
  children,
  disabled,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonStyles({ variant, size, className })}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <Loader2 className={cn('animate-spin', children ? 'h-4 w-4' : 'h-5 w-5')} />
      ) : icon ? (
        <span className="inline-flex transition-transform duration-200 motion-safe:group-hover:scale-110">
          {icon}
        </span>
      ) : null}
      {children}
    </button>
  );
}
