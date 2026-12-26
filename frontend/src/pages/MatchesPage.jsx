import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, Users, Check, X, Clock } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { Alert, Badge, Button, Card, EmptyState, Skeleton, statusColor } from '../components/Ui';

export default function MatchesPage() {
  usePageTitle('Matches & circles');
  const { user } = useAuth();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [matches, setMatches] = useState({ directMatches: [], circleMatches: [] });
  const [circles, setCircles] = useState([]);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState('');

  const load = async () => {
    setErr('');
    try {
      const [m, c] = await Promise.all([api.get('/matches'), api.get('/circles/my')]);
      setMatches(m);
      setCircles(c);
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const sendDirectSwap = async (m, idx) => {
    setBusy(`d-${idx}`);
    try {
      await api.post('/swap-requests', {
        receiverId: m.partnerId,
        offeredSkillId: m.youTeach.skillId,
        requestedSkillId: m.theyTeach.skillId,
        message: `Hi @${m.partnerUsername}, let's swap ${m.youTeach.skillDisplayName} for ${m.theyTeach.skillDisplayName}.`,
      });
      toast.success(`Swap request sent to @${m.partnerUsername}.`);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy('');
    }
  };

  const proposeCircle = async (c, idx) => {
    setBusy(`c-${idx}`);
    try {
      await api.post('/circles', {
        legs: c.legs.map((l) => ({
          teacherId: l.fromUserId,
          learnerId: l.toUserId,
          teachSkillId: l.skillId,
        })),
      });
      toast.success('Circle proposed. It activates once all three accept.');
      await load();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy('');
    }
  };

  const respondCircle = async (id, action) => {
    setBusy(`r-${id}`);
    try {
      await api.put(`/circles/${id}/${action}`);
      toast.success(action === 'accept' ? 'Accepted circle.' : 'Circle declined.');
      await load();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-[var(--ink-primary)]">Matches &amp; circles</h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          Direct 1-on-1 swaps appear first, followed by 3-person circles. Both have zero fee.
        </p>
      </div>

      {err && <Alert type="error">{err}</Alert>}

      {/* Direct Swaps */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 font-display text-xl font-bold text-[var(--ink-primary)]">
          <RefreshCw className="h-4 w-4" style={{ color: 'var(--sage)' }} />
          Direct swaps ({matches.directMatches.length})
        </h2>

        {loading ? (
          <div className="grid gap-4 md:grid-cols-2">
            <Skeleton className="h-36 w-full" />
            <Skeleton className="h-36 w-full" />
          </div>
        ) : matches.directMatches.length === 0 ? (
          <EmptyState
            icon={RefreshCw}
            title="No direct swaps right now"
            description="Check the 3-person circles below or add more skills you want to learn."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {matches.directMatches.map((m, idx) => (
              <Card key={idx} className="p-5 space-y-4" accent="var(--sage)">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <Link
                      to={`/passport/${m.partnerUsername}`}
                      className="font-display text-lg font-bold text-[var(--ink-primary)] hover:underline"
                    >
                      {m.partnerDisplayName}
                    </Link>
                    <p className="text-xs text-[var(--ink-muted)]">@{m.partnerUsername}</p>
                  </div>
                  <Badge color="sage">0 fee</Badge>
                </div>
                <div
                  className="rounded-xl p-3.5 text-sm space-y-1.5"
                  style={{ backgroundColor: 'var(--surface-canvas)', border: '1px solid var(--line)' }}
                >
                  <p>You teach <strong>{m.youTeach.skillDisplayName}</strong></p>
                  <p>You learn <strong>{m.theyTeach.skillDisplayName}</strong></p>
                </div>
                <Button size="sm" disabled={busy === `d-${idx}`} onClick={() => sendDirectSwap(m, idx)}>
                  {busy === `d-${idx}` ? 'Sending...' : 'Send swap request'}
                </Button>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* 3-Person Circles */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 font-display text-xl font-bold text-[var(--ink-primary)]">
          <Users className="h-4 w-4" style={{ color: 'var(--plum)' }} />
          3-person circle matches ({matches.circleMatches.length})
        </h2>

        {loading ? (
          <Skeleton className="h-44 w-full" />
        ) : matches.circleMatches.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No 3-person circles yet"
            description="As more peers add overlapping teach and learn skills, closed learning loops appear automatically here."
          />
        ) : (
          <div className="grid gap-4">
            {matches.circleMatches.map((c, idx) => (
              <Card key={idx} className="p-5 space-y-4" accent="var(--plum)">
                <div className="grid gap-2 md:grid-cols-3">
                  {c.legs.map((leg, i) => (
                    <div
                      key={i}
                      className="rounded-xl p-3.5 text-sm space-y-1"
                      style={{ backgroundColor: 'var(--surface-canvas)', border: '1px solid var(--line)' }}
                    >
                      <span className="text-xs font-semibold" style={{ color: 'var(--plum)' }}>
                        Leg {i + 1}
                      </span>
                      <p className="font-semibold text-[var(--ink-primary)]">
                        <Link to={`/passport/${leg.fromUsername}`} className="hover:underline">@{leg.fromUsername}</Link>
                        {' '}teaches {leg.skillDisplayName}
                      </p>
                      <p className="text-xs text-[var(--ink-muted)]">to @{leg.toUsername}</p>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge color="sage">0 fee. Activates when all 3 accept.</Badge>
                  <Button size="sm" disabled={busy === `c-${idx}`} onClick={() => proposeCircle(c, idx)}>
                    {busy === `c-${idx}` ? 'Proposing...' : 'Propose circle'}
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* My Circles */}
      <section className="space-y-3">
        <h2 className="font-display text-xl font-bold text-[var(--ink-primary)]">
          My circles ({circles.length})
        </h2>

        {loading ? (
          <Skeleton className="h-32 w-full" />
        ) : circles.length === 0 ? (
          <p className="text-sm text-[var(--ink-muted)]">You have not proposed or joined a circle yet.</p>
        ) : (
          <div className="grid gap-4">
            {circles.map((circle) => {
              const myMember = circle.members.find((m) => m.userId === user?.id);
              const canRespond = circle.status === 'PROPOSED' && myMember?.status === 'PENDING';
              return (
                <Card key={circle.id} className="p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-lg font-bold text-[var(--ink-primary)]">
                        Circle #{circle.id}
                      </h3>
                      <p className="text-xs text-[var(--ink-muted)]">
                        Proposed by @{circle.createdByUsername}
                        {circle.status === 'PROPOSED' && circle.expiresAt && (
                          <span className="ml-2 inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" /> Expires {new Date(circle.expiresAt).toLocaleString()}
                          </span>
                        )}
                      </p>
                    </div>
                    <Badge color={statusColor(circle.status)}>{circle.status}</Badge>
                  </div>

                  <div className="grid gap-2.5 md:grid-cols-3">
                    {circle.members.map((m) => (
                      <div
                        key={m.userId}
                        className="rounded-xl p-3 text-xs space-y-1"
                        style={{ backgroundColor: 'var(--surface-canvas)', border: '1px solid var(--line)' }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <Link to={`/passport/${m.username}`} className="font-bold text-[var(--ink-primary)] hover:underline">
                            @{m.username}
                          </Link>
                          <Badge color={statusColor(m.status)}>{m.status}</Badge>
                        </div>
                        <p className="text-[var(--ink-muted)]">
                          Teaches <strong>{m.teachSkillName}</strong> to @{m.teachesUsername}
                        </p>
                      </div>
                    ))}
                  </div>

                  {canRespond && (
                    <div className="flex gap-2">
                      <Button size="sm" disabled={busy === `r-${circle.id}`} onClick={() => respondCircle(circle.id, 'accept')}>
                        <Check className="h-3.5 w-3.5" /> Accept circle
                      </Button>
                      <Button size="sm" variant="secondary" disabled={busy === `r-${circle.id}`} onClick={() => respondCircle(circle.id, 'decline')}>
                        <X className="h-3.5 w-3.5" /> Decline
                      </Button>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
