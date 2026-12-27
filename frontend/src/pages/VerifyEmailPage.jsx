import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, XCircle, Loader2, ArrowLeftRight } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { Button, Card } from '../components/Ui';

export default function VerifyEmailPage() {
  usePageTitle('Verify email');
  const [params] = useSearchParams();
  const token = params.get('token');
  const [state, setState] = useState({ status: 'loading', message: '' });
  const { refreshUser } = useAuth();
  const calledRef = useRef(false);

  useEffect(() => {
    if (calledRef.current) return;
    calledRef.current = true;

    if (!token) {
      setState({ status: 'error', message: 'The verification link is incomplete.' });
      return;
    }
    api.post('/auth/verify-email', { token })
      .then((res) => {
        setState({
          status: 'success',
          message: res.message || 'Your email is verified.',
        });
        refreshUser();
      })
      .catch((err) => {
        setState({ status: 'error', message: err.message });
      });
  }, [token, refreshUser]);

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{ backgroundColor: 'var(--surface-canvas)' }}
    >
      <Card className="w-full max-w-md p-8 text-center space-y-5">
        <div className="flex items-center justify-center gap-2 font-display font-extrabold text-[var(--ink-primary)]">
          <span
            className="flex h-8 w-8 items-center justify-center rounded-xl"
            style={{ backgroundColor: 'var(--cobalt)', color: 'var(--cobalt-ink)' }}
          >
            <ArrowLeftRight className="h-4 w-4" />
          </span>
          SkillSwap
        </div>

        {state.status === 'loading' && (
          <div className="space-y-3 py-4">
            <Loader2 className="mx-auto h-10 w-10 animate-spin" style={{ color: 'var(--cobalt)' }} />
            <h1 className="font-display text-xl font-bold">Checking your link...</h1>
            <p className="text-sm text-[var(--ink-muted)]">Just a moment.</p>
          </div>
        )}

        {state.status === 'success' && (
          <div className="space-y-3 py-2">
            <CheckCircle2 className="mx-auto h-12 w-12" style={{ color: 'var(--sage)' }} />
            <h1 className="font-display text-2xl font-bold">Email verified</h1>
            <p className="text-sm text-[var(--ink-muted)]">
              Your email is verified. You got 3 free credits.
            </p>
            <div className="pt-2">
              <Link to="/dashboard"><Button>Go to dashboard</Button></Link>
            </div>
          </div>
        )}

        {state.status === 'error' && (
          <div className="space-y-3 py-2">
            <XCircle className="mx-auto h-12 w-12" style={{ color: 'var(--brick)' }} />
            <h1 className="font-display text-2xl font-bold">Link expired or invalid</h1>
            <p className="text-sm text-[var(--ink-muted)]">{state.message}</p>
            <div className="pt-2">
              <Link to="/dashboard"><Button variant="secondary">Back to dashboard</Button></Link>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
