import { useEffect, useState } from 'react';
import { GraduationCap, Plus, ExternalLink, Zap } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Alert, Badge, Button, Card, Input, Modal, Select, Textarea, statusColor } from '../components/Ui';

export default function GroupClassesPage() {
  const { user } = useAuth();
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
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const eligible = (user?.completedTeachCount ?? 0) >= 5 && Number(user?.avgRating ?? 0) >= 4.5;

  const load = async () => {
    try {
      const [c, s] = await Promise.all([api.get('/group-classes'), api.get('/skills/my')]);
      setClasses(c);
      setMySkills(s.filter((sk) => sk.intent === 'TEACH'));
    } catch (e) {
      setErr(e.message);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const createClass = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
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
      setMsg('Group class published!');
      await load();
    } catch (e) {
      setErr(e.message);
    }
  };

  const enroll = async (id, priority = false) => {
    setErr('');
    setMsg('');
    try {
      await api.post(`/group-classes/${id}/enroll`, { priority });
      setMsg(priority ? 'Enrolled with priority booking (1 credit used)!' : 'Enrolled in group class!');
      await load();
    } catch (e) {
      setErr(e.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-stone-900 dark:text-white">
            <GraduationCap className="h-6 w-6 text-emerald-500" />
            Group Classes
          </h1>
          <p className="text-sm text-stone-500 dark:text-stone-400">
            Small-group workshops (max 5 learners) hosted by top mentors (5+ sessions &amp; 4.5+ rating).
          </p>
        </div>
        <Button onClick={() => setShowCreate(true)} disabled={!eligible}>
          <Plus className="h-4 w-4" /> Host a class
        </Button>
      </div>

      {!eligible && (
        <Alert type="warning">
          To host a group class, reach <strong>5 completed teaching sessions</strong> and a{' '}
          <strong>4.5+ rating</strong>. (You have {user?.completedTeachCount ?? 0} sessions,{' '}
          {user?.reviewCount ? Number(user.avgRating).toFixed(1) : 'New'} rating.)
        </Alert>
      )}
      {msg && <Alert type="success">{msg}</Alert>}
      {err && <Alert type="error">{err}</Alert>}

      {classes.length === 0 ? (
        <Card className="p-8 text-center text-sm text-stone-500">
          No group classes scheduled yet.
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {classes.map((c) => (
            <Card key={c.id} className="p-5 space-y-3 flex flex-col">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold text-stone-900 dark:text-white">{c.title}</h3>
                  <p className="text-xs text-stone-500">
                    {c.skillName} · Hosted by @{c.teacherUsername}
                  </p>
                </div>
                <Badge color={statusColor(c.status)}>{c.status}</Badge>
              </div>
              {c.description && <p className="text-sm text-stone-600 dark:text-stone-400 flex-1">{c.description}</p>}
              <div className="text-xs text-stone-500 flex flex-wrap justify-between gap-2">
                <span>{new Date(c.scheduledAt).toLocaleString()} ({c.durationMinutes} min)</span>
                <span className="font-semibold">{c.enrolledCount}/{c.maxLearners} learners</span>
              </div>
              <div className="flex flex-wrap gap-2 pt-2 border-t border-stone-200 dark:border-white/10">
                {c.status === 'OPEN' && c.teacherId !== user?.id && (
                  <>
                    <Button size="sm" onClick={() => enroll(c.id, false)}>Enroll free</Button>
                    <Button size="sm" variant="secondary" onClick={() => enroll(c.id, true)}>
                      <Zap className="h-3.5 w-3.5 text-amber-500" /> Priority (1 credit)
                    </Button>
                  </>
                )}
                {c.meetingLink && (
                  <a
                    href={c.meetingLink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 dark:text-sky-400 ml-auto"
                  >
                    Meeting link <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={showCreate} title="Host a group class" onClose={() => setShowCreate(false)}>
        <form onSubmit={createClass} className="space-y-4">
          <Select
            label="Skill you teach"
            required
            value={form.skillId}
            onChange={(e) => setForm({ ...form, skillId: e.target.value })}
          >
            <option value="">Choose a TEACH skill...</option>
            {mySkills.map((s) => (
              <option key={s.id} value={s.id}>{s.displayName}</option>
            ))}
          </Select>
          <Input
            label="Title"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g. Spring Boot Security Workshop"
          />
          <Textarea
            label="Description"
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Date & time"
              type="datetime-local"
              required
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
            label="Meeting link (optional)"
            type="url"
            value={form.meetingLink}
            onChange={(e) => setForm({ ...form, meetingLink: e.target.value })}
          />
          <Button type="submit" className="w-full">Publish class</Button>
        </form>
      </Modal>
    </div>
  );
}
