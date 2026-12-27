import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Wallet,
  Lock,
  Star,
  Award,
  MailWarning,
  CalendarClock,
  RefreshCw,
  Sparkles,
  Plus,
  RotateCw,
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
  EmptyState,
  Skeleton,
  statusColor,
} from '../components/Ui';

export default function DashboardPage() {
  usePageTitle('Dashboard');
  const { user } = useAuth();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [wallet, setWallet] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [swapRequests, setSwapRequests] = useState([]);
  const [matches, setMatches] = useState({ directMatches: [], circleMatches: [] });
  const [mySkills, setMySkills] = useState([]);
  const [err, setErr] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [resending, setResending] = useState(false);

  const load = async () => {
    setErr('');
    try {
      const [w, s, r, m, sk] = await Promise.all([
        api.get('/wallet/me'),
        api.get('/sessions/my'),
        api.get('/swap-requests/my'),
        api.get('/matches'),
        api.get('/skills/my'),
      ]);
      setWallet(w);
      setSessions(s);
      setSwapRequests(r);
      setMatches(m);
      setMySkills(sk);
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const resendVerification = async () => {
    setResending(true);
    try {
      await api.post('/auth/resend-verification');
      toast.success('Verification email sent. Check your inbox.');
    } catch (e) {
      toast.error(e.message);
    } finally {
      setResending(false);
    }
  };

  const respondSwap = async (id, action) => {
    setBusyId(id);
    try {
      await api.put(`/swap-requests/${id}/${action}`);
      toast.success(action === 'accept' ? 'Request accepted.' : 'Request rejected.');
      await load();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusyId(null);
    }
  };

  const nextSessions = [...sessions]
    .filter((s) => s.status === 'REQUESTED' || s.status === 'ACCEPTED')
    .sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt))
    .slice(0, 4);
  const pendingSwaps = swapRequests.filter((r) => r.status === 'PENDING');
  const boostActive = user?.boostUntil && new Date(user.boostUntil) > new Date();

  const taughtCount = wallet?.uniqueLearnersTaught ?? 0;
  const remainingForBonus = wallet?.nextMilestoneIn ?? 5;
  const bonusBar = wallet ? ((taughtCount % 5) / 5) * 100 : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--ink-primary)]">
            Welcome, {user?.displayName || user?.username}
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            See your sessions, matches, requests, and credits.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {boostActive && (
            <Badge color="ochre">
              <Sparkles className="h-3.5 w-3.5" />
              Boost active
            </Badge>
          )}
          <Link to="/skills">
            <Button variant="secondary" size="sm">Explore skills</Button>
          </Link>
          <Link to="/matches">
            <Button size="sm">Find matches</Button>
          </Link>
        </div>
      </div>

      {!user?.emailVerified && (
        <Alert
          type="warning"
          action={
            <Button size="sm" variant="secondary" disabled={resending} onClick={resendVerification}>
              {resending ? 'Sending...' : 'Resend link'}
            </Button>
          }
        >
          <span className="flex items-center gap-2">
            <MailWarning className="h-4 w-4 shrink-0" style={{ color: 'var(--ochre)' }} />
            Verify your email to get 3 free credits.
          </span>
        </Alert>
      )}

      {err && (
        <Alert
          type="error"
          action={
            <Button size="sm" variant="secondary" onClick={load}>
              <RotateCw className="h-3.5 w-3.5" /> Retry
            </Button>
          }
        >
          {err}
        </Alert>
      )}

      {/* Summary cards */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="p-5 space-y-3">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-8 w-16" />
              <Skeleton className="h-3 w-32" />
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Card className="flex flex-col justify-between p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[var(--ink-muted)]">Credits</p>
                <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[var(--ink-primary)]">
                  {wallet?.availableCredits ?? 0}
                </p>
              </div>
              <span
                className="flex h-10 w-10 items-center justify-center rounded-xl shrink-0"
                style={{ backgroundColor: 'var(--accent-deep)', color: 'var(--accent-deep-ink)' }}
              >
                <Wallet className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-4 flex min-h-[38px] items-center rounded-xl px-3 py-2" style={{ backgroundColor: 'var(--cobalt-soft)' }}>
              <Link to="/wallet" className="text-xs font-semibold hover:underline" style={{ color: 'var(--cobalt)' }}>
                Go to wallet
              </Link>
            </div>
          </Card>

          <Card className="flex flex-col justify-between p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[var(--ink-muted)]">On hold</p>
                <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[var(--ink-primary)]">
                  {wallet?.lockedCredits ?? 0}
                </p>
              </div>
              <span
                className="flex h-10 w-10 items-center justify-center rounded-xl shrink-0"
                style={{ backgroundColor: 'var(--accent-deep)', color: 'var(--accent-deep-ink)' }}
              >
                <Lock className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-4 flex min-h-[38px] items-center rounded-xl px-3 py-2 text-xs text-[var(--ink-muted)]" style={{ backgroundColor: 'var(--surface-subtle)' }}>
              Back after your session
            </p>
          </Card>

          <Card className="flex flex-col justify-between p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[var(--ink-muted)]">Bonus</p>
                <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[var(--ink-primary)]">
                  {taughtCount} taught
                </p>
              </div>
              <span
                className="flex h-10 w-10 items-center justify-center rounded-xl shrink-0"
                style={{ backgroundColor: 'var(--accent-deep)', color: 'var(--accent-deep-ink)' }}
              >
                <Award className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-4 flex min-h-[38px] flex-col justify-center gap-1.5 rounded-xl px-3 py-2" style={{ backgroundColor: 'var(--sage-soft)' }}>
              <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--surface-elevated)' }}>
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${bonusBar}%`, backgroundColor: 'var(--cobalt)' }}
                />
              </div>
              <p className="truncate text-xs text-[var(--ink-muted)]">
                {remainingForBonus} more {remainingForBonus === 1 ? 'person' : 'people'} for +2 credits
              </p>
            </div>
          </Card>

          <Card className="flex flex-col justify-between p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[var(--ink-muted)]">Rating</p>
                <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[var(--ink-primary)]">
                  {user?.reviewCount ? Number(user.avgRating).toFixed(1) : 'New'}
                </p>
              </div>
              <span
                className="flex h-10 w-10 items-center justify-center rounded-xl shrink-0"
                style={{ backgroundColor: 'var(--accent-deep)', color: 'var(--accent-deep-ink)' }}
              >
                <Star className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-4 flex min-h-[38px] items-center rounded-xl px-3 py-2 text-xs text-[var(--ink-muted)]" style={{ backgroundColor: 'var(--surface-subtle)' }}>
              {user?.reviewCount ?? 0} reviews · {user?.completedTeachCount ?? 0} taught
            </p>
          </Card>
        </div>
      )}

      {/* First-time prompt when user has 0 skills */}
      {!loading && mySkills.length === 0 && (
        <EmptyState
          icon={Plus}
          title="Add your first skill"
          description="Add one skill you can teach and one you want to learn so we can find matches for you."
          action={<Link to="/skills"><Button>Add skills</Button></Link>}
        />
      )}

      {/* Main grid */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-center justify-between pb-3 mb-4" style={{ borderBottom: '1px solid var(--line)' }}>
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[var(--ink-primary)]">
              <CalendarClock className="h-4 w-4" style={{ color: 'var(--cobalt)' }} />
              Next sessions
            </h2>
            <Link to="/sessions" className="text-xs font-semibold hover:underline" style={{ color: 'var(--cobalt)' }}>
              View all
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : nextSessions.length === 0 ? (
            <p className="py-8 text-center text-sm text-[var(--ink-muted)]">
              No sessions booked yet.
            </p>
          ) : (
            <div className="space-y-3">
              {nextSessions.map((s) => (
                <Link
                  key={s.id}
                  to="/sessions"
                  className="flex items-center justify-between gap-3 rounded-xl p-3.5 transition hover:opacity-90"
                  style={{ backgroundColor: 'var(--surface-canvas)', border: '1px solid var(--line)' }}
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-sm text-[var(--ink-primary)]">{s.skillName}</p>
                    <p className="truncate text-xs text-[var(--ink-muted)]">
                      {s.teacherUsername} with {s.learnerUsername} on {new Date(s.scheduledAt).toLocaleDateString()}
                    </p>
                  </div>
                  <Badge color={statusColor(s.status)}>{s.status}</Badge>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between pb-3 mb-4" style={{ borderBottom: '1px solid var(--line)' }}>
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[var(--ink-primary)]">
              <RefreshCw className="h-4 w-4" style={{ color: 'var(--sage)' }} />
              Matches
            </h2>
            <Link to="/matches" className="text-xs font-semibold hover:underline" style={{ color: 'var(--cobalt)' }}>
              See all
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : matches.directMatches.length === 0 && matches.circleMatches.length === 0 ? (
            <p className="py-8 text-center text-sm text-[var(--ink-muted)]">
              No matches yet. Add a teach and a learn skill first.
            </p>
          ) : (
            <div className="space-y-3">
              {matches.directMatches.slice(0, 2).map((m, idx) => (
                <Link
                  key={`d-${idx}`}
                  to="/matches"
                  className="flex items-center justify-between gap-3 rounded-xl p-3.5"
                  style={{ backgroundColor: 'var(--surface-canvas)', border: '1px solid var(--line)' }}
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[var(--ink-primary)]">
                      Swap with @{m.partnerUsername}
                    </p>
                    <p className="truncate text-xs text-[var(--ink-muted)]">
                      {m.youTeach.skillDisplayName} for {m.theyTeach.skillDisplayName}
                    </p>
                  </div>
                  <Badge color="sage">Direct</Badge>
                </Link>
              ))}
              {matches.circleMatches.slice(0, 2).map((c, idx) => (
                <Link
                  key={`c-${idx}`}
                  to="/matches"
                  className="flex items-center justify-between gap-3 rounded-xl p-3.5"
                  style={{ backgroundColor: 'var(--surface-canvas)', border: '1px solid var(--line)' }}
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[var(--ink-primary)]">
                      3-person circle
                    </p>
                    <p className="truncate text-xs text-[var(--ink-muted)]">
                      {c.legs.map((l) => `@${l.fromUsername}`).join(', ')}
                    </p>
                  </div>
                  <Badge color="cobalt">Circle</Badge>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Pending requests */}
      {!loading && pendingSwaps.length > 0 && (
        <Card className="p-5" accent="var(--ochre)">
          <h2 className="font-display text-lg font-bold text-[var(--ink-primary)] mb-4">
            Pending requests ({pendingSwaps.length})
          </h2>
          <div className="space-y-3">
            {pendingSwaps.map((r) => {
              const isIncoming = r.receiverId === user?.id;
              return (
                <div
                  key={r.id}
                  className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl p-3.5"
                  style={{ backgroundColor: 'var(--surface-canvas)', border: '1px solid var(--line)' }}
                >
                  <div>
                    <p className="text-sm font-semibold text-[var(--ink-primary)]">
                      {isIncoming ? (
                        <>
                          <Link to={`/passport/${r.senderUsername}`} className="hover:underline" style={{ color: 'var(--cobalt)' }}>
                            @{r.senderUsername}
                          </Link>{' '}
                          offered {r.offeredSkillName} for {r.requestedSkillName}
                        </>
                      ) : (
                        <>
                          You offered {r.offeredSkillName} to{' '}
                          <Link to={`/passport/${r.receiverUsername}`} className="hover:underline" style={{ color: 'var(--cobalt)' }}>
                            @{r.receiverUsername}
                          </Link>{' '}
                          for {r.requestedSkillName}
                        </>
                      )}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--ink-muted)]">“{r.message}”</p>
                  </div>
                  {isIncoming ? (
                    <div className="flex gap-2">
                      <Button size="sm" disabled={busyId === r.id} onClick={() => respondSwap(r.id, 'accept')}>
                        Accept
                      </Button>
                      <Button size="sm" variant="secondary" disabled={busyId === r.id} onClick={() => respondSwap(r.id, 'reject')}>
                        Reject
                      </Button>
                    </div>
                  ) : (
                    <Badge color="ochre">Waiting</Badge>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
