import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeftRight, Eye, EyeOff, Sun, Moon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { warmUpServer } from '../api/client';
import { Alert, Button, Input } from '../components/Ui';

export default function AuthPage() {
  const [params] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { login, register } = useAuth();
  const { dark, toggleTheme } = useTheme();
  const toast = useToast();

  const [mode, setMode] = useState(params.get('mode') === 'register' ? 'register' : 'login');
  usePageTitle(mode === 'login' ? 'Sign in' : 'Create account');

  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({
    username: '',
    email: '',
    displayName: '',
    password: '',
    bio: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [takingLong, setTakingLong] = useState(false);

  useEffect(() => {
    warmUpServer();
  }, []);

  const returnTo = location.state?.from?.pathname || '/dashboard';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (mode === 'register') {
      const trimmedUser = form.username.trim();
      if (!/^[a-zA-Z0-9._-]{3,30}$/.test(trimmedUser)) {
        setError('Username must be 3–30 characters using only letters, numbers, . _ - (no @ or spaces).');
        return;
      }
      if (trimmedUser.toLowerCase() === form.email.trim().toLowerCase()) {
        setError('Username must be different from your email address.');
        return;
      }
    } else if (form.username.trim().length < 3) {
      setError('Username must be at least 3 characters.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setSubmitting(true);
    setTakingLong(false);
    const slowTimer = setTimeout(() => setTakingLong(true), 2500);
    try {
      if (mode === 'login') {
        await login(form.username.trim(), form.password);
        toast.success('Signed in.');
      } else {
        await register({
          username: form.username.trim(),
          email: form.email.trim(),
          displayName: form.displayName.trim() || form.username.trim(),
          password: form.password,
          bio: form.bio.trim(),
        });
        toast.success('Account created. Check your inbox to verify your email.');
      }
      navigate(returnTo, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      clearTimeout(slowTimer);
      setSubmitting(false);
      setTakingLong(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12" style={{ backgroundColor: 'var(--surface-canvas)' }}>
      {/* Left info panel (desktop) */}
      <aside
        className="hidden lg:flex lg:col-span-5 flex-col justify-between p-10"
        style={{ backgroundColor: 'var(--surface-subtle)', borderRight: '1px solid var(--line)' }}
      >
        <Link to="/" className="flex items-center gap-2.5 w-fit">
          <span
            className="flex h-9 w-9 items-center justify-center rounded-xl"
            style={{ backgroundColor: 'var(--cobalt)', color: 'var(--cobalt-ink)' }}
          >
            <ArrowLeftRight className="h-4 w-4" />
          </span>
          <span className="font-display text-lg font-extrabold text-[var(--ink-primary)]">SkillSwap</span>
        </Link>

        <div className="space-y-4 max-w-sm">
          <h1 className="font-display text-3xl font-extrabold leading-tight text-[var(--ink-primary)]">
            Teach what you know. Learn something new.
          </h1>
          <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
            List your skills, match 1-on-1 or in a 3-person circle, and book sessions with clear goals.
            Verify your email to start with 3 credits.
          </p>
        </div>

        <p className="text-xs text-[var(--ink-muted)]">
          Your email and credit balance are never shown to other users.
        </p>
      </aside>

      {/* Form column */}
      <div className="lg:col-span-7 flex flex-col justify-center px-4 py-8 sm:px-8">
        <div className="mx-auto w-full max-w-md space-y-6">
          <div className="flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2 lg:hidden">
              <span
                className="flex h-8 w-8 items-center justify-center rounded-xl"
                style={{ backgroundColor: 'var(--cobalt)', color: 'var(--cobalt-ink)' }}
              >
                <ArrowLeftRight className="h-4 w-4" />
              </span>
              <span className="font-display font-extrabold text-[var(--ink-primary)]">SkillSwap</span>
            </Link>
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="ml-auto rounded-full p-2 transition hover:opacity-85 cursor-pointer"
              style={{ backgroundColor: 'var(--cobalt-soft)', color: 'var(--cobalt)' }}
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>

          <div className="passbook-card rounded-2xl p-6 sm:p-7 space-y-5">
            <div>
              <h2 className="font-display text-2xl font-bold text-[var(--ink-primary)]">
                {mode === 'login' ? 'Sign in' : 'Create your account'}
              </h2>
              <p className="mt-1 text-sm text-[var(--ink-muted)]">
                {mode === 'login'
                  ? 'Enter your username and password.'
                  : 'Verify your email after signing up to get 3 credits.'}
              </p>
            </div>

            <div className="grid grid-cols-2 rounded-full p-1" style={{ backgroundColor: 'var(--surface-subtle)' }}>
              <button
                type="button"
                onClick={() => { setMode('login'); setError(''); }}
                className="min-h-[38px] rounded-full text-sm font-semibold transition cursor-pointer"
                style={
                  mode === 'login'
                    ? { backgroundColor: 'var(--surface-elevated)', color: 'var(--ink-primary)', boxShadow: 'var(--shadow-card)' }
                    : { color: 'var(--ink-muted)' }
                }
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => { setMode('register'); setError(''); }}
                className="min-h-[38px] rounded-full text-sm font-semibold transition cursor-pointer"
                style={
                  mode === 'register'
                    ? { backgroundColor: 'var(--surface-elevated)', color: 'var(--ink-primary)', boxShadow: 'var(--shadow-card)' }
                    : { color: 'var(--ink-muted)' }
                }
              >
                Create account
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {error && <Alert type="error">{error}</Alert>}

              <Input
                label="Username"
                required
                minLength={3}
                autoComplete="username"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                placeholder={mode === 'register' ? 'e.g. krishpatel' : 'Enter your username'}
                hint={mode === 'register' ? '3–30 chars: letters, numbers, . _ - (no @ or spaces).' : undefined}
              />

              {mode === 'register' && (
                <>
                  <Input
                    label="Email"
                    type="email"
                    required
                    autoComplete="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@example.com"
                    hint="Kept private. Used for verification and session alerts."
                  />
                  <Input
                    label="Display name"
                    value={form.displayName}
                    onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                    placeholder="How others will see you"
                  />
                </>
              )}

              <div className="relative">
                <Input
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="At least 6 characters"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-[33px] rounded-full p-1.5 text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              {mode === 'login' && (
                <div className="text-right">
                  <Link
                    to="/forgot-password"
                    className="text-xs font-medium hover:underline"
                    style={{ color: 'var(--cobalt)' }}
                  >
                    Forgot password?
                  </Link>
                </div>
              )}

              {mode === 'register' && (
                <Input
                  label="Short bio (optional)"
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  placeholder="What do you teach or want to learn?"
                />
              )}

              <Button type="submit" disabled={submitting} size="lg" className="w-full">
                {submitting ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create account'}
              </Button>
              {takingLong && (
                <p className="text-center text-xs text-[var(--ink-muted)]">
                  Waking up the server — the first request after idle can take up to 45 seconds.
                </p>
              )}
            </form>
          </div>

          <p className="text-center text-xs text-[var(--ink-muted)]">
            By continuing, you agree to the{' '}
            <Link to="/terms" className="hover:underline" style={{ color: 'var(--cobalt)' }}>Terms</Link>
            {' '}and{' '}
            <Link to="/privacy" className="hover:underline" style={{ color: 'var(--cobalt)' }}>Privacy policy</Link>.
          </p>
        </div>
      </div>
    </div>
  );
}
