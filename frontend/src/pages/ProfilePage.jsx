import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Copy, Check, BadgeCheck, Sparkles, Upload, Trash2, Lock } from 'lucide-react';
import { api, setToken } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { Alert, Badge, Button, Card, Input, Select, Textarea } from '../components/Ui';

const USERNAME_RE = /^[a-zA-Z0-9._-]{3,30}$/;

const FALLBACK_TIMEZONES = [
  'Asia/Kolkata',
  'UTC',
  'Asia/Dubai',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Europe/London',
  'Europe/Berlin',
  'Europe/Paris',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Toronto',
  'Australia/Sydney',
];

function getTimezoneOptions() {
  try {
    if (typeof Intl !== 'undefined' && typeof Intl.supportedValuesOf === 'function') {
      return Intl.supportedValuesOf('timeZone');
    }
  } catch {
    // Fallback below
  }
  return FALLBACK_TIMEZONES;
}

/**
 * Resizes an uploaded image cleanly in the browser to max 256×256 WebP/JPEG
 * so it uploads fast, stays small in the database, and works across all hosts.
 */
function compressImageToDataUrl(file) {
  return new Promise((resolve, reject) => {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      reject(new Error('Please choose a PNG, JPG, or WebP image.'));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      reject(new Error('Image must be smaller than 5 MB.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const max = 256;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/webp', 0.85);
        resolve(dataUrl.startsWith('data:image/webp') ? dataUrl : canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function detectTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  } catch {
    return '';
  }
}

export default function ProfilePage() {
  usePageTitle('Profile');
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const fileRef = useRef(null);
  const detectedTz = useMemo(() => detectTimezone(), []);
  const timezones = useMemo(() => {
    const list = getTimezoneOptions();
    if (detectedTz && !list.includes(detectedTz)) return [detectedTz, ...list];
    return list;
  }, [detectedTz]);

  const [form, setForm] = useState({
    username: user?.username || '',
    email: user?.email || '',
    displayName: user?.displayName || '',
    bio: user?.bio || '',
    avatarUrl: user?.avatarUrl || '',
    timezone: user?.timezone || detectedTz,
    languages: user?.languages || '',
    passportPublic: user?.passportPublic ?? true,
  });
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  // Separate change-password form (validates current password first!)
  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPw, setSavingPw] = useState(false);
  const [pwError, setPwError] = useState('');

  useEffect(() => {
    setAvatarFailed(false);
  }, [form.avatarUrl]);

  const profileUrl = `${window.location.origin}/passport/${user?.username}`;
  const boostActive = user?.boostUntil && new Date(user.boostUntil) > new Date();
  const hasLegacyAtUsername = Boolean(user?.username && user.username.includes('@'));

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setAvatarFailed(false);
      setForm((f) => ({ ...f, avatarUrl: dataUrl }));
      toast.info('Photo ready. Click "Save changes" to apply it.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const save = async (e) => {
    e.preventDefault();
    const trimmedUser = form.username.trim();
    const trimmedEmail = form.email.trim().toLowerCase();

    if (trimmedUser !== user?.username) {
      if (!USERNAME_RE.test(trimmedUser)) {
        toast.error('Username must be 3–30 characters: letters, numbers, . _ - only (no @ or spaces).');
        return;
      }
      if (trimmedUser.toLowerCase() === trimmedEmail) {
        toast.error('Username must be different from your email address.');
        return;
      }
    }

    setSaving(true);
    try {
      const updated = await api.put(`/users/${user.id}`, {
        username: trimmedUser,
        email: trimmedEmail,
        displayName: form.displayName.trim(),
        bio: form.bio,
        avatarUrl: form.avatarUrl,
        timezone: form.timezone,
        languages: form.languages,
        passportPublic: form.passportPublic,
      });
      if (updated?.token) {
        setToken(updated.token);
      }
      await refreshUser();
      toast.success('Profile saved.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    setPwError('');
    if (!pwForm.currentPassword) {
      setPwError('Enter your current password.');
      return;
    }
    if (pwForm.newPassword.length < 6) {
      setPwError('New password must be at least 6 characters.');
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwError('New passwords do not match.');
      return;
    }
    if (pwForm.newPassword === pwForm.currentPassword) {
      setPwError('New password must be different from your current password.');
      return;
    }
    setSavingPw(true);
    try {
      await api.post('/users/me/password', {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password updated.');
    } catch (err) {
      setPwError(err.message);
    } finally {
      setSavingPw(false);
    }
  };

  const copyLink = async () => {
    await navigator.clipboard.writeText(profileUrl);
    setCopied(true);
    toast.success('Profile link copied.');
    setTimeout(() => setCopied(false), 1800);
  };

  const showImg = Boolean(form.avatarUrl) && !avatarFailed;

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-[var(--ink-primary)]">Profile</h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          Edit your account details, photo, password, and public profile settings.
        </p>
      </div>

      {hasLegacyAtUsername && (
        <Alert type="warning">
          Your username currently looks like an email address. Please change it to a short handle (for example <span className="font-mono font-semibold">krishpatel</span>) with no <strong>@</strong> or spaces.
        </Alert>
      )}

      {/* Shareable profile card */}
      <Card className="p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[var(--ink-muted)]">Public profile link</span>
            {user?.emailVerified && (
              <Badge color="sage"><BadgeCheck className="h-3 w-3" /> Verified</Badge>
            )}
            {boostActive && (
              <Badge color="ochre"><Sparkles className="h-3 w-3" /> Boosted</Badge>
            )}
          </div>
          <p className="truncate font-mono text-xs" style={{ color: 'var(--cobalt)' }}>
            {profileUrl}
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

      {/* Account details */}
      <Card className="p-6">
        <form onSubmit={save} className="space-y-4">
          {/* Avatar upload */}
          <div className="flex flex-wrap items-center gap-4 pb-4" style={{ borderBottom: '1px solid var(--line)' }}>
            {showImg ? (
              <img
                src={form.avatarUrl}
                alt="Profile photo"
                onError={() => setAvatarFailed(true)}
                className="h-16 w-16 rounded-full object-cover shrink-0"
                style={{ border: '2px solid var(--line)' }}
              />
            ) : (
              <div
                className="flex h-16 w-16 items-center justify-center rounded-full font-display text-2xl font-bold shrink-0"
                style={{ backgroundColor: 'var(--cobalt-soft)', color: 'var(--accent-deep-ink)' }}
              >
                <span style={{ color: 'var(--cobalt)' }}>
                  {(form.displayName || form.username || 'U').charAt(0).toUpperCase()}
                </span>
              </div>
            )}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
                <Button type="button" size="sm" variant="secondary" onClick={() => fileRef.current?.click()}>
                  <Upload className="h-3.5 w-3.5" /> Upload photo
                </Button>
                {form.avatarUrl && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setForm((f) => ({ ...f, avatarUrl: '' }))}
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </Button>
                )}
              </div>
              <p className="text-xs text-[var(--ink-muted)]">PNG, JPG, or WebP. Automatically resized to fit.</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Username"
              required
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              hint="3–30 chars: letters, numbers, . _ - (no @ or spaces)"
            />
            <Input
              label="Display name"
              value={form.displayName}
              onChange={(e) => setForm({ ...form, displayName: e.target.value })}
            />
          </div>

          <Input
            label="Email (private)"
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
            <Select
              label="Timezone (auto-detected)"
              value={form.timezone}
              onChange={(e) => setForm({ ...form, timezone: e.target.value })}
            >
              <option value="">Select timezone</option>
              {timezones.map((tz) => (
                <option key={tz} value={tz}>{tz}</option>
              ))}
            </Select>
            <Input
              label="Languages"
              placeholder="English, Hindi"
              value={form.languages}
              onChange={(e) => setForm({ ...form, languages: e.target.value })}
            />
          </div>

          <label
            className="flex items-start gap-3 rounded-2xl p-3.5 cursor-pointer"
            style={{ backgroundColor: 'var(--surface-subtle)', border: '1px solid var(--line)' }}
          >
            <input
              type="checkbox"
              checked={form.passportPublic}
              onChange={(e) => setForm({ ...form, passportPublic: e.target.checked })}
              className="mt-1 h-4 w-4 accent-[#479DA6]"
            />
            <div>
              <p className="text-sm font-semibold text-[var(--ink-primary)]">Public profile</p>
              <p className="text-xs text-[var(--ink-muted)]">
                Let anyone with your link see your skills, links, and reviews.
              </p>
            </div>
          </label>

          <Button type="submit" disabled={saving} size="lg">
            {saving ? 'Saving...' : 'Save changes'}
          </Button>
        </form>
      </Card>

      {/* Change password (requires current password!) */}
      <Card className="p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4" style={{ color: 'var(--cobalt)' }} />
          <h2 className="font-display text-lg font-bold text-[var(--ink-primary)]">Change password</h2>
        </div>

        <form onSubmit={savePassword} className="space-y-4">
          {pwError && <Alert type="error">{pwError}</Alert>}
          <Input
            label="Current password"
            type="password"
            required
            autoComplete="current-password"
            value={pwForm.currentPassword}
            onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="New password"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={pwForm.newPassword}
              onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
              placeholder="At least 6 characters"
            />
            <Input
              label="Confirm new password"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={pwForm.confirmPassword}
              onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
              placeholder="Repeat new password"
            />
          </div>
          <Button type="submit" variant="secondary" disabled={savingPw}>
            {savingPw ? 'Updating...' : 'Update password'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
