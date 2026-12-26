import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeftRight, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Alert, Button, Card, Input } from '../components/Ui';

const DEMO_USERS = [
  { username: 'alice', label: 'Alice', role: 'Java & React' },
  { username: 'bob', label: 'Bob', role: 'UI/UX & SQL' },
  { username: 'charlie', label: 'Charlie', role: 'Python & Data' },
  { username: 'dana', label: 'Dana', role: 'Unverified' },
  { username: 'admin', label: 'Admin', role: 'Disputes' },
];

export default function AuthPage() {
  const [params] = useSearchParams();
  const [mode, setMode] = useState(params.get('mode') === 'register' ? 'register' : 'login');
  const [form, setForm] = useState({
    username: '',
    email: '',
    displayName: '',
    password: '',
    bio: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(form.username, form.password);
      } else {
        await register({
          username: form.username,
          email: form.email,
          displayName: form.displayName || form.username,
          password: form.password,
          bio: form.bio,
        });
      }
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const quickFillDemo = (username) => {
    setMode('login');
    setError('');
    setForm((f) => ({ ...f, username, password: 'demo123' }));
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-stone-50 dark:bg-[#0c0d10] p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white dark:bg-emerald-500 dark:text-stone-950">
              <ArrowLeftRight className="h-5 w-5" />
            </div>
            <span className="text-xl font-extrabold tracking-tight text-stone-900 dark:text-white">
              SkillSwap
            </span>
          </Link>
          <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">
            {mode === 'login' ? 'Welcome back — sign in to continue.' : 'Create your free peer-learning account.'}
          </p>
        </div>

        <Card className="p-6">
          {/* Tabs */}
          <div className="grid grid-cols-2 rounded-xl bg-stone-100 p-1 dark:bg-white/5 mb-5">
            <button
              type="button"
              onClick={() => { setMode('login'); setError(''); }}
              className={`rounded-lg py-2 text-sm font-semibold transition cursor-pointer ${
                mode === 'login'
                  ? 'bg-white text-stone-900 shadow-xs dark:bg-[#1e212b] dark:text-white'
                  : 'text-stone-500 dark:text-stone-400'
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => { setMode('register'); setError(''); }}
              className={`rounded-lg py-2 text-sm font-semibold transition cursor-pointer ${
                mode === 'register'
                  ? 'bg-white text-stone-900 shadow-xs dark:bg-[#1e212b] dark:text-white'
                  : 'text-stone-500 dark:text-stone-400'
              }`}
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
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              placeholder="e.g. alice"
            />

            {mode === 'register' && (
              <>
                <Input
                  label="Email"
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@example.com"
                />
                <Input
                  label="Display Name"
                  value={form.displayName}
                  onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                  placeholder="Your full name"
                />
              </>
            )}

            <Input
              label="Password"
              type="password"
              required
              minLength={6}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="At least 6 characters"
            />

            {mode === 'register' && (
              <Input
                label="Short bio (optional)"
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                placeholder="What do you love teaching or building?"
              />
            )}

            <Button type="submit" disabled={submitting} className="w-full" size="lg">
              {submitting ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create account (+3 after email verify)'}
            </Button>
          </form>
        </Card>

        {/* Demo accounts helper */}
        <Card className="p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-stone-600 dark:text-stone-300 mb-3">
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            Dev demo accounts (password: <code className="font-mono text-emerald-600 dark:text-emerald-400">demo123</code>)
          </div>
          <div className="flex flex-wrap gap-2">
            {DEMO_USERS.map((u) => (
              <button
                key={u.username}
                type="button"
                onClick={() => quickFillDemo(u.username)}
                className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-xs hover:border-emerald-500 dark:border-white/10 dark:bg-white/5 dark:hover:border-emerald-400 cursor-pointer transition"
              >
                <span className="font-semibold text-stone-900 dark:text-white">{u.label}</span>
                <span className="ml-1 text-stone-500 dark:text-stone-400">· {u.role}</span>
              </button>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
