import { Link, useLocation } from 'react-router-dom';
import { HomeClock } from '@/components/layout/HomeClock';
import { LanguageToggle } from '@/components/layout/LanguageToggle';
import { Logo } from '@/components/layout/Logo';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { navTitleForPath } from '@/components/layout/nav';
import { useI18n } from '@/hooks/useI18n';
import { useSettings } from '@/hooks/useStore';

function initials(name?: string): string {
  const trimmed = name?.trim();
  if (!trimmed) return 'EK';
  return trimmed
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function Topbar() {
  const { t } = useI18n();
  const { pathname } = useLocation();
  const { settings } = useSettings();
  const title = navTitleForPath(pathname);

  return (
    <header className="sticky top-0 z-40 border-b border-sand-200/80 bg-sand-100/85 backdrop-blur-xl dark:border-white/5 dark:bg-ink-950/80">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="lg:hidden" aria-label={t('a11y.home')}>
          <Logo />
        </Link>
        <div className="hidden min-w-0 lg:block">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
            {t('shell.ekFlightDeck')}
          </p>
          <p className="truncate text-sm font-bold text-slate-900 dark:text-white">{title}</p>
        </div>

        <div className="ms-auto flex items-center gap-2">
          <HomeClock className="hidden sm:flex" />
          <LanguageToggle />
          <ThemeToggle />
          <Link
            to="/settings"
            aria-label={t('a11y.profileSettings')}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-ek-red/10 text-[11px] font-extrabold text-ek-red ring-1 ring-inset ring-ek-red/20 transition hover:bg-ek-red/15 dark:bg-ek-gold/15 dark:text-ek-gold dark:ring-ek-gold/25"
          >
            {initials(settings.displayName)}
          </Link>
        </div>
      </div>
    </header>
  );
}
