import { useEffect, useState } from 'react';
import { GraduationCap, Plus, ExternalLink, Zap } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { usePageTitle } from '../hooks/usePageTitle';
import {
  Alert,
  Badge,
  Button,
  Card,
  DateTimePicker,
  Drawer,
  EmptyState,
  Input,
  Select,
  Skeleton,
  Textarea,
  statusColor,
} from '../components/Ui';

export default function GroupClassesPage() {
  usePageTitle('Group classes');
  const { user } = useAuth();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [classes, setClasses] = useState([]);
  const [mySkills, setMySkills] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    skillId: '',
    title: '',
    description: '',
    scheduledAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
    durationMinutes: 60,
    meetingLink: '',
    maxLearners: 5,
  });
  const [err, setErr] = useState('');

  const eligible = (user?.completedTeachCount ?? 0) >= 5 && Number(user?.avgRating ?? 0) >= 4.5;

  const load = async () => {
    setErr('');
    try {
      const [c, s] = await Promise.all([api.get('/group-classes'), api.get('/skills/my')]);
      setClasses(c);
      setMySkills(s.filter((sk) => sk.intent === 'TEACH'));
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const createClass = async (e) => {
    e.preventDefault();
    try {
      const iso = form.scheduledAt.length === 16 ? `${form.scheduledAt}:00` : form.scheduledAt;
      await api.post('/group-classes', {
        ...form,
        skillId: Number(form.skillId),
        durationMinutes: Number(form.durationMinutes),
        maxLearners: Number(form.maxLearners),
        scheduledAt: iso,
        meetingLink: form.meetingLink || undefined,
      });
      setShowCreate(false);
      toast.success('Group class published.');
      await load();
    } catch (e) {
      toast.error(e.message);
    }
  };

  const enroll = async (id, priority = false) => {
    try {
      await api.post(`/group-classes/${id}/enroll`, { priority });
      toast.success(priority ? 'Enrolled with priority (1 credit used).' : 'Enrolled in group class.');
      await load();
    } catch (e) {
      toast.error(e.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 font-display text-3xl font-bold text-[var(--ink-primary)]">
            <GraduationCap className="h-6 w-6" style={{ color: 'var(--cobalt)' }} />
            Group classes
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Small workshops (max 5 learners) hosted by mentors with 5+ sessions and a 4.5+ rating.
          </p>
        </div>
        <Button onClick={() => setShowCreate(true)} disabled={!eligible}>
          <Plus className="h-4 w-4" /> Host a class
        </Button>
      </div>

      {!eligible && (
        <Alert type="warning">
          Reach <strong>5 completed teaching sessions</strong> and a <strong>4.5+ rating</strong> to host a group class.
          Current progress: {user?.completedTeachCount ?? 0} sessions, {user?.reviewCount ? Number(user.avgRating).toFixed(1) : 'New'} rating.
        </Alert>
      )}
      {err && <Alert type="error">{err}</Alert>}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : classes.length === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title="No group classes scheduled yet"
          description="Qualified mentors can publish workshops for up to 5 learners here."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {classes.map((c) => (
            <Card key={c.id} className="p-5 space-y-3 flex flex-col" accent="var(--cobalt)">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-bold text-[var(--ink-primary)]">{c.title}</h3>
                  <p className="text-xs text-[var(--ink-muted)]">
                    {c.skillName} hosted by @{c.teacherUsername}
                  </p>
                </div>
                <Badge color={statusColor(c.status)}>{c.status}</Badge>
              </div>
              {c.description && <p className="text-sm text-[var(--ink-muted)] flex-1">{c.description}</p>}
              <div className="text-xs text-[var(--ink-muted)] flex flex-wrap justify-between gap-2 tabular-nums">
                <span>{new Date(c.scheduledAt).toLocaleString()} ({c.durationMinutes} min)</span>
                <span className="font-semibold text-[var(--ink-primary)]">{c.enrolledCount}/{c.maxLearners} learners</span>
              </div>
              <div className="flex flex-wrap gap-2 pt-3" style={{ borderTop: '1px solid var(--line)' }}>
                {c.status === 'OPEN' && c.teacherId !== user?.id && (
                  <>
                    <Button size="sm" onClick={() => enroll(c.id, false)}>Enroll free</Button>
                    <Button size="sm" variant="secondary" onClick={() => enroll(c.id, true)}>
                      <Zap className="h-3.5 w-3.5" style={{ color: 'var(--ochre)' }} /> Priority (1 credit)
                    </Button>
                  </>
                )}
                {c.meetingLink && (
                  <a
                    href={c.meetingLink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold ml-auto hover:underline"
                    style={{ color: 'var(--cobalt)' }}
                  >
                    Meeting link <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Drawer open={showCreate} title="Host a group class" subtitle="Up to 5 learners" onClose={() => setShowCreate(false)}>
        <form onSubmit={createClass} className="space-y-4">
          <Select
            label="Skill you teach"
            required
            value={form.skillId}
            onChange={(e) => setForm({ ...form, skillId: e.target.value })}
          >
            <option value="">Choose a TEACH skill</option>
            {mySkills.map((s) => (
              <option key={s.id} value={s.id}>{s.displayName}</option>
            ))}
          </Select>
          <Input
            label="Class title"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Spring Boot Security Workshop"
          />
          <Textarea
            label="Description"
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <DateTimePicker
              label="Date & time"
              value={form.scheduledAt}
              onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })}
            />
            <Input
              label="Max learners (1–5)"
              type="number"
              min={1}
              max={5}
              required
              value={form.maxLearners}
              onChange={(e) => setForm({ ...form, maxLearners: e.target.value })}
            />
          </div>
          <Input
            label="Google Meet link (optional)"
            type="url"
            placeholder="https://meet.google.com/..."
            value={form.meetingLink}
            onChange={(e) => setForm({ ...form, meetingLink: e.target.value })}
          />
          <Button type="submit" size="lg" className="w-full">Publish class</Button>
        </form>
      </Drawer>
    </div>
  );
}
