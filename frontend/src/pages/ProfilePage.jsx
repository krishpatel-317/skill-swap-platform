import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Copy, Check, BadgeCheck, Sparkles } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { Badge, Button, Card, Input, Textarea } from '../components/Ui';

export default function ProfilePage() {
  usePageTitle('Profile & passport');
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({
    username: user?.username || '',
    email: user?.email || '',
    displayName: user?.displayName || '',
    bio: user?.bio || '',
    avatarUrl: user?.avatarUrl || '',
    timezone: user?.timezone || '',
    languages: user?.languages || '',
    passportPublic: user?.passportPublic ?? true,
    password: '',
  });
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  const passportUrl = `${window.location.origin}/passport/${user?.username}`;
  const boostActive = user?.boostUntil && new Date(user.boostUntil) > new Date();

  const save = async (e) => {
    e.preventDefault();
    if (form.password && form.password.length < 6) {
      toast.error('New password must be at least 6 characters.');
      return;
    }
    setSaving(true);
    try {
      const payload = { ...form };
      if (!payload.password) delete payload.password;
      await api.put(`/users/${user.id}`, payload);
      setForm((f) => ({ ...f, password: '' }));
      await refreshUser();
      toast.success('Profile saved.');
    } catch (e) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  const copyLink = async () => {
    await navigator.clipboard.writeText(passportUrl);
    setCopied(true);
    toast.success('Passport link copied.');
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-[var(--ink-primary)]">Profile &amp; passport</h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          Manage your public profile details, password, and Skills Passport privacy.
        </p>
      </div>

      {/* Shareable passport card */}
      <Card className="p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between passport-stamp">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[var(--ink-muted)]">Public passport link</span>
            {user?.emailVerified && (
              <Badge color="sage"><BadgeCheck className="h-3 w-3" /> Verified</Badge>
            )}
            {boostActive && (
              <Badge color="ochre"><Sparkles className="h-3 w-3" /> Boosted</Badge>
            )}
          </div>
          <p className="truncate font-mono text-xs" style={{ color: 'var(--cobalt)' }}>
            {passportUrl}
          </p>
        </div>
        <div className="flex gap-2 shrink-0">
          <Button size="sm" variant="secondary" onClick={copyLink}>
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </Button>
          <Link to={`/passport/${user?.username}`}>
            <Button size="sm">View <ExternalLink className="h-3.5 w-3.5" /></Button>
          </Link>
        </div>
      </Card>

      <Card className="p-6">
        <form onSubmit={save} className="space-y-4">
          <div className="flex items-center gap-4 pb-4" style={{ borderBottom: '1px solid var(--line)' }}>
            {form.avatarUrl ? (
              <img
                src={form.avatarUrl}
                alt="Avatar preview"
                className="h-14 w-14 rounded-2xl object-cover"
                style={{ border: '1px solid var(--line)' }}
              />
            ) : (
              <div
                className="flex h-14 w-14 items-center justify-center rounded-2xl font-display text-2xl font-bold"
                style={{ backgroundColor: 'var(--cobalt-soft)', color: 'var(--cobalt)' }}
              >
                {(form.displayName || form.username || 'U').charAt(0).toUpperCase()}
              </div>
            )}
            <div className="flex-1">
              <Input
                label="Avatar image URL (optional)"
                type="url"
                placeholder="https://..."
                value={form.avatarUrl}
                onChange={(e) => setForm({ ...form, avatarUrl: e.target.value })}
              />
            </div>
          </div>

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
            label="Email (private, never shown on Passport)"
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            hint="Changing your email resets verification until you click the new link."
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
              placeholder="Asia/Kolkata"
              value={form.timezone}
              onChange={(e) => setForm({ ...form, timezone: e.target.value })}
            />
            <Input
              label="Languages"
              placeholder="English, Hindi"
              value={form.languages}
              onChange={(e) => setForm({ ...form, languages: e.target.value })}
            />
          </div>

          <Input
            label="New password (leave blank to keep current)"
            type="password"
            minLength={6}
            autoComplete="new-password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder="Optional — at least 6 characters"
          />

          <label
            className="flex items-start gap-3 rounded-xl p-3.5 cursor-pointer"
            style={{ backgroundColor: 'var(--surface-canvas)', border: '1px solid var(--line)' }}
          >
            <input
              type="checkbox"
              checked={form.passportPublic}
              onChange={(e) => setForm({ ...form, passportPublic: e.target.checked })}
              className="mt-1 h-4 w-4 accent-[#7C2D36]"
            />
            <div>
              <p className="text-sm font-semibold text-[var(--ink-primary)]">Public Skills Passport</p>
              <p className="text-xs text-[var(--ink-muted)]">
                Allow anyone with your link to view your skills, proof links, and peer ratings.
              </p>
            </div>
          </label>

          <Button type="submit" disabled={saving} size="lg">
            {saving ? 'Saving...' : 'Save changes'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
