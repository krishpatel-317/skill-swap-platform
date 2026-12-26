import { useEffect, useState } from 'react';
import {
  CheckSquare,
  Square,
  ExternalLink,
  AlertTriangle,
  Star,
  MessageSquare,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Alert, Badge, Button, Card, Modal, Select, Textarea, statusColor } from '../components/Ui';

export default function SessionsPage() {
  const { user } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [filter, setFilter] = useState('ALL');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  // Modals
  const [disputeSession, setDisputeSession] = useState(null);
  const [disputeReason, setDisputeReason] = useState('');
  const [reviewSession, setReviewSession] = useState(null);
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });
  const [chatSession, setChatSession] = useState(null);
  const [messages, setMessages] = useState([]);
  const [chatText, setChatText] = useState('');

  const openChat = async (s) => {
    setChatSession(s);
    setChatText('');
    try {
      setMessages(await api.get(`/sessions/${s.id}/chat`));
    } catch (e) {
      setErr(e.message);
    }
  };

  const sendChat = async (e) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    try {
      await api.post(`/sessions/${chatSession.id}/chat`, { content: chatText });
      setChatText('');
      setMessages(await api.get(`/sessions/${chatSession.id}/chat`));
    } catch (e) {
      setErr(e.message);
    }
  };

  const load = async () => {
    try {
      setSessions(await api.get('/sessions/my'));
    } catch (e) {
      setErr(e.message);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const act = async (path, successMsg, body) => {
    setErr('');
    setMsg('');
    try {
      await api.put(path, body);
      setMsg(successMsg);
      await load();
    } catch (e) {
      setErr(e.message);
    }
  };

  const submitDispute = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      await api.post(`/sessions/${disputeSession.id}/dispute`, { reason: disputeReason });
      setDisputeSession(null);
      setDisputeReason('');
      setMsg('Dispute raised. Credits stay locked until an admin decides.');
      await load();
    } catch (e) {
      setErr(e.message);
    }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      await api.post('/reviews/session', {
        sessionId: reviewSession.id,
        rating: Number(reviewForm.rating),
        comment: reviewForm.comment,
      });
      setReviewSession(null);
      setReviewForm({ rating: 5, comment: '' });
      setMsg('Review submitted — thank you!');
    } catch (e) {
      setErr(e.message);
    }
  };

  const filtered = filter === 'ALL' ? sessions : sessions.filter((s) => s.status === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-stone-900 dark:text-white">Sessions</h1>
          <p className="text-sm text-stone-500 dark:text-stone-400">
            Track goals, confirm completion, cancel early (12h+ free), dispute, or leave reviews.
          </p>
        </div>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm dark:border-white/10 dark:bg-[#14161c]"
        >
          <option value="ALL">All statuses</option>
          <option value="REQUESTED">Requested</option>
          <option value="ACCEPTED">Accepted</option>
          <option value="COMPLETED">Completed</option>
          <option value="DISPUTED">Disputed</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      {msg && <Alert type="success">{msg}</Alert>}
      {err && <Alert type="error">{err}</Alert>}

      {filtered.length === 0 ? (
        <Card className="p-8 text-center text-sm text-stone-500">
          No sessions found for this filter.
        </Card>
      ) : (
        <div className="space-y-4">
          {filtered.map((s) => {
            const isTeacher = s.teacherId === user?.id;
            return (
              <Card key={s.id} className="p-5 space-y-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-lg text-stone-900 dark:text-white">
                        {s.skillName}
                      </h3>
                      <Badge color={statusColor(s.status)}>{s.status}</Badge>
                      <Badge color="stone">{s.sessionType}</Badge>
                    </div>
                    <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
                      Teacher: <strong>@{s.teacherUsername}</strong> · Learner:{' '}
                      <strong>@{s.learnerUsername}</strong> ·{' '}
                      {new Date(s.scheduledAt).toLocaleString()} ({s.durationMinutes} min)
                    </p>
                    <p className="text-xs text-stone-500 mt-0.5">
                      Fee: <strong>{s.feeAmount}</strong> credit(s) · Deposit: <strong>{s.depositPerUser}</strong> each · Confirmations: {s.confirmationCount}/2
                    </p>
                  </div>
                  {s.meetingLink && (
                    <a
                      href={s.meetingLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-700 dark:text-sky-300 hover:bg-sky-500/25"
                    >
                      Join call <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>

                {/* Goals checklist */}
                <div className="rounded-xl bg-stone-50 dark:bg-white/5 p-3.5 space-y-2">
                  <p className="text-xs font-semibold text-stone-500 uppercase tracking-wide">Goals</p>
                  {s.goals.map((g) => (
                    <button
                      key={g.id}
                      onClick={() => act(`/sessions/${s.id}/goals/${g.id}/toggle`, 'Goal updated.')}
                      className="flex w-full items-center gap-2 text-left text-sm cursor-pointer hover:text-emerald-600 dark:hover:text-emerald-400"
                    >
                      {g.done ? (
                        <CheckSquare className="h-4 w-4 text-emerald-500 shrink-0" />
                      ) : (
                        <Square className="h-4 w-4 text-stone-400 shrink-0" />
                      )}
                      <span className={g.done ? 'line-through text-stone-400' : ''}>{g.goalText}</span>
                    </button>
                  ))}
                </div>

                {/* Actions */}
                <div className="flex flex-wrap gap-2">
                  {s.status === 'REQUESTED' && isTeacher && (
                    <Button size="sm" onClick={() => act(`/sessions/${s.id}/accept`, 'Session accepted! Deposit locked.')}>
                      Accept &amp; lock 1 deposit
                    </Button>
                  )}
                  {s.status === 'ACCEPTED' && (
                    <>
                      <Button size="sm" onClick={() => act(`/sessions/${s.id}/confirm`, 'Completion confirmed!')}>
                        Confirm completed
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setDisputeSession(s);
                          setDisputeReason('');
                        }}
                      >
                        <AlertTriangle className="h-3.5 w-3.5 text-amber-500" /> Dispute / No-show
                      </Button>
                    </>
                  )}
                  {(s.status === 'REQUESTED' || s.status === 'ACCEPTED') && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        act(`/sessions/${s.id}/cancel`, 'Session cancelled.', { reason: 'Cancelled by participant' })
                      }
                    >
                      Cancel (12h+ free refund)
                    </Button>
                  )}
                  {s.status === 'COMPLETED' && (
                    <Button size="sm" variant="secondary" onClick={() => setReviewSession(s)}>
                      <Star className="h-3.5 w-3.5 text-amber-400" /> Leave review
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" onClick={() => openChat(s)}>
                    <MessageSquare className="h-3.5 w-3.5" /> Chat
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Dispute modal */}
      <Modal
        open={Boolean(disputeSession)}
        title={`Raise dispute · Session #${disputeSession?.id || ''}`}
        onClose={() => setDisputeSession(null)}
      >
        <form onSubmit={submitDispute} className="space-y-4">
          <p className="text-xs text-stone-500">
            Credits remain safely locked until an admin reviews and resolves this dispute.
          </p>
          <Textarea
            required
            rows={4}
            label="What happened?"
            value={disputeReason}
            onChange={(e) => setDisputeReason(e.target.value)}
            placeholder="Describe the no-show or issue clearly..."
          />
          <Button type="submit" variant="danger" className="w-full">Submit dispute</Button>
        </form>
      </Modal>

      {/* Review modal */}
      <Modal
        open={Boolean(reviewSession)}
        title={`Review session #${reviewSession?.id || ''}`}
        onClose={() => setReviewSession(null)}
      >
        <form onSubmit={submitReview} className="space-y-4">
          <Select
            label="Rating"
            value={reviewForm.rating}
            onChange={(e) => setReviewForm({ ...reviewForm, rating: e.target.value })}
          >
            <option value="5">5 — Excellent</option>
            <option value="4">4 — Good</option>
            <option value="3">3 — Okay</option>
            <option value="2">2 — Needs improvement</option>
            <option value="1">1 — Poor</option>
          </Select>
          <Textarea
            rows={3}
            label="Comment"
            value={reviewForm.comment}
            onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
            placeholder="Share honest feedback for their Skills Passport"
          />
          <Button type="submit" className="w-full">Post review</Button>
        </form>
      </Modal>

      {/* Session chat modal */}
      <Modal
        open={Boolean(chatSession)}
        title={`Chat · ${chatSession?.skillName || ''}`}
        onClose={() => setChatSession(null)}
      >
        <div className="space-y-4">
          <div className="max-h-64 overflow-y-auto space-y-2 rounded-xl bg-stone-50 dark:bg-[#0c0d10] p-3">
            {messages.length === 0 ? (
              <p className="text-xs text-stone-500 text-center py-6">No messages yet. Say hello!</p>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-xl px-3 py-2 text-sm max-w-[85%] ${
                    m.senderId === user?.id
                      ? 'ml-auto bg-emerald-600 text-white dark:bg-emerald-500 dark:text-stone-950'
                      : 'bg-white dark:bg-white/10 text-stone-900 dark:text-stone-100'
                  }`}
                >
                  <p className="text-[10px] opacity-75 font-semibold">@{m.senderUsername}</p>
                  <p>{m.content}</p>
                </div>
              ))
            )}
          </div>
          <form onSubmit={sendChat} className="flex gap-2">
            <input
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              placeholder="Write a message..."
              className="flex-1 rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm dark:border-white/10 dark:bg-[#0c0d10]"
            />
            <Button type="submit" size="sm">Send</Button>
          </form>
        </div>
      </Modal>
    </div>
  );
}
