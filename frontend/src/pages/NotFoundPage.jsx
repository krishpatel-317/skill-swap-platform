import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Button, Card } from '../components/Ui';
import { usePageTitle } from '../hooks/usePageTitle';

export default function NotFoundPage() {
  usePageTitle('Page not found');
  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{ backgroundColor: 'var(--surface-canvas)' }}
    >
      <Card className="w-full max-w-md p-8 text-center space-y-4">
        <Compass className="mx-auto h-10 w-10" style={{ color: 'var(--cobalt)' }} />
        <h1 className="font-display text-2xl font-bold text-[var(--ink-primary)]">Page not found</h1>
        <p className="text-sm text-[var(--ink-muted)]">
          The page you tried to open does not exist or may have moved.
        </p>
        <div className="pt-1 flex justify-center gap-2">
          <Link to="/dashboard"><Button>Go to dashboard</Button></Link>
          <Link to="/"><Button variant="secondary">Home</Button></Link>
        </div>
      </Card>
    </div>
  );
}
