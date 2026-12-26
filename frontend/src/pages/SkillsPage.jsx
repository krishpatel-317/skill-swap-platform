import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Plus,
  Trash2,
  Pencil,
  ExternalLink,
  CalendarPlus,
  Link as LinkIcon,
  ChevronLeft,
  ChevronRight,
  Compass,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { usePageTitle } from '../hooks/usePageTitle';
import {
  Alert,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  Drawer,
  EmptyState,
  Input,
  Select,
  Skeleton,
  Textarea,
} from '../components/Ui';

export default function SkillsPage() {
  usePageTitle('Explore skills');
  const { user } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState('explore');
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    q: '',
    intent: '',
    level: '',
    category: '',
    sortBy: 'createdAt',
    sortDir: 'desc',
    page: 0,
  });
  const [pageData, setPageData] = useState({
    content: [],
    page: 0,
    totalPages: 1,
    totalElements: 0,
    first: true,
    last: true,
  });
  const [mySkills, setMySkills] = useState([]);
  const [err, setErr] = useState('');

  // Add / Edit drawer
  const [skillDrawerOpen, setSkillDrawerOpen] = useState(false);
  const [editingSkill, setEditingSkill] = useState(null);
  const [skillForm, setSkillForm] = useState({
    name: '',
    category: '',
    description: '',
    level: 'INTERMEDIATE',
    intent: 'TEACH',
  });
  const [savingSkill, setSavingSkill] = useState(false);

  // Confirm delete
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Proof drawer
  const [proofSkill, setProofSkill] = useState(null);
  const [proofs, setProofs] = useState([]);
  const [proofLoading, setProofLoading] = useState(false);
  const [proofForm, setProofForm] = useState({ title: '', url: '', proofType: 'GITHUB' });

  // Book session drawer
  const [bookSkill, setBookSkill] = useState(null);
  const [bookForm, setBookForm] = useState({
    scheduledAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
    durationMinutes: 60,
    meetingLink: '',
    goal1: '',
    goal2: '',
    goal3: '',
  });
  const [booking, setBooking] = useState(false);

  const loadExplore = async (override = filters) => {
    setErr('');
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (override.q) qs.set('q', override.q);
      if (override.intent) qs.set('intent', override.intent);
      if (override.level) qs.set('level', override.level);
      if (override.category) qs.set('category', override.category);
      qs.set('sortBy', override.sortBy);
      qs.set('sortDir', override.sortDir);
      qs.set('page', override.page);
      qs.set('size', 9);
      const data = await api.get(`/skills?${qs.toString()}`);
      setPageData(data);
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  };

  const loadMySkills = async () => {
    try {
      setMySkills(await api.get('/skills/my'));
    } catch (e) {
      setErr(e.message);
    }
  };

  useEffect(() => {
    loadExplore();
    loadMySkills();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const next = { ...filters, page: 0 };
    setFilters(next);
    loadExplore(next);
  };

  const resetFilters = () => {
    const clean = { q: '', intent: '', level: '', category: '', sortBy: 'createdAt', sortDir: 'desc', page: 0 };
    setFilters(clean);
    loadExplore(clean);
  };

  const changePage = (newPage) => {
    const next = { ...filters, page: newPage };
    setFilters(next);
    loadExplore(next);
  };

  const openAddDrawer = () => {
    setEditingSkill(null);
    setSkillForm({ name: '', category: '', description: '', level: 'INTERMEDIATE', intent: 'TEACH' });
    setSkillDrawerOpen(true);
  };

  const openEditDrawer = (skill) => {
    setEditingSkill(skill);
    setSkillForm({
      name: skill.displayName || skill.name,
      category: skill.category || '',
      description: skill.description || '',
      level: skill.level,
      intent: skill.intent,
    });
    setSkillDrawerOpen(true);
  };

  const saveSkill = async (e) => {
    e.preventDefault();
    setSavingSkill(true);
    try {
      if (editingSkill) {
        await api.put(`/skills/${editingSkill.id}`, skillForm);
        toast.success('Skill updated.');
      } else {
        await api.post('/skills', skillForm);
        toast.success('Skill added.');
      }
      setSkillDrawerOpen(false);
      await Promise.all([loadExplore(), loadMySkills()]);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setSavingSkill(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.del(`/skills/${deleteTarget.id}`);
      toast.success('Skill removed.');
      setDeleteTarget(null);
      await Promise.all([loadExplore(), loadMySkills()]);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setDeleting(false);
    }
  };

  const openProofs = async (skill) => {
    setProofSkill(skill);
    setProofForm({ title: '', url: '', proofType: 'GITHUB' });
    setProofLoading(true);
    try {
      setProofs(await api.get(`/skills/${skill.id}/proofs`));
    } catch (e) {
      toast.error(e.message);
    } finally {
      setProofLoading(false);
    }
  };

  const addProof = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/skills/${proofSkill.id}/proofs`, proofForm);
      setProofForm({ title: '', url: '', proofType: 'GITHUB' });
      setProofs(await api.get(`/skills/${proofSkill.id}/proofs`));
      toast.success('Proof link added.');
    } catch (e) {
      toast.error(e.message);
    }
  };

  const deleteProof = async (proofId) => {
    try {
      await api.del(`/skills/${proofSkill.id}/proofs/${proofId}`);
      setProofs(await api.get(`/skills/${proofSkill.id}/proofs`));
      toast.success('Proof link removed.');
    } catch (e) {
      toast.error(e.message);
    }
  };

  const submitBooking = async (e) => {
    e.preventDefault();
    const goals = [bookForm.goal1, bookForm.goal2, bookForm.goal3].map((g) => g.trim()).filter(Boolean);
    if (goals.length < 2) {
      toast.error('Enter at least 2 goals for this session.');
      return;
    }
    setBooking(true);
    try {
      const iso = bookForm.scheduledAt.length === 16 ? `${bookForm.scheduledAt}:00` : bookForm.scheduledAt;
      await api.post('/sessions', {
        sessionType: 'ONE_WAY',
        skillId: bookSkill.id,
        scheduledAt: iso,
        durationMinutes: Number(bookForm.durationMinutes),
        meetingLink: bookForm.meetingLink || undefined,
        goals,
      });
      setBookSkill(null);
      toast.success('Session requested. Credits locked in escrow.');
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBooking(false);
    }
  };

  const fee = user?.completedTeachCount === 0 ? 2 : 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--ink-primary)]">Skills directory</h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Search peer skills, verify proof links, or book a 1-on-1 session.
          </p>
        </div>
        <Button onClick={openAddDrawer}>
          <Plus className="h-4 w-4" /> Add skill
        </Button>
      </div>

      {err && <Alert type="error">{err}</Alert>}

      {/* Tabs */}
      <div className="inline-flex rounded-lg p-1" style={{ backgroundColor: 'var(--surface-subtle)' }}>
        <button
          onClick={() => setTab('explore')}
          className="rounded-md px-4 py-2 text-sm font-semibold transition cursor-pointer"
          style={
            tab === 'explore'
              ? { backgroundColor: 'var(--surface-elevated)', color: 'var(--ink-primary)', boxShadow: 'var(--shadow-card)' }
              : { color: 'var(--ink-muted)' }
          }
        >
          Explore ({pageData.totalElements})
        </button>
        <button
          onClick={() => setTab('mine')}
          className="rounded-md px-4 py-2 text-sm font-semibold transition cursor-pointer"
          style={
            tab === 'mine'
              ? { backgroundColor: 'var(--surface-elevated)', color: 'var(--ink-primary)', boxShadow: 'var(--shadow-card)' }
              : { color: 'var(--ink-muted)' }
          }
        >
          My skills ({mySkills.length})
        </button>
      </div>

      {tab === 'explore' ? (
        <>
          <Card className="p-4">
            <form onSubmit={handleSearch} className="grid gap-3 md:grid-cols-6">
              <div className="md:col-span-2 relative">
                <Search className="h-4 w-4 absolute left-3.5 top-3 text-[var(--ink-muted)]" />
                <input
                  value={filters.q}
                  onChange={(e) => setFilters({ ...filters, q: e.target.value })}
                  placeholder="Search skill or topic"
                  className="min-h-[42px] w-full rounded-lg border pl-10 pr-3 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
                  style={{ backgroundColor: 'var(--surface-canvas)', borderColor: 'var(--line)' }}
                />
              </div>
              <input
                value={filters.category}
                onChange={(e) => setFilters({ ...filters, category: e.target.value })}
                placeholder="Category"
                className="min-h-[42px] rounded-lg border px-3 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
                style={{ backgroundColor: 'var(--surface-canvas)', borderColor: 'var(--line)' }}
              />
              <select
                value={filters.intent}
                onChange={(e) => setFilters({ ...filters, intent: e.target.value })}
                className="min-h-[42px] rounded-lg border px-3 py-2 text-sm text-[var(--ink-primary)]"
                style={{ backgroundColor: 'var(--surface-canvas)', borderColor: 'var(--line)' }}
              >
                <option value="">All intents</option>
                <option value="TEACH">Teaching</option>
                <option value="LEARN">Learning</option>
              </select>
              <select
                value={filters.level}
                onChange={(e) => setFilters({ ...filters, level: e.target.value })}
                className="min-h-[42px] rounded-lg border px-3 py-2 text-sm text-[var(--ink-primary)]"
                style={{ backgroundColor: 'var(--surface-canvas)', borderColor: 'var(--line)' }}
              >
                <option value="">All levels</option>
                <option value="BEGINNER">Beginner</option>
                <option value="INTERMEDIATE">Intermediate</option>
                <option value="EXPERT">Expert</option>
              </select>
              <div className="flex gap-2">
                <Button type="submit" className="flex-1">Filter</Button>
                <Button type="button" variant="secondary" onClick={resetFilters}>Reset</Button>
              </div>
            </form>
          </Card>

          {loading ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <Card key={i} className="p-5 space-y-3">
                  <Skeleton className="h-5 w-36" />
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-9 w-full" />
                </Card>
              ))}
            </div>
          ) : pageData.content.length === 0 ? (
            <EmptyState
              icon={Compass}
              title="No matching skills found"
              description="Try clearing a filter or search with a broader keyword."
              action={<Button variant="secondary" onClick={resetFilters}>Clear filters</Button>}
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {pageData.content.map((s) => (
                <Card
                  key={s.id}
                  className="p-5 flex flex-col"
                  accent={s.intent === 'TEACH' ? 'var(--sage)' : 'var(--plum)'}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-display text-lg font-bold text-[var(--ink-primary)] truncate">
                        {s.displayName}
                      </h3>
                      <Link
                        to={`/passport/${s.ownerUsername}`}
                        className="text-xs font-medium hover:underline"
                        style={{ color: 'var(--cobalt)' }}
                      >
                        @{s.ownerUsername}
                      </Link>
                    </div>
                    <Badge color={s.intent === 'TEACH' ? 'sage' : 'cobalt'}>{s.intent}</Badge>
                  </div>
                  <p className="mt-3 text-sm text-[var(--ink-muted)] flex-1 leading-relaxed">
                    {s.description || 'No description added yet.'}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    <Badge color="neutral">{s.level}</Badge>
                    {s.category && <Badge color="ochre">{s.category}</Badge>}
                  </div>
                  <div
                    className="mt-4 pt-3 flex gap-2"
                    style={{ borderTop: '1px solid var(--line)' }}
                  >
                    <Button size="sm" variant="secondary" onClick={() => openProofs(s)}>
                      <LinkIcon className="h-3.5 w-3.5" /> Proofs
                    </Button>
                    {s.intent === 'TEACH' && s.ownerId !== user?.id && (
                      <Button
                        size="sm"
                        className="flex-1"
                        onClick={() => {
                          setBookSkill(s);
                          setBookForm((f) => ({ ...f, goal1: '', goal2: '', goal3: '' }));
                        }}
                      >
                        <CalendarPlus className="h-3.5 w-3.5" /> Book session
                      </Button>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}

          {!loading && pageData.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3">
              <Button
                size="sm"
                variant="secondary"
                disabled={pageData.first}
                onClick={() => changePage(pageData.page - 1)}
              >
                <ChevronLeft className="h-4 w-4" /> Prev
              </Button>
              <span className="text-xs tabular-nums text-[var(--ink-muted)]">
                Page {pageData.page + 1} of {pageData.totalPages}
              </span>
              <Button
                size="sm"
                variant="secondary"
                disabled={pageData.last}
                onClick={() => changePage(pageData.page + 1)}
              >
                Next <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </>
      ) : mySkills.length === 0 ? (
        <EmptyState
          icon={Plus}
          title="No skills listed yet"
          description="Add a skill you can teach or want to learn to appear in the directory and matches."
          action={<Button onClick={openAddDrawer}>Add your first skill</Button>}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {mySkills.map((s) => (
            <Card
              key={s.id}
              className="p-5 flex flex-col"
              accent={s.intent === 'TEACH' ? 'var(--sage)' : 'var(--plum)'}
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-display text-lg font-bold text-[var(--ink-primary)]">
                  {s.displayName}
                </h3>
                <Badge color={s.intent === 'TEACH' ? 'sage' : 'cobalt'}>{s.intent}</Badge>
              </div>
              <p className="mt-2 text-sm text-[var(--ink-muted)] flex-1">
                {s.description || 'No description yet.'}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <Badge>{s.level}</Badge>
                {s.category && <Badge color="ochre">{s.category}</Badge>}
              </div>
              <div
                className="mt-4 pt-3 flex items-center justify-between gap-2"
                style={{ borderTop: '1px solid var(--line)' }}
              >
                <div className="flex gap-1.5">
                  <Button size="sm" variant="secondary" onClick={() => openProofs(s)}>
                    <LinkIcon className="h-3.5 w-3.5" /> Proofs
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => openEditDrawer(s)}>
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </Button>
                </div>
                <Button size="sm" variant="ghost" onClick={() => setDeleteTarget(s)} aria-label="Delete skill">
                  <Trash2 className="h-4 w-4" style={{ color: 'var(--brick)' }} />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Add / Edit Skill Drawer */}
      <Drawer
        open={skillDrawerOpen}
        title={editingSkill ? 'Edit skill' : 'Add a skill'}
        subtitle={editingSkill ? 'Update details, level, or intent.' : 'Appears in matching immediately.'}
        onClose={() => setSkillDrawerOpen(false)}
      >
        <form onSubmit={saveSkill} className="space-y-4">
          <Input
            label="Skill name"
            required
            value={skillForm.name}
            onChange={(e) => setSkillForm({ ...skillForm, name: e.target.value })}
            placeholder="Java Programming, Figma, Guitar"
          />
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Intent"
              value={skillForm.intent}
              onChange={(e) => setSkillForm({ ...skillForm, intent: e.target.value })}
            >
              <option value="TEACH">I can teach</option>
              <option value="LEARN">I want to learn</option>
            </Select>
            <Select
              label="Level"
              value={skillForm.level}
              onChange={(e) => setSkillForm({ ...skillForm, level: e.target.value })}
            >
              <option value="BEGINNER">Beginner</option>
              <option value="INTERMEDIATE">Intermediate</option>
              <option value="EXPERT">Expert</option>
            </Select>
          </div>
          <Input
            label="Category"
            value={skillForm.category}
            onChange={(e) => setSkillForm({ ...skillForm, category: e.target.value })}
            placeholder="Programming, Design, Music, Languages"
          />
          <Textarea
            label="Description"
            rows={4}
            value={skillForm.description}
            onChange={(e) => setSkillForm({ ...skillForm, description: e.target.value })}
            placeholder="Topics you cover or goals you want to reach"
          />
          <Button type="submit" disabled={savingSkill} size="lg" className="w-full">
            {savingSkill ? 'Saving...' : editingSkill ? 'Save changes' : 'Add skill'}
          </Button>
        </form>
      </Drawer>

      {/* Proof Links Drawer */}
      <Drawer
        open={Boolean(proofSkill)}
        title={`Proof links for ${proofSkill?.displayName || ''}`}
        subtitle={`Listed by @${proofSkill?.ownerUsername || ''}`}
        onClose={() => setProofSkill(null)}
      >
        <div className="space-y-5">
          {proofLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : proofs.length === 0 ? (
            <p className="text-sm text-[var(--ink-muted)]">
              No proof links attached yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {proofs.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-2 rounded-xl p-3"
                  style={{ backgroundColor: 'var(--surface-canvas)', border: '1px solid var(--line)' }}
                >
                  <div className="min-w-0">
                    <a
                      href={p.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1.5 text-sm font-semibold hover:underline truncate"
                      style={{ color: 'var(--cobalt)' }}
                    >
                      {p.title}
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                    </a>
                    <span className="text-xs text-[var(--ink-muted)]">{p.proofType}</span>
                  </div>
                  {proofSkill?.ownerId === user?.id && (
                    <button
                      onClick={() => deleteProof(p.id)}
                      aria-label="Delete proof link"
                      className="p-1.5 cursor-pointer"
                      style={{ color: 'var(--brick)' }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {proofSkill?.ownerId === user?.id && (
            <form
              onSubmit={addProof}
              className="space-y-3 pt-4"
              style={{ borderTop: '1px solid var(--line)' }}
            >
              <p className="text-sm font-bold text-[var(--ink-primary)]">Add a proof link</p>
              <Input
                required
                label="Title"
                placeholder="Spring Boot API repo"
                value={proofForm.title}
                onChange={(e) => setProofForm({ ...proofForm, title: e.target.value })}
              />
              <Input
                required
                type="url"
                label="URL"
                placeholder="https://github.com/..."
                value={proofForm.url}
                onChange={(e) => setProofForm({ ...proofForm, url: e.target.value })}
              />
              <Select
                label="Type"
                value={proofForm.proofType}
                onChange={(e) => setProofForm({ ...proofForm, proofType: e.target.value })}
              >
                <option value="GITHUB">GitHub</option>
                <option value="PORTFOLIO">Portfolio</option>
                <option value="CERT">Certificate</option>
                <option value="VIDEO">Video</option>
                <option value="OTHER">Other</option>
              </Select>
              <Button type="submit" className="w-full">Add link</Button>
            </form>
          )}
        </div>
      </Drawer>

      {/* Book 1-Way Session Drawer */}
      <Drawer
        open={Boolean(bookSkill)}
        title={`Book ${bookSkill?.displayName || ''}`}
        subtitle={`One-way session with @${bookSkill?.ownerUsername || ''}`}
        onClose={() => setBookSkill(null)}
      >
        <form onSubmit={submitBooking} className="space-y-4">
          <div
            className="rounded-xl p-3.5 text-xs space-y-1"
            style={{ backgroundColor: 'var(--ochre-soft)', borderLeft: '3px solid var(--ochre)' }}
          >
            <p className="font-bold text-[var(--ink-primary)] tabular-nums">
              Escrow summary: {fee} fee + 1 deposit = {fee + 1} credits locked
            </p>
            <p className="text-[var(--ink-muted)]">
              Your 1-credit deposit refunds after completion. Cancel 12+ hours early for a full refund.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Date & time"
              type="datetime-local"
              required
              value={bookForm.scheduledAt}
              onChange={(e) => setBookForm({ ...bookForm, scheduledAt: e.target.value })}
            />
            <Input
              label="Duration (min)"
              type="number"
              min={15}
              max={240}
              required
              value={bookForm.durationMinutes}
              onChange={(e) => setBookForm({ ...bookForm, durationMinutes: e.target.value })}
            />
          </div>
          <Input
            label="Meeting link (optional)"
            type="url"
            placeholder="https://meet.google.com/..."
            value={bookForm.meetingLink}
            onChange={(e) => setBookForm({ ...bookForm, meetingLink: e.target.value })}
          />
          <div className="space-y-2.5">
            <span className="block text-xs font-semibold text-[var(--ink-primary)]">
              Session goals (2 to 3 required)
            </span>
            <Input
              required
              placeholder="Goal 1"
              value={bookForm.goal1}
              onChange={(e) => setBookForm({ ...bookForm, goal1: e.target.value })}
            />
            <Input
              required
              placeholder="Goal 2"
              value={bookForm.goal2}
              onChange={(e) => setBookForm({ ...bookForm, goal2: e.target.value })}
            />
            <Input
              placeholder="Goal 3 (optional)"
              value={bookForm.goal3}
              onChange={(e) => setBookForm({ ...bookForm, goal3: e.target.value })}
            />
          </div>
          <Button type="submit" disabled={booking} size="lg" className="w-full">
            {booking ? 'Locking credits...' : 'Request session'}
          </Button>
        </form>
      </Drawer>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete skill?"
        description={`Remove "${deleteTarget?.displayName || ''}" from your profile? Related pending swap requests may also be affected.`}
        confirmLabel="Delete skill"
        danger
        loading={deleting}
        onConfirm={confirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
