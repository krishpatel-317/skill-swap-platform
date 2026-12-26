import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Wallet,
  Lock,
  Star,
  Award,
  MailWarning,
  ArrowRight,
  CalendarClock,
  RefreshCw,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Alert, Badge, Button, Card, statusColor } from '../components/Ui';

export default function DashboardPage() {
  const { user, refreshUser } = useAuth();
  const [wallet, setWallet] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [swapRequests, setSwapRequests] = useState([]);
  const [matches, setMatches] = useState({ directMatches: [], circleMatches: [] });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = async () => {
    try {
      const [w, s, r, m] = await Promise.all([
        api.get('/wallet/me'),
        api.get('/sessions/my'),
        api.get('/swap-requests/my'),
        api.get('/matches'),
      ]);
      setWallet(w);
      setSessions(s);
      setSwapRequests(r);
      setMatches(m);
    } catch (e) {
      setErr(e.message);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const resendVerification = async () => {
    setErr('');
    setMsg('');
    try {
      await api.post('/auth/resend-verification');
      setMsg('Verification link logged to the backend console. Open that link to earn +3 credits!');
    } catch (e) {
      setErr(e.message);
    }
  };

  const acceptSwap = async (id) => {
    try {
      await api.put(`/swap-requests/${id}/accept`);
      await load();
    } catch (e) {
      setErr(e.message);
    }
  };

  const rejectSwap = async (id) => {
    try {
      await api.put(`/swap-requests/${id}/reject`);
      await load();
    } catch (e) {
      setErr(e.message);
    }
  };

  const upcomingSessions = sessions
    .filter((s) => s.status === 'REQUESTED' || s.status === 'ACCEPTED')
    .slice(0, 4);

  const pendingSwaps = swapRequests.filter((r) => r.status === 'PENDING');

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-stone-900 dark:text-white">
            Hi, {user?.displayName || user?.username}
          </h1>
          <p className="text-sm text-stone-500 dark:text-stone-400">
            Your upcoming sessions, matches, swap requests, and credit wallet.
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/skills">
            <Button variant="secondary" size="sm">Explore skills</Button>
          </Link>
          <Link to="/matches">
            <Button size="sm">Find matches</Button>
          </Link>
        </div>
      </div>

      {!user?.emailVerified && (
        <Alert type="warning">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <MailWarning className="h-4 w-4 shrink-0" />
              <span>Verify your email to unlock your <strong>+3 free signup credits</strong>.</span>
            </div>
            <Button size="sm" variant="secondary" onClick={resendVerification}>
              Resend link
            </Button>
          </div>
        </Alert>
      )}

      {msg && <Alert type="success">{msg}</Alert>}
      {err && <Alert type="error">{err}</Alert>}

      {/* Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-5">
          <div className="flex items-center justify-between text-stone-500 dark:text-stone-400 text-xs font-semibold">
            <span>Available Credits</span>
            <Wallet className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-stone-900 dark:text-white">
            {wallet?.availableCredits ?? '—'}
          </p>
          <Link to="/wallet" className="mt-1 inline-block text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline">
            Buy credits / view ledger →
          </Link>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between text-stone-500 dark:text-stone-400 text-xs font-semibold">
            <span>Locked in Escrow</span>
            <Lock className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-stone-900 dark:text-white">
            {wallet?.lockedCredits ?? '—'}
          </p>
          <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
            Refunded after session completes
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between text-stone-500 dark:text-stone-400 text-xs font-semibold">
            <span>Unique Learners Taught</span>
            <Award className="h-4 w-4 text-sky-500" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-stone-900 dark:text-white">
            {wallet?.uniqueLearnersTaught ?? 0}
          </p>
          <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
            {wallet ? `${wallet.nextMilestoneIn} more for +2 bonus credits` : ''}
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between text-stone-500 dark:text-stone-400 text-xs font-semibold">
            <span>Rating</span>
            <Star className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-stone-900 dark:text-white">
            {user?.reviewCount ? Number(user.avgRating).toFixed(1) : 'New'}
          </p>
          <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
            {user?.reviewCount ?? 0} reviews · {user?.completedTeachCount ?? 0} taught
          </p>
        </Card>
      </div>

      {/* Upcoming Sessions + Matches */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="flex items-center gap-2 font-bold text-stone-900 dark:text-white">
              <CalendarClock className="h-4 w-4 text-emerald-500" />
              Upcoming Sessions
            </h2>
            <Link to="/sessions" className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline">
              View all
            </Link>
          </div>
          {upcomingSessions.length === 0 ? (
            <p className="text-sm text-stone-500 dark:text-stone-400 py-6 text-center">
              No upcoming sessions yet. Explore skills to book one!
            </p>
          ) : (
            <div className="space-y-3">
              {upcomingSessions.map((s) => (
                <Link
                  key={s.id}
                  to="/sessions"
                  className="flex items-center justify-between rounded-xl border border-stone-200 p-3.5 hover:border-emerald-500/40 dark:border-white/10 transition"
                >
                  <div>
                    <p className="font-semibold text-sm text-stone-900 dark:text-white">
                      {s.skillName}
                    </p>
                    <p className="text-xs text-stone-500 dark:text-stone-400">
                      {s.teacherUsername} → {s.learnerUsername} · {new Date(s.scheduledAt).toLocaleString()}
                    </p>
                  </div>
                  <Badge color={statusColor(s.status)}>{s.status}</Badge>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="flex items-center gap-2 font-bold text-stone-900 dark:text-white">
              <RefreshCw className="h-4 w-4 text-sky-500" />
              Top Matches
            </h2>
            <Link to="/matches" className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline">
              See all
            </Link>
          </div>
          {matches.directMatches.length === 0 && matches.circleMatches.length === 0 ? (
            <p className="text-sm text-stone-500 dark:text-stone-400 py-6 text-center">
              Add at least one TEACH and one LEARN skill to get matched.
            </p>
          ) : (
            <div className="space-y-3">
              {matches.directMatches.slice(0, 2).map((m, idx) => (
                <div
                  key={`d-${idx}`}
                  className="flex items-center justify-between rounded-xl border border-stone-200 p-3.5 dark:border-white/10"
                >
                  <div className="text-sm">
                    <p className="font-semibold text-stone-900 dark:text-white">
                      Direct swap with @{m.partnerUsername}
                    </p>
                    <p className="text-xs text-stone-500 dark:text-stone-400">
                      You teach {m.youTeach.skillDisplayName} ↔ {m.theyTeach.skillDisplayName}
                    </p>
                  </div>
                  <Badge color="emerald">Direct</Badge>
                </div>
              ))}
              {matches.circleMatches.slice(0, 2).map((c, idx) => (
                <div
                  key={`c-${idx}`}
                  className="flex items-center justify-between rounded-xl border border-stone-200 p-3.5 dark:border-white/10"
                >
                  <div className="text-sm">
                    <p className="font-semibold text-stone-900 dark:text-white">
                      3-Person Circle
                    </p>
                    <p className="text-xs text-stone-500 dark:text-stone-400">
                      {c.legs.map((l) => `@${l.fromUsername}`).join(' → ')} → @{c.legs[0].fromUsername}
                    </p>
                  </div>
                  <Badge color="sky">Circle</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Pending Swap Requests */}
      {pendingSwaps.length > 0 && (
        <Card className="p-5">
          <h2 className="font-bold text-stone-900 dark:text-white mb-4">
            Pending Swap Requests ({pendingSwaps.length})
          </h2>
          <div className="space-y-3">
            {pendingSwaps.map((r) => (
              <div
                key={r.id}
                className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-stone-200 p-3.5 dark:border-white/10"
              >
                <div>
                  <p className="text-sm font-semibold text-stone-900 dark:text-white">
                    @{r.senderUsername} offered <span className="text-emerald-600 dark:text-emerald-400">{r.offeredSkillName}</span> for <span className="text-sky-600 dark:text-sky-400">{r.requestedSkillName}</span>
                  </p>
                  <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">“{r.message}”</p>
                </div>
                {r.receiverId === user?.id ? (
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => acceptSwap(r.id)}>Accept</Button>
                    <Button size="sm" variant="secondary" onClick={() => rejectSwap(r.id)}>Reject</Button>
                  </div>
                ) : (
                  <Badge color="amber">Awaiting reply</Badge>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
