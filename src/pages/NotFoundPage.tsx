import { Link } from 'react-router-dom';
import { Compass, LayoutDashboard, Search } from 'lucide-react';
import { buttonStyles } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';

export function NotFoundPage() {
  return (
    <div className="py-6">
      <EmptyState
        icon={Compass}
        title="This gate doesn't exist"
        description="The page you were looking for has taken off. Head back to the dashboard or track a flight instead."
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <Link to="/" className={buttonStyles()}>
              <LayoutDashboard className="h-4 w-4" /> Dashboard
            </Link>
            <Link to="/track" className={buttonStyles({ variant: 'secondary' })}>
              <Search className="h-4 w-4" /> Track a flight
            </Link>
          </div>
        }
      />
    </div>
  );
}
