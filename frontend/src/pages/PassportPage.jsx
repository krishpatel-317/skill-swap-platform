import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  BadgeCheck,
  Star,
  Globe,
  Clock,
  ExternalLink,
  ArrowLeftRight,
  Lock,
  Copy,
  Check,
  Sun,
  Moon,
} from 'lucide-react';
import { api } from '../api/client';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { Badge, Button, Card, Skeleton } from '../components/Ui';

export default function PassportPage() {
  const { username } = useParams();
  usePageTitle(`@${username}`);
  const { dark, toggleTheme } = useTheme();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [passport, setPassport] = useState(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError('');
    setPassport(null);
    api.get(`/passport/${username}`)
      .then(setPassport)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [username]);

  const copyUrl = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    toast.success('Profile link copied.');
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--surface-canvas)', color: 'var(--ink-primary)' }}>
      <header style={{ borderBottom: '1px solid var(--line)', backgroundColor: 'var(--surface-elevated)' }}>
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2 font-display font-extrabold">
            <span
              className="flex h-8 w-8 items-center justify-center rounded-xl"
              style={{ backgroundColor: 'var(--cobalt)', color: 'var(--cobalt-ink)' }}
            >
              <ArrowLeftRight className="h-4 w-4" />
            </span>
            SkillSwap
          </Link>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="rounded-full p-2 transition hover:opacity-85 cursor-pointer"
              style={{ backgroundColor: 'var(--cobalt-soft)', color: 'var(--cobalt)' }}
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Button size="sm" variant="secondary" onClick={copyUrl}>
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Share'}
            </Button>
            <Link to="/auth">
              <Button size="sm">Join</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 sm:px-6 py-8 pb-16 space-y-6">
        {loading && (
          <Card className="p-8 space-y-4">
            <Skeleton className="h-20 w-20 rounded-2xl" />
            <Skeleton className="h-7 w-48" />
            <Skeleton className="h-12 w-full" />
          </Card>
        )}

        {!loading && error && (
          <Card className="p-10 text-center space-y-3">
            <Lock className="h-10 w-10 mx-auto text-[var(--ink-muted)]" />
            <h1 className="font-display text-2xl font-bold">Profile unavailable</h1>
            <p className="text-sm text-[var(--ink-muted)]">{error}</p>
          </Card>
        )}

        {!loading && passport && (
          <>
            <Card className="p-6 sm:p-8 passport-stamp">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                {passport.avatarUrl ? (
                  <img
                    src={passport.avatarUrl}
                    alt={passport.displayName}
                    className="h-20 w-20 rounded-2xl object-cover shrink-0"
                    style={{ border: '1px solid var(--line)' }}
                  />
                ) : (
                  <div
                    className="flex h-20 w-20 items-center justify-center rounded-2xl font-display text-3xl font-extrabold shrink-0"
                    style={{ backgroundColor: 'var(--cobalt-soft)', color: 'var(--cobalt)' }}
                  >
                    {(passport.displayName || passport.username).charAt(0).toUpperCase()}
                  </div>
                )}

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="font-display text-3xl font-bold">{passport.displayName}</h1>
                    {passport.emailVerified && (
                      <Badge color="sage">
                        <BadgeCheck className="h-3.5 w-3.5" /> Verified
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-[var(--ink-muted)]">@{passport.username}</p>
                  {passport.bio && (
                    <p className="mt-2 text-sm leading-relaxed text-[var(--ink-primary)] opacity-90">
                      {passport.bio}
                    </p>
                  )}
                  <div className="mt-3 flex flex-wrap gap-4 text-xs text-[var(--ink-muted)]">
                    {passport.timezone && (
                      <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {passport.timezone}</span>
                    )}
                    {passport.languages && (
                      <span className="flex items-center gap-1"><Globe className="h-3.5 w-3.5" /> {passport.languages}</span>
                    )}
                    {passport.memberSince && (
                      <span>Member since {new Date(passport.memberSince).toLocaleDateString()}</span>
                    )}
                  </div>
                </div>
              </div>

              <div
                className="mt-6 grid grid-cols-3 gap-4 pt-5 text-center"
                style={{ borderTop: '1px solid var(--line)' }}
              >
                <div>
                  <p className="font-display text-2xl font-bold tabular-nums flex items-center justify-center gap-1">
                    <Star className="h-5 w-5" style={{ color: 'var(--ochre)' }} />
                    {passport.reviewCount ? Number(passport.avgRating).toFixed(1) : 'New'}
                  </p>
                  <p className="text-xs text-[var(--ink-muted)]">{passport.reviewCount} reviews</p>
                </div>
                <div>
                  <p className="font-display text-2xl font-bold tabular-nums">{passport.completedTeachCount}</p>
                  <p className="text-xs text-[var(--ink-muted)]">Sessions taught</p>
                </div>
                <div>
                  <p className="font-display text-2xl font-bold tabular-nums">{passport.uniqueLearnersTaught}</p>
                  <p className="text-xs text-[var(--ink-muted)]">People taught</p>
                </div>
              </div>
            </Card>

            <section className="space-y-3">
              <h2 className="font-display text-xl font-bold">
                Skills taught ({passport.teachSkills.length})
              </h2>
              {passport.teachSkills.length === 0 ? (
                <p className="text-sm text-[var(--ink-muted)]">No teaching skills listed yet.</p>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {passport.teachSkills.map((s) => (
                    <Card key={s.id} className="p-5 space-y-3" accent="var(--sage)">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-display text-lg font-bold">{s.displayName}</h3>
                          {s.category && <span className="text-xs text-[var(--ink-muted)]">{s.category}</span>}
                        </div>
                        <Badge color="sage">{s.level}</Badge>
                      </div>
                      {s.description && <p className="text-sm text-[var(--ink-muted)]">{s.description}</p>}
                      {s.proofLinks.length > 0 && (
                        <div className="space-y-1.5 pt-2" style={{ borderTop: '1px solid var(--line)' }}>
                          {s.proofLinks.map((p) => (
                            <a
                              key={p.id}
                              href={p.url}
                              target="_blank"
                              rel="noreferrer"
                              className="flex items-center gap-1.5 text-xs font-semibold hover:underline"
                              style={{ color: 'var(--cobalt)' }}
                            >
                              {p.title} ({p.proofType}) <ExternalLink className="h-3 w-3" />
                            </a>
                          ))}
                        </div>
                      )}
                    </Card>
                  ))}
                </div>
              )}
            </section>

            {passport.learnSkills.length > 0 && (
              <section className="space-y-3">
                <h2 className="font-display text-xl font-bold">Currently learning</h2>
                <div className="flex flex-wrap gap-2">
                  {passport.learnSkills.map((s) => (
                    <Badge key={s.id} color="cobalt" className="px-3 py-1.5 text-xs">
                      {s.displayName}
                    </Badge>
                  ))}
                </div>
              </section>
            )}

            <section className="space-y-3">
              <h2 className="font-display text-xl font-bold">Recent peer reviews</h2>
              {passport.recentReviews.length === 0 ? (
                <p className="text-sm text-[var(--ink-muted)]">No reviews yet.</p>
              ) : (
                <div className="space-y-3">
                  {passport.recentReviews.map((r, i) => (
                    <Card key={i} className="p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold">@{r.reviewerUsername}</span>
                        <span className="text-xs font-bold tabular-nums" style={{ color: 'var(--ochre)' }}>
                          {'★'.repeat(r.rating)}
                        </span>
                      </div>
                      {r.comment && (
                        <p className="mt-1.5 text-sm text-[var(--ink-muted)]">{r.comment}</p>
                      )}
                    </Card>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
