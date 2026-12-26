import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftRight, MailCheck } from 'lucide-react';
import { api } from '../api/client';
import { usePageTitle } from '../hooks/usePageTitle';
import { Alert, Button, Card, Input } from '../components/Ui';

export default function ForgotPasswordPage() {
  usePageTitle('Forgot password');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.post('/auth/forgot-password', { email: email.trim() });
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
            <MailCheck className="mx-auto h-11 w-11" style={{ color: 'var(--sage)' }} />
            <h1 className="font-display text-2xl font-bold">Check your inbox</h1>
            <p className="text-sm text-[var(--ink-muted)]">
              If an account exists for <strong>{email}</strong>, we sent a password reset link. It expires in 30 minutes.
            </p>
            <Link to="/auth"><Button variant="secondary" className="mt-2">Back to sign in</Button></Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="text-center">
              <h1 className="font-display text-2xl font-bold">Forgot password</h1>
              <p className="mt-1 text-sm text-[var(--ink-muted)]">
                Enter your email and we will send a single-use reset link.
              </p>
            </div>
            {error && <Alert type="error">{error}</Alert>}
            <Input
              label="Email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
            <Button type="submit" disabled={submitting} size="lg" className="w-full">
              {submitting ? 'Sending...' : 'Send reset link'}
            </Button>
            <p className="text-center text-xs text-[var(--ink-muted)]">
              <Link to="/auth" className="hover:underline" style={{ color: 'var(--cobalt)' }}>Back to sign in</Link>
            </p>
          </form>
        )}
      </Card>
    </div>
  );
}
