import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { MobileNav } from '@/components/layout/MobileNav';
import { StorageBanner } from '@/components/layout/StorageBanner';
import { navTitleForPath } from '@/components/layout/nav';
import { useI18n } from '@/hooks/useI18n';

export function AppShell() {
  const { t, language } = useI18n();
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = `${navTitleForPath(pathname)} · ${t('shell.ekFlightDeck')}`;
  }, [pathname, language, t]);

  return (
    <div className="min-h-screen lg:ps-64">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-[120] focus:rounded-lg focus:bg-ek-red focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        {t('app.skip')}
      </a>
      <Sidebar />
      <div className="flex min-h-screen flex-col">
        <Topbar />
        <main
          id="main"
          className="mx-auto w-full max-w-7xl flex-1 px-4 pb-24 pt-5 sm:px-6 lg:px-8 lg:pb-10 lg:pt-7"
        >
          <StorageBanner />
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
      <MobileNav />
    </div>
  );
}
