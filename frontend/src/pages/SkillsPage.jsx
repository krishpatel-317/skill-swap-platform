import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Plus,
  Trash2,
  ExternalLink,
  CalendarPlus,
  Link as LinkIcon,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Alert, Badge, Button, Card, Input, Modal, Select, Textarea } from '../components/Ui';

export default function SkillsPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState('explore');
  const [filters, setFilters] = useState({ q: '', intent: '', level: '', category: '', page: 0 });
  const [pageData, setPageData] = useState({ content: [], page: 0, totalPages: 1, totalElements: 0 });
  const [mySkills, setMySkills] = useState([]);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');

  // Add skill modal
  const [showAdd, setShowAdd] = useState(false);
  const [skillForm, setSkillForm] = useState({
    name: '',
    category: '',
    description: '',
    level: 'INTERMEDIATE',
    intent: 'TEACH',
  });

  // Proof links modal
  const [proofSkill, setProofSkill] = useState(null);
  const [proofs, setProofs] = useState([]);
  const [proofForm, setProofForm] = useState({ title: '', url: '', proofType: 'GITHUB' });

  // Book 1-way session modal
  const [bookSkill, setBookSkill] = useState(null);
  const [bookForm, setBookForm] = useState({
    scheduledAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
    durationMinutes: 60,
    meetingLink: '',
    goal1: '',
    goal2: '',
    goal3: '',
  });

  const loadExplore = async (override = filters) => {
    try {
      const qs = new URLSearchParams();
      if (override.q) qs.set('q', override.q);
      if (override.intent) qs.set('intent', override.intent);
      if (override.level) qs.set('level', override.level);
      if (override.category) qs.set('category', override.category);
      qs.set('page', override.page);
      qs.set('size', 9);
      const data = await api.get(`/skills?${qs.toString()}`);
      setPageData(data);
    } catch (e) {
      setErr(e.message);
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

  const changePage = (newPage) => {
    const next = { ...filters, page: newPage };
    setFilters(next);
    loadExplore(next);
  };

  const createSkill = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      await api.post('/skills', skillForm);
      setShowAdd(false);
      setSkillForm({ name: '', category: '', description: '', level: 'INTERMEDIATE', intent: 'TEACH' });
      setMsg('Skill added!');
      await Promise.all([loadExplore(), loadMySkills()]);
    } catch (e) {
      setErr(e.message);
    }
  };

  const deleteSkill = async (id) => {
    setErr('');
    try {
      await api.del(`/skills/${id}`);
      await Promise.all([loadExplore(), loadMySkills()]);
    } catch (e) {
      setErr(e.message);
    }
  };

  const openProofs = async (skill) => {
    setProofSkill(skill);
    setProofForm({ title: '', url: '', proofType: 'GITHUB' });
    try {
      setProofs(await api.get(`/skills/${skill.id}/proofs`));
    } catch (e) {
      setErr(e.message);
    }
  };

  const addProof = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      await api.post(`/skills/${proofSkill.id}/proofs`, proofForm);
      setProofForm({ title: '', url: '', proofType: 'GITHUB' });
      setProofs(await api.get(`/skills/${proofSkill.id}/proofs`));
    } catch (e) {
      setErr(e.message);
    }
  };

  const deleteProof = async (proofId) => {
    try {
      await api.del(`/skills/${proofSkill.id}/proofs/${proofId}`);
      setProofs(await api.get(`/skills/${proofSkill.id}/proofs`));
    } catch (e) {
      setErr(e.message);
    }
  };

  const submitBooking = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    const goals = [bookForm.goal1, bookForm.goal2, bookForm.goal3].map((g) => g.trim()).filter(Boolean);
    if (goals.length < 2) {
      setErr('Please enter at least 2 goals for this session.');
      return;
    }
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
      setMsg('Session requested! Credits locked safely in escrow.');
    } catch (e) {
      setErr(e.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-stone-900 dark:text-white">Skills Directory</h1>
          <p className="text-sm text-stone-500 dark:text-stone-400">
            Browse what peers teach or want to learn, attach proof links, or book a 1-on-1 session.
          </p>
        </div>
        <Button onClick={() => setShowAdd(true)}>
          <Plus className="h-4 w-4" /> Add skill
        </Button>
      </div>

      {msg && <Alert type="success">{msg}</Alert>}
      {err && <Alert type="error">{err}</Alert>}

      {/* Tabs */}
      <div className="inline-flex rounded-xl bg-stone-200/70 p-1 dark:bg-white/5">
        <button
          onClick={() => setTab('explore')}
          className={`rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer ${
            tab === 'explore' ? 'bg-white text-stone-900 shadow-xs dark:bg-[#1e212b] dark:text-white' : 'text-stone-600 dark:text-stone-400'
          }`}
        >
          Explore ({pageData.totalElements})
        </button>
        <button
          onClick={() => setTab('mine')}
          className={`rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer ${
            tab === 'mine' ? 'bg-white text-stone-900 shadow-xs dark:bg-[#1e212b] dark:text-white' : 'text-stone-600 dark:text-stone-400'
          }`}
        >
          My Skills ({mySkills.length})
        </button>
      </div>

      {tab === 'explore' ? (
        <>
          <Card className="p-4">
            <form onSubmit={handleSearch} className="grid gap-3 md:grid-cols-5">
              <div className="md:col-span-2 relative">
                <Search className="h-4 w-4 text-stone-400 absolute left-3.5 top-2.5" />
                <input
                  value={filters.q}
                  onChange={(e) => setFilters({ ...filters, q: e.target.value })}
                  placeholder="Search skill, topic, category..."
                  className="w-full rounded-xl border border-stone-300 bg-white pl-10 pr-3 py-2 text-sm dark:border-white/10 dark:bg-[#0c0d10]"
                />
              </div>
              <select
                value={filters.intent}
                onChange={(e) => setFilters({ ...filters, intent: e.target.value })}
                className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm dark:border-white/10 dark:bg-[#0c0d10]"
              >
                <option value="">All intents</option>
                <option value="TEACH">Teaching</option>
                <option value="LEARN">Learning</option>
              </select>
              <select
                value={filters.level}
                onChange={(e) => setFilters({ ...filters, level: e.target.value })}
                className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm dark:border-white/10 dark:bg-[#0c0d10]"
              >
                <option value="">All levels</option>
                <option value="BEGINNER">Beginner</option>
                <option value="INTERMEDIATE">Intermediate</option>
                <option value="EXPERT">Expert</option>
              </select>
              <Button type="submit">Apply filters</Button>
            </form>
          </Card>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {pageData.content.map((s) => (
              <Card key={s.id} className="p-5 flex flex-col">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-stone-900 dark:text-white">{s.displayName}</h3>
                    <Link
                      to={`/passport/${s.ownerUsername}`}
                      className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline"
                    >
                      @{s.ownerUsername}
                    </Link>
                  </div>
                  <Badge color={s.intent === 'TEACH' ? 'emerald' : 'sky'}>{s.intent}</Badge>
                </div>
                <p className="mt-3 text-sm text-stone-600 dark:text-stone-400 flex-1">
                  {s.description || 'No description added yet.'}
                </p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  <Badge color="stone">{s.level}</Badge>
                  {s.category && <Badge color="amber">{s.category}</Badge>}
                </div>
                <div className="mt-4 pt-3 border-t border-stone-200 dark:border-white/10 flex gap-2">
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

          {pageData.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3">
              <Button
                size="sm"
                variant="secondary"
                disabled={pageData.first}
                onClick={() => changePage(pageData.page - 1)}
              >
                <ChevronLeft className="h-4 w-4" /> Prev
              </Button>
              <span className="text-xs text-stone-500">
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
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {mySkills.length === 0 ? (
            <Card className="p-8 text-center md:col-span-3 text-sm text-stone-500">
              You haven’t added any skills yet. Add one TEACH and one LEARN skill to get matched!
            </Card>
          ) : (
            mySkills.map((s) => (
              <Card key={s.id} className="p-5 flex flex-col">
                <div className="flex items-start justify-between">
                  <h3 className="font-bold text-stone-900 dark:text-white">{s.displayName}</h3>
                  <Badge color={s.intent === 'TEACH' ? 'emerald' : 'sky'}>{s.intent}</Badge>
                </div>
                <p className="mt-2 text-sm text-stone-600 dark:text-stone-400 flex-1">{s.description}</p>
                <div className="mt-3 flex gap-1.5">
                  <Badge>{s.level}</Badge>
                  {s.category && <Badge color="amber">{s.category}</Badge>}
                </div>
                <div className="mt-4 pt-3 border-t border-stone-200 dark:border-white/10 flex justify-between">
                  <Button size="sm" variant="secondary" onClick={() => openProofs(s)}>
                    <LinkIcon className="h-3.5 w-3.5" /> Manage proofs
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => deleteSkill(s.id)}>
                    <Trash2 className="h-4 w-4 text-rose-500" />
                  </Button>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {/* Add Skill Modal */}
      <Modal open={showAdd} title="Add a skill" onClose={() => setShowAdd(false)}>
        <form onSubmit={createSkill} className="space-y-4">
          <Input
            label="Skill name"
            required
            value={skillForm.name}
            onChange={(e) => setSkillForm({ ...skillForm, name: e.target.value })}
            placeholder="e.g. Java Programming, Figma, Guitar"
          />
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Intent"
              value={skillForm.intent}
              onChange={(e) => setSkillForm({ ...skillForm, intent: e.target.value })}
            >
              <option value="TEACH">I can TEACH this</option>
              <option value="LEARN">I want to LEARN this</option>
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
            label="Category (optional)"
            value={skillForm.category}
            onChange={(e) => setSkillForm({ ...skillForm, category: e.target.value })}
            placeholder="e.g. Programming, Design, Music"
          />
          <Textarea
            label="Description"
            rows={3}
            value={skillForm.description}
            onChange={(e) => setSkillForm({ ...skillForm, description: e.target.value })}
            placeholder="Topics you cover or what you want to achieve"
          />
          <Button type="submit" className="w-full">Save skill</Button>
        </form>
      </Modal>

      {/* Proof Links Modal */}
      <Modal
        open={Boolean(proofSkill)}
        title={`Proof links · ${proofSkill?.displayName || ''}`}
        onClose={() => setProofSkill(null)}
      >
        <div className="space-y-4">
          {proofs.length === 0 ? (
            <p className="text-sm text-stone-500">No proof links yet.</p>
          ) : (
            <div className="space-y-2">
              {proofs.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-xl border border-stone-200 p-3 dark:border-white/10"
                >
                  <div className="min-w-0">
                    <a
                      href={p.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1.5 text-sm font-semibold text-emerald-600 dark:text-emerald-400 hover:underline truncate"
                    >
                      {p.title} <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                    </a>
                    <span className="text-xs text-stone-500">{p.proofType}</span>
                  </div>
                  {proofSkill?.ownerId === user?.id && (
                    <button onClick={() => deleteProof(p.id)} className="p-1 text-rose-500 cursor-pointer">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {proofSkill?.ownerId === user?.id && (
            <form onSubmit={addProof} className="space-y-3 border-t border-stone-200 pt-4 dark:border-white/10">
              <p className="text-xs font-semibold text-stone-600 dark:text-stone-300">Add proof link</p>
              <Input
                required
                placeholder="Title (e.g. Spring Boot API repo)"
                value={proofForm.title}
                onChange={(e) => setProofForm({ ...proofForm, title: e.target.value })}
              />
              <Input
                required
                type="url"
                placeholder="https://github.com/..."
                value={proofForm.url}
                onChange={(e) => setProofForm({ ...proofForm, url: e.target.value })}
              />
              <Select
                value={proofForm.proofType}
                onChange={(e) => setProofForm({ ...proofForm, proofType: e.target.value })}
              >
                <option value="GITHUB">GitHub</option>
                <option value="PORTFOLIO">Portfolio</option>
                <option value="CERT">Certificate</option>
                <option value="VIDEO">Video</option>
                <option value="OTHER">Other</option>
              </Select>
              <Button type="submit" size="sm" className="w-full">Add link</Button>
            </form>
          )}
        </div>
      </Modal>

      {/* Book 1-Way Session Modal */}
      <Modal
        open={Boolean(bookSkill)}
        title={`Book 1-way session · ${bookSkill?.displayName || ''}`}
        onClose={() => setBookSkill(null)}
      >
        <form onSubmit={submitBooking} className="space-y-4">
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Teacher: <strong>@{bookSkill?.ownerUsername}</strong> · Locks{' '}
            <strong>{user?.completedTeachCount === 0 ? '2 fee + 1 deposit = 3' : '1 fee + 1 deposit = 2'} credits</strong>{' '}
            in escrow (deposit refunded after completion).
          </p>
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
          <div className="space-y-2">
            <span className="text-xs font-semibold text-stone-600 dark:text-stone-300">
              Session goals (2–3 required)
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
          <Button type="submit" className="w-full">Request session</Button>
        </form>
      </Modal>
    </div>
  );
}
