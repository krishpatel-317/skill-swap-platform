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
    try {
      await api.post('/auth/resend-verification');
      toast.success('Verification email sent. Check your inbox.');
    } catch (e) {
      toast.error(e.message);
    }
  };

  const respondSwap = async (id, action) => {
    setBusyId(id);
    try {
      await api.put(`/swap-requests/${id}/${action}`);
      toast.success(action === 'accept' ? 'Swap request accepted.' : 'Swap request rejected.');
      await load();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusyId(null);
    }
  };

  const upcomingSessions = sessions
    .filter((s) => s.status === 'REQUESTED' || s.status === 'ACCEPTED')
    .slice(0, 4);
  const pendingSwaps = swapRequests.filter((r) => r.status === 'PENDING');
  const boostActive = user?.boostUntil && new Date(user.boostUntil) > new Date();

  const milestoneProgress = wallet
    ? ((wallet.uniqueLearnersTaught % 5) / 5) * 100
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--ink-primary)]">
            Welcome back, {user?.displayName || user?.username}
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Your upcoming sessions, matches, requests, and credit balance.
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
            <Button size="sm" variant="secondary" onClick={resendVerification}>
              Resend link
            </Button>
          }
        >
          <span className="flex items-center gap-2">
            <MailWarning className="h-4 w-4 shrink-0" style={{ color: 'var(--ochre)' }} />
            Verify your email to claim your 3 free welcome credits.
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

      {/* Stat strip */}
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
          <Card className="p-5" accent="var(--ochre)">
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--ink-muted)]">
              <span>Available credits</span>
              <Wallet className="h-4 w-4" style={{ color: 'var(--ochre)' }} />
            </div>
            <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[var(--ink-primary)]">
              {wallet?.availableCredits ?? 0}
            </p>
            <Link to="/wallet" className="mt-1 inline-block text-xs font-semibold hover:underline" style={{ color: 'var(--cobalt)' }}>
              Open wallet
            </Link>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--ink-muted)]">
              <span>Locked in escrow</span>
              <Lock className="h-4 w-4" style={{ color: 'var(--ink-muted)' }} />
            </div>
            <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[var(--ink-primary)]">
              {wallet?.lockedCredits ?? 0}
            </p>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              Refunded when sessions finish
            </p>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--ink-muted)]">
              <span>Bonus progress</span>
              <Award className="h-4 w-4" style={{ color: 'var(--sage)' }} />
            </div>
            <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[var(--ink-primary)]">
              {wallet?.uniqueLearnersTaught ?? 0} taught
            </p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--surface-subtle)' }}>
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${milestoneProgress}%`, backgroundColor: 'var(--sage)' }}
              />
            </div>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              {wallet?.nextMilestoneIn ?? 5} more unique learner(s) for +2 credits
            </p>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--ink-muted)]">
              <span>Peer rating</span>
              <Star className="h-4 w-4" style={{ color: 'var(--ochre)' }} />
            </div>
            <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[var(--ink-primary)]">
              {user?.reviewCount ? Number(user.avgRating).toFixed(1) : 'New'}
            </p>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              {user?.reviewCount ?? 0} reviews, {user?.completedTeachCount ?? 0} taught
            </p>
          </Card>
        </div>
      )}

      {/* First-run prompt when user has 0 skills */}
      {!loading && mySkills.length === 0 && (
        <EmptyState
          icon={Plus}
          title="Add your first skills to unlock matching"
          description="List at least one skill you can teach and one you want to learn so SkillSwap can match you with direct swaps and 3-person circles."
          action={<Link to="/skills"><Button>Add skills</Button></Link>}
        />
      )}

      {/* Main grid */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-center justify-between pb-3 mb-4" style={{ borderBottom: '1px solid var(--line)' }}>
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[var(--ink-primary)]">
              <CalendarClock className="h-4 w-4" style={{ color: 'var(--cobalt)' }} />
              Upcoming sessions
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
          ) : upcomingSessions.length === 0 ? (
            <p className="py-8 text-center text-sm text-[var(--ink-muted)]">
              No upcoming sessions scheduled yet.
            </p>
          ) : (
            <div className="space-y-3">
              {upcomingSessions.map((s) => (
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
              Top matches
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
              No matches yet. Add a teach and a learn skill to see options here.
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

      {/* Pending Swap Requests */}
      {!loading && pendingSwaps.length > 0 && (
        <Card className="p-5" accent="var(--ochre)">
          <h2 className="font-display text-lg font-bold text-[var(--ink-primary)] mb-4">
            Pending swap requests ({pendingSwaps.length})
          </h2>
          <div className="space-y-3">
            {pendingSwaps.map((r) => {
              const partnerUsername = r.receiverId === user?.id ? r.senderUsername : r.receiverUsername;
              return (
                <div
                  key={r.id}
                  className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl p-3.5"
                  style={{ backgroundColor: 'var(--surface-canvas)', border: '1px solid var(--line)' }}
                >
                  <div>
                    <p className="text-sm font-semibold text-[var(--ink-primary)]">
                      <Link to={`/passport/${partnerUsername}`} className="hover:underline" style={{ color: 'var(--cobalt)' }}>
                        @{r.senderUsername}
                      </Link>{' '}
                      offered {r.offeredSkillName} for {r.requestedSkillName}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--ink-muted)]">“{r.message}”</p>
                  </div>
                  {r.receiverId === user?.id ? (
                    <div className="flex gap-2">
                      <Button size="sm" disabled={busyId === r.id} onClick={() => respondSwap(r.id, 'accept')}>
                        Accept
                      </Button>
                      <Button size="sm" variant="secondary" disabled={busyId === r.id} onClick={() => respondSwap(r.id, 'reject')}>
                        Reject
                      </Button>
                    </div>
                  ) : (
                    <Badge color="ochre">Waiting for reply</Badge>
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
