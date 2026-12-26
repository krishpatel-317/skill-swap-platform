import { useEffect, useState } from 'react';
import { ArrowRight, RefreshCw, Users, Check, X } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Alert, Badge, Button, Card, statusColor } from '../components/Ui';

export default function MatchesPage() {
  const { user } = useAuth();
  const [matches, setMatches] = useState({ directMatches: [], circleMatches: [] });
  const [circles, setCircles] = useState([]);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = async () => {
    try {
      const [m, c] = await Promise.all([api.get('/matches'), api.get('/circles/my')]);
      setMatches(m);
      setCircles(c);
    } catch (e) {
      setErr(e.message);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const sendDirectSwap = async (m) => {
    setErr('');
    setMsg('');
    try {
      await api.post('/swap-requests', {
        receiverId: m.partnerId,
        offeredSkillId: m.youTeach.skillId,
        requestedSkillId: m.theyTeach.skillId,
        message: `Hi @${m.partnerUsername}! Let's swap ${m.youTeach.skillDisplayName} for ${m.theyTeach.skillDisplayName}.`,
      });
      setMsg(`Swap request sent to @${m.partnerUsername}!`);
    } catch (e) {
      setErr(e.message);
    }
  };

  const proposeCircle = async (c) => {
    setErr('');
    setMsg('');
    try {
      await api.post('/circles', {
        legs: c.legs.map((l) => ({
          teacherId: l.fromUserId,
          learnerId: l.toUserId,
          teachSkillId: l.skillId,
        })),
      });
      setMsg('3-person circle proposed! It activates once all three accept.');
      await load();
    } catch (e) {
      setErr(e.message);
    }
  };

  const respondCircle = async (id, action) => {
    setErr('');
    setMsg('');
    try {
      await api.put(`/circles/${id}/${action}`);
      setMsg(action === 'accept' ? 'Accepted!' : 'Circle declined.');
      await load();
    } catch (e) {
      setErr(e.message);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-stone-900 dark:text-white">Matches &amp; Circles</h1>
        <p className="text-sm text-stone-500 dark:text-stone-400">
          Direct 1-on-1 swaps appear first, followed by 3-person learning circles (A → B → C → A).
        </p>
      </div>

      {msg && <Alert type="success">{msg}</Alert>}
      {err && <Alert type="error">{err}</Alert>}

      {/* 1. Direct Swaps */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 font-bold text-stone-900 dark:text-white">
          <RefreshCw className="h-4 w-4 text-emerald-500" />
          Direct Swaps ({matches.directMatches.length})
        </h2>
        {matches.directMatches.length === 0 ? (
          <Card className="p-6 text-sm text-stone-500">
            No direct 1-on-1 swaps yet — check 3-person circles below or add more skills!
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {matches.directMatches.map((m, idx) => (
              <Card key={idx} className="p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-stone-900 dark:text-white">{m.partnerDisplayName}</h3>
                    <p className="text-xs text-stone-500">@{m.partnerUsername}</p>
                  </div>
                  <Badge color="emerald">0 fee</Badge>
                </div>
                <div className="rounded-xl bg-stone-50 dark:bg-white/5 p-3 text-sm space-y-1.5">
                  <p>You teach <strong>{m.youTeach.skillDisplayName}</strong> → @{m.partnerUsername}</p>
                  <p>@{m.partnerUsername} teaches <strong>{m.theyTeach.skillDisplayName}</strong> → You</p>
                </div>
                <Button size="sm" onClick={() => sendDirectSwap(m)}>Send swap request</Button>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* 2. 3-Person Circles */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 font-bold text-stone-900 dark:text-white">
          <Users className="h-4 w-4 text-sky-500" />
          3-Person Circle Matches ({matches.circleMatches.length})
        </h2>
        {matches.circleMatches.length === 0 ? (
          <Card className="p-6 text-sm text-stone-500">
            No 3-person circles found yet. (Try logging in as <strong>alice</strong>, <strong>bob</strong>, or <strong>charlie</strong> to see one live!)
          </Card>
        ) : (
          <div className="grid gap-4">
            {matches.circleMatches.map((c, idx) => (
              <Card key={idx} className="p-5 space-y-4">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  {c.legs.map((leg, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <div className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 dark:border-white/10 dark:bg-white/5">
                        <span className="font-bold text-stone-900 dark:text-white">@{leg.fromUsername}</span>
                        <span className="mx-1.5 text-stone-400">teaches</span>
                        <span className="font-semibold text-emerald-600 dark:text-emerald-400">{leg.skillDisplayName}</span>
                        <span className="mx-1.5 text-stone-400">→</span>
                        <span className="font-bold text-stone-900 dark:text-white">@{leg.toUsername}</span>
                      </div>
                      {i < 2 && <ArrowRight className="h-4 w-4 text-stone-400 hidden sm:block" />}
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between">
                  <Badge color="sky">0 fee · Activates when all 3 accept</Badge>
                  <Button size="sm" onClick={() => proposeCircle(c)}>Propose this circle</Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* My Circles */}
      <section className="space-y-3">
        <h2 className="font-bold text-stone-900 dark:text-white">My Circles ({circles.length})</h2>
        {circles.length === 0 ? (
          <Card className="p-6 text-sm text-stone-500">You haven’t joined or proposed any circles yet.</Card>
        ) : (
          <div className="grid gap-4">
            {circles.map((circle) => {
              const myMember = circle.members.find((m) => m.userId === user?.id);
              const canRespond = circle.status === 'PROPOSED' && myMember?.status === 'PENDING';
              return (
                <Card key={circle.id} className="p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-stone-900 dark:text-white">Circle #{circle.id}</h3>
                      <p className="text-xs text-stone-500">
                        Proposed by @{circle.createdByUsername}
                      </p>
                    </div>
                    <Badge color={statusColor(circle.status)}>{circle.status}</Badge>
                  </div>

                  <div className="grid gap-2 md:grid-cols-3">
                    {circle.members.map((m) => (
                      <div
                        key={m.userId}
                        className="rounded-xl border border-stone-200 p-3 dark:border-white/10 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-stone-900 dark:text-white">@{m.username}</span>
                          <Badge color={statusColor(m.status)}>{m.status}</Badge>
                        </div>
                        <p className="text-stone-500">
                          Teaches <strong>{m.teachSkillName}</strong> → @{m.teachesUsername}
                        </p>
                      </div>
                    ))}
                  </div>

                  {canRespond && (
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => respondCircle(circle.id, 'accept')}>
                        <Check className="h-3.5 w-3.5" /> Accept circle
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => respondCircle(circle.id, 'decline')}>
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
