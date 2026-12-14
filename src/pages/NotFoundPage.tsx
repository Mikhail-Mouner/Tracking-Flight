import { Link } from 'react-router-dom';
import { Compass, LayoutDashboard, Search } from 'lucide-react';
import { buttonStyles } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { useI18n } from '@/hooks/useI18n';

export function NotFoundPage() {
  const { t } = useI18n();
  return (
    <div className="py-6">
      <EmptyState
        icon={Compass}
        title={t('nf.title')}
        description={t('nf.desc')}
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <Link to="/" className={buttonStyles()}>
              <LayoutDashboard className="h-4 w-4" /> {t('nav.dashboard')}
            </Link>
            <Link to="/track" className={buttonStyles({ variant: 'secondary' })}>
              <Search className="h-4 w-4" /> {t('common.trackFlight')}
            </Link>
          </div>
        }
      />
    </div>
  );
}
