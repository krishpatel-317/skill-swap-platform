import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckSquare,
  Square,
  ExternalLink,
  AlertTriangle,
  Star,
  MessageSquare,
  CalendarClock,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { api, getToken } from '../api/client';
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
  Modal,
  Select,
  Skeleton,
  Textarea,
  statusColor,
} from '../components/Ui';

function buildWsUrl() {
  const base = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';
  return base.replace(/^http/, 'ws') + '/ws';
}

export default function SessionsPage() {
  usePageTitle('Sessions');
  const { user } = useAuth();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [sessions, setSessions] = useState([]);
  const [filter, setFilter] = useState('ALL');
  const [err, setErr] = useState('');

  // Dialogs
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [disputeSession, setDisputeSession] = useState(null);
  const [disputeReason, setDisputeReason] = useState('');
  const [reviewSession, setReviewSession] = useState(null);
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });
  const [meetSession, setMeetSession] = useState(null);
  const [meetUrl, setMeetUrl] = useState('');
  const [savingMeet, setSavingMeet] = useState(false);

  // Live WebSocket STOMP chat drawer
  const [chatSession, setChatSession] = useState(null);
  const [messages, setMessages] = useState([]);
  const [chatText, setChatText] = useState('');
  const [wsConnected, setWsConnected] = useState(false);
  const wsRef = useRef(null);

  const load = async () => {
    setErr('');
    try {
      setSessions(await api.get('/sessions/my'));
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  // Connect native STOMP-over-WebSocket when chat drawer opens
  useEffect(() => {
    if (!chatSession) return;
    let closed = false;
    const token = getToken();
    if (!token) return;

    const ws = new WebSocket(buildWsUrl());
    wsRef.current = ws;

    ws.onopen = () => {
      ws.send(`CONNECT\naccept-version:1.2\nAuthorization:Bearer ${token}\n\n\0`);
    };

    ws.onmessage = (event) => {
      if (closed) return;
      const frames = String(event.data).split('\0');
      for (const frame of frames) {
        if (frame.startsWith('CONNECTED')) {
          setWsConnected(true);
          ws.send(`SUBSCRIBE\nid:sub-${chatSession.id}\ndestination:/topic/sessions/${chatSession.id}\n\n\0`);
        } else if (frame.startsWith('MESSAGE')) {
          const splitIdx = frame.indexOf('\n\n');
          if (splitIdx !== -1) {
            try {
              const incoming = JSON.parse(frame.slice(splitIdx + 2));
              setMessages((prev) => (prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]));
            } catch {
              // ignore non-JSON frame
            }
          }
        }
      }
    };

    ws.onclose = () => setWsConnected(false);
    ws.onerror = () => setWsConnected(false);

    return () => {
      closed = true;
      setWsConnected(false);
      if (ws.readyState === WebSocket.OPEN) {
        try { ws.send('DISCONNECT\n\n\0'); } catch { /* noop */ }
      }
      ws.close();
      wsRef.current = null;
    };
  }, [chatSession]);

  const act = async (path, successMsg, body) => {
    try {
      await api.put(path, body);
      toast.success(successMsg);
      await load();
    } catch (e) {
      toast.error(e.message);
    }
  };

  const confirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await api.put(`/sessions/${cancelTarget.id}/cancel`, { reason: 'Cancelled by participant' });
      toast.success('Session cancelled.');
      setCancelTarget(null);
      await load();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setCancelling(false);
    }
  };

  const submitDispute = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/sessions/${disputeSession.id}/dispute`, { reason: disputeReason });
      setDisputeSession(null);
      setDisputeReason('');
      toast.success('Dispute raised. Credits stay locked until an admin decides.');
      await load();
    } catch (e) {
      toast.error(e.message);
    }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    try {
      await api.post('/reviews/session', {
        sessionId: reviewSession.id,
        rating: Number(reviewForm.rating),
        comment: reviewForm.comment,
      });
      setReviewSession(null);
      setReviewForm({ rating: 5, comment: '' });
      toast.success('Review posted.');
    } catch (e) {
      toast.error(e.message);
    }
  };

  const openChat = async (s) => {
    setChatSession(s);
    setChatText('');
    try {
      setMessages(await api.get(`/sessions/${s.id}/chat`));
    } catch (e) {
      toast.error(e.message);
    }
  };

  const sendChat = async (e) => {
    e.preventDefault();
    const content = chatText.trim();
    if (!content) return;
    setChatText('');
    try {
      const saved = await api.post(`/sessions/${chatSession.id}/chat`, { content });
      setMessages((prev) => (prev.some((m) => m.id === saved.id) ? prev : [...prev, saved]));
    } catch (e) {
      toast.error(e.message);
      setChatText(content);
    }
  };

  const hoursUntil = (iso) => (new Date(iso).getTime() - Date.now()) / (1000 * 60 * 60);
  const filtered = filter === 'ALL' ? sessions : sessions.filter((s) => s.status === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--ink-primary)]">Sessions</h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Track goals, chat live, confirm completion, cancel, dispute, or leave reviews.
          </p>
        </div>
        <Select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="w-full sm:w-48"
        >
          <option value="ALL">All statuses</option>
          <option value="REQUESTED">Requested</option>
          <option value="ACCEPTED">Accepted</option>
          <option value="COMPLETED">Completed</option>
          <option value="DISPUTED">Disputed</option>
          <option value="CANCELLED">Cancelled</option>
        </Select>
      </div>

      {err && <Alert type="error">{err}</Alert>}

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-44 w-full" />
          <Skeleton className="h-44 w-full" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="No sessions match this filter"
          description="Book a one-way session from Explore skills, or accept a swap/circle to get started."
          action={<Link to="/skills"><Button>Explore skills</Button></Link>}
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((s) => {
            const isTeacher = s.teacherId === user?.id;
            const doneCount = s.goals.filter((g) => g.done).length;
            const pct = s.goals.length ? (doneCount / s.goals.length) * 100 : 0;
            const accent =
              s.status === 'DISPUTED'
                ? 'var(--brick)'
                : s.status === 'COMPLETED'
                ? 'var(--sage)'
                : s.status === 'ACCEPTED'
                ? 'var(--cobalt)'
                : 'var(--ochre)';

            return (
              <Card key={s.id} className="p-5 space-y-4" accent={accent}>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-xl font-bold text-[var(--ink-primary)]">
                        {s.skillName}
                      </h3>
                      <Badge color={statusColor(s.status)}>{s.status}</Badge>
                      <Badge color="neutral">{s.sessionType}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-[var(--ink-muted)]">
                      Teacher{' '}
                      <Link to={`/passport/${s.teacherUsername}`} className="font-semibold hover:underline" style={{ color: 'var(--cobalt)' }}>
                        @{s.teacherUsername}
                      </Link>
                      {' '}and learner{' '}
                      <Link to={`/passport/${s.learnerUsername}`} className="font-semibold hover:underline" style={{ color: 'var(--cobalt)' }}>
                        @{s.learnerUsername}
                      </Link>
                      {' '}on {new Date(s.scheduledAt).toLocaleString()} ({s.durationMinutes} min)
                    </p>
                    <p className="mt-0.5 text-xs tabular-nums text-[var(--ink-muted)]">
                      Fee: {s.feeAmount} credit(s), deposit: {s.depositPerUser} each, confirmed: {s.confirmationCount}/2
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {s.meetingLink && (
                      <a
                        href={s.meetingLink}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold"
                        style={{ backgroundColor: 'var(--cobalt-soft)', color: 'var(--cobalt)' }}
                      >
                        Join Meet <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                    {(s.status === 'REQUESTED' || s.status === 'ACCEPTED') && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => { setMeetSession(s); setMeetUrl(s.meetingLink || ''); }}
                      >
                        {s.meetingLink ? 'Edit link' : 'Add Meet link'}
                      </Button>
                    )}
                  </div>
                </div>

                {/* Goals + progress */}
                <div
                  className="rounded-xl p-3.5 space-y-2.5"
                  style={{ backgroundColor: 'var(--surface-canvas)', border: '1px solid var(--line)' }}
                >
                  <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
                    <span className="font-semibold">Session goals</span>
                    <span className="tabular-nums">{doneCount}/{s.goals.length} done</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--surface-subtle)' }}>
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: 'var(--sage)' }}
                    />
                  </div>
                  {s.goals.map((g) => (
                    <button
                      key={g.id}
                      onClick={() => act(`/sessions/${s.id}/goals/${g.id}/toggle`, 'Goal updated.')}
                      className="flex w-full items-center gap-2 text-left text-sm cursor-pointer hover:opacity-80"
                    >
                      {g.done ? (
                        <CheckSquare className="h-4 w-4 shrink-0" style={{ color: 'var(--sage)' }} />
                      ) : (
                        <Square className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
                      )}
                      <span className={g.done ? 'line-through text-[var(--ink-muted)]' : 'text-[var(--ink-primary)]'}>
                        {g.goalText}
                      </span>
                    </button>
                  ))}
                </div>

                {/* Actions */}
                <div className="flex flex-wrap gap-2">
                  {s.status === 'REQUESTED' && isTeacher && (
                    <Button size="sm" onClick={() => act(`/sessions/${s.id}/accept`, 'Accepted. 1 credit placed on hold.')}>
                      Accept (1 credit hold)
                    </Button>
                  )}
                  {s.status === 'ACCEPTED' && (
                    <>
                      <Button size="sm" onClick={() => act(`/sessions/${s.id}/confirm`, 'Completion confirmed.')}>
                        Confirm completed
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => { setDisputeSession(s); setDisputeReason(''); }}
                      >
                        <AlertTriangle className="h-3.5 w-3.5" style={{ color: 'var(--ochre)' }} /> Report issue
                      </Button>
                    </>
                  )}
                  {(s.status === 'REQUESTED' || s.status === 'ACCEPTED') && (
                    <Button size="sm" variant="outline" onClick={() => setCancelTarget(s)}>
                      Cancel session
                    </Button>
                  )}
                  {s.status === 'COMPLETED' && (
                    <Button size="sm" variant="secondary" onClick={() => setReviewSession(s)}>
                      <Star className="h-3.5 w-3.5" style={{ color: 'var(--ochre)' }} /> Leave review
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" onClick={() => openChat(s)}>
                    <MessageSquare className="h-3.5 w-3.5" /> Open chat
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Cancel Confirmation Dialog showing exact fee/deposit consequence */}
      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title={`Cancel session #${cancelTarget?.id || ''}?`}
        description={
          cancelTarget?.status === 'REQUESTED'
            ? 'The teacher has not accepted yet, so your locked fee and 1 deposit credit will be refunded in full.'
            : cancelTarget && hoursUntil(cancelTarget.scheduledAt) >= 12
            ? 'This session starts in 12+ hours. Both participants receive a full refund.'
            : 'This session starts in less than 12 hours (late cancel). Your 1 deposit credit goes to the other participant. The session fee is still refunded.'
        }
        confirmLabel="Cancel session"
        danger={cancelTarget?.status === 'ACCEPTED' && hoursUntil(cancelTarget.scheduledAt) < 12}
        loading={cancelling}
        onConfirm={confirmCancel}
        onClose={() => setCancelTarget(null)}
      />

      {/* Dispute Modal */}
      <Modal
        open={Boolean(disputeSession)}
        title={`Report issue on session #${disputeSession?.id || ''}`}
        onClose={() => setDisputeSession(null)}
      >
        <form onSubmit={submitDispute} className="space-y-4">
          <p className="text-xs text-[var(--ink-muted)]">
            All locked credits stay frozen until an admin reviews and resolves this dispute.
          </p>
          <Textarea
            required
            rows={4}
            label="What happened?"
            value={disputeReason}
            onChange={(e) => setDisputeReason(e.target.value)}
            placeholder="Describe the no-show or issue clearly"
          />
          <Button type="submit" variant="danger" className="w-full">Submit dispute</Button>
        </form>
      </Modal>

      {/* Review Modal */}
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
            placeholder="Write a short, honest review of the session"
          />
          <Button type="submit" className="w-full">Post review</Button>
        </form>
      </Modal>

      {/* Add / Edit Google Meet link modal */}
      <Modal
        open={Boolean(meetSession)}
        title="Google Meet link"
        onClose={() => setMeetSession(null)}
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setSavingMeet(true);
            try {
              await api.put(`/sessions/${meetSession.id}/meeting-link`, { meetingLink: meetUrl.trim() });
              setMeetSession(null);
              toast.success('Meeting link saved.');
              await load();
            } catch (err) {
              toast.error(err.message);
            } finally {
              setSavingMeet(false);
            }
          }}
          className="space-y-4"
        >
          <Input
            label="Meeting URL"
            type="url"
            placeholder="https://meet.google.com/abc-defg-hij"
            hint="Paste a Google Meet (or Zoom/Jitsi) link. Leave blank to remove it."
            value={meetUrl}
            onChange={(e) => setMeetUrl(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setMeetSession(null)}>Cancel</Button>
            <Button type="submit" disabled={savingMeet}>{savingMeet ? 'Saving...' : 'Save link'}</Button>
          </div>
        </form>
      </Modal>

      {/* Live WebSocket STOMP Chat Drawer */}
      <Drawer
        open={Boolean(chatSession)}
        title={chatSession?.skillName || 'Session chat'}
        subtitle={
          <span className="inline-flex items-center gap-1.5">
            {wsConnected ? (
              <><Wifi className="h-3 w-3" style={{ color: 'var(--sage)' }} /> Connected</>
            ) : (
              <><WifiOff className="h-3 w-3" /> Messages saved</>
            )}
          </span>
        }
        onClose={() => setChatSession(null)}
      >
        <div className="flex h-full flex-col gap-4">
          <div
            className="flex-1 overflow-y-auto space-y-2.5 rounded-xl p-3"
            style={{ backgroundColor: 'var(--surface-canvas)', border: '1px solid var(--line)' }}
          >
            {messages.length === 0 ? (
              <p className="py-10 text-center text-xs text-[var(--ink-muted)]">
                No messages yet. Coordinate meeting time or prep notes here.
              </p>
            ) : (
              messages.map((m) => {
                const mine = m.senderId === user?.id;
                return (
                  <div
                    key={m.id}
                    className={`max-w-[85%] rounded-xl px-3.5 py-2 text-sm ${mine ? 'ml-auto' : ''}`}
                    style={
                      mine
                        ? { backgroundColor: 'var(--cobalt)', color: 'var(--cobalt-ink)' }
                        : { backgroundColor: 'var(--surface-elevated)', color: 'var(--ink-primary)', border: '1px solid var(--line)' }
                    }
                  >
                    <p className="text-[11px] font-semibold opacity-80">@{m.senderUsername}</p>
                    <p className="mt-0.5 break-words">{m.content}</p>
                  </div>
                );
              })
            )}
          </div>
          <form onSubmit={sendChat} className="flex gap-2">
            <input
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              placeholder="Write a message"
              className="min-h-[42px] flex-1 rounded-xl border px-3.5 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
              style={{ backgroundColor: 'var(--surface-subtle)', borderColor: 'var(--line)' }}
            />
            <Button type="submit">Send</Button>
          </form>
        </div>
      </Drawer>
    </div>
  );
}
