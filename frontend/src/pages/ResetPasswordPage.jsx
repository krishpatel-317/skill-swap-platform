import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeftRight, CheckCircle2 } from 'lucide-react';
import { api } from '../api/client';
import { usePageTitle } from '../hooks/usePageTitle';
import { Alert, Button, Card, Input } from '../components/Ui';

export default function ResetPasswordPage() {
  usePageTitle('Reset password');
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!token) {
      setError('Reset link is missing its token.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/auth/reset-password', { token, password });
      setDone(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ backgroundColor: 'var(--surface-canvas)' }}>
      <Card className="w-full max-w-md p-7 space-y-5">
        <Link to="/" className="flex items-center justify-center gap-2 font-display font-extrabold text-[var(--ink-primary)]">
          <span
            className="flex h-8 w-8 items-center justify-center rounded-xl"
            style={{ backgroundColor: 'var(--cobalt)', color: 'var(--cobalt-ink)' }}
          >
            <ArrowLeftRight className="h-4 w-4" />
          </span>
          SkillSwap
        </Link>

        {done ? (
          <div className="text-center space-y-3 py-2">
            <CheckCircle2 className="mx-auto h-11 w-11" style={{ color: 'var(--sage)' }} />
            <h1 className="font-display text-2xl font-bold">Password updated</h1>
            <p className="text-sm text-[var(--ink-muted)]">You can now sign in with your new password.</p>
            <Link to="/auth"><Button className="mt-2">Sign in</Button></Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="text-center">
              <h1 className="font-display text-2xl font-bold">Choose a new password</h1>
              <p className="mt-1 text-sm text-[var(--ink-muted)]">
                Enter a new password with at least 6 characters.
              </p>
            </div>
            {error && <Alert type="error">{error}</Alert>}
            <Input
              label="New password"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <Input
              label="Confirm password"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
            <Button type="submit" disabled={submitting} size="lg" className="w-full">
              {submitting ? 'Updating...' : 'Update password'}
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}
