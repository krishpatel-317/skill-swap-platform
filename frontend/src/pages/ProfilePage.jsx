import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Copy, Check } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Alert, Button, Card, Input, Textarea } from '../components/Ui';

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [form, setForm] = useState({
    username: user?.username || '',
    email: user?.email || '',
    displayName: user?.displayName || '',
    bio: user?.bio || '',
    avatarUrl: user?.avatarUrl || '',
    timezone: user?.timezone || '',
    languages: user?.languages || '',
    passportPublic: user?.passportPublic ?? true,
  });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [copied, setCopied] = useState(false);

  const passportUrl = `${window.location.origin}/passport/${user?.username}`;

  const save = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await api.put(`/users/${user.id}`, form);
      await refreshUser();
      setMsg('Profile saved! (If you changed your email, a new verification link was logged.)');
    } catch (e) {
      setErr(e.message);
    }
  };

  const copyLink = async () => {
    await navigator.clipboard.writeText(passportUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-stone-900 dark:text-white">Profile &amp; Passport</h1>
        <p className="text-sm text-stone-500 dark:text-stone-400">
          Update your public peer profile and control whether your Skills Passport is public.
        </p>
      </div>

      {/* Shareable passport card */}
      <Card className="p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-stone-500 uppercase">Your public Skills Passport</p>
          <p className="truncate font-mono text-sm text-emerald-600 dark:text-emerald-400 mt-0.5">
            {passportUrl}
          </p>
        </div>
        <div className="flex gap-2 shrink-0">
          <Button size="sm" variant="secondary" onClick={copyLink}>
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </Button>
          <Link to={`/passport/${user?.username}`}>
            <Button size="sm">
              View <ExternalLink className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>
      </Card>

      <Card className="p-6">
        <form onSubmit={save} className="space-y-4">
          {msg && <Alert type="success">{msg}</Alert>}
          {err && <Alert type="error">{err}</Alert>}

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Username"
              required
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
            />
            <Input
              label="Display name"
              value={form.displayName}
              onChange={(e) => setForm({ ...form, displayName: e.target.value })}
            />
          </div>

          <Input
            label="Email (private — never shown on Passport)"
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />

          <Textarea
            label="Bio"
            rows={3}
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Timezone"
              placeholder="e.g. Asia/Kolkata"
              value={form.timezone}
              onChange={(e) => setForm({ ...form, timezone: e.target.value })}
            />
            <Input
              label="Languages"
              placeholder="e.g. English, Hindi"
              value={form.languages}
              onChange={(e) => setForm({ ...form, languages: e.target.value })}
            />
          </div>

          <Input
            label="Avatar URL (optional)"
            type="url"
            placeholder="https://..."
            value={form.avatarUrl}
            onChange={(e) => setForm({ ...form, avatarUrl: e.target.value })}
          />

          <label className="flex items-center gap-3 rounded-xl border border-stone-200 p-3.5 cursor-pointer dark:border-white/10">
            <input
              type="checkbox"
              checked={form.passportPublic}
              onChange={(e) => setForm({ ...form, passportPublic: e.target.checked })}
              className="h-4 w-4 accent-emerald-600"
            />
            <div>
              <p className="text-sm font-semibold text-stone-900 dark:text-white">Public Skills Passport</p>
              <p className="text-xs text-stone-500">
                Allow anyone with your link to view your skills, proof links, and peer ratings.
              </p>
            </div>
          </label>

          <Button type="submit" size="lg">Save profile</Button>
        </form>
      </Card>
    </div>
  );
}
