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
} from 'lucide-react';
import { api } from '../api/client';
import { Badge, Card } from '../components/Ui';

export default function PassportPage() {
  const { username } = useParams();
  const [passport, setPassport] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setError('');
    setPassport(null);
    api.get(`/passport/${username}`)
      .then(setPassport)
      .catch((e) => setError(e.message));
  }, [username]);

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 dark:bg-[#0c0d10] dark:text-stone-100">
      <header className="mx-auto flex max-w-4xl items-center justify-between px-6 py-5">
        <Link to="/" className="flex items-center gap-2 font-extrabold tracking-tight">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-600 text-white dark:bg-emerald-500 dark:text-stone-950">
            <ArrowLeftRight className="h-4 w-4" />
          </div>
          SkillSwap Passport
        </Link>
        <Link to="/auth" className="text-sm font-semibold text-emerald-600 dark:text-emerald-400 hover:underline">
          Join SkillSwap →
        </Link>
      </header>

      <main className="mx-auto max-w-4xl px-6 pb-16 space-y-6">
        {error && (
          <Card className="p-10 text-center space-y-2">
            <Lock className="h-10 w-10 text-stone-400 mx-auto" />
            <h1 className="text-xl font-bold">Passport unavailable</h1>
            <p className="text-sm text-stone-500">{error}</p>
          </Card>
        )}

        {passport && (
          <>
            <Card className="p-6 sm:p-8">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-3xl font-extrabold shrink-0">
                  {(passport.displayName || passport.username).charAt(0).toUpperCase()}
                </div>
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-2xl font-extrabold">{passport.displayName}</h1>
                    {passport.emailVerified && (
                      <Badge color="emerald">
                        <BadgeCheck className="h-3.5 w-3.5" /> Verified
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-stone-500">@{passport.username}</p>
                  {passport.bio && (
                    <p className="mt-2 text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                      {passport.bio}
                    </p>
                  )}
                  <div className="mt-3 flex flex-wrap gap-4 text-xs text-stone-500">
                    {passport.timezone && (
                      <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {passport.timezone}</span>
                    )}
                    {passport.languages && (
                      <span className="flex items-center gap-1"><Globe className="h-3.5 w-3.5" /> {passport.languages}</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-3 gap-4 border-t border-stone-200 pt-5 dark:border-white/10 text-center">
                <div>
                  <p className="text-2xl font-extrabold flex items-center justify-center gap-1">
                    <Star className="h-5 w-5 text-amber-400" />
                    {passport.reviewCount ? Number(passport.avgRating).toFixed(1) : 'New'}
                  </p>
                  <p className="text-xs text-stone-500">{passport.reviewCount} reviews</p>
                </div>
                <div>
                  <p className="text-2xl font-extrabold">{passport.completedTeachCount}</p>
                  <p className="text-xs text-stone-500">Sessions taught</p>
                </div>
                <div>
                  <p className="text-2xl font-extrabold">{passport.uniqueLearnersTaught}</p>
                  <p className="text-xs text-stone-500">Unique learners</p>
                </div>
              </div>
            </Card>

            {/* Teach skills + proofs */}
            <section className="space-y-3">
              <h2 className="font-bold text-lg">Skills Taught ({passport.teachSkills.length})</h2>
              <div className="grid gap-4 md:grid-cols-2">
                {passport.teachSkills.map((s) => (
                  <Card key={s.id} className="p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-bold">{s.displayName}</h3>
                      <Badge color="emerald">{s.level}</Badge>
                    </div>
                    {s.description && <p className="text-sm text-stone-500">{s.description}</p>}
                    {s.proofLinks.length > 0 && (
                      <div className="space-y-1.5 pt-2 border-t border-stone-200 dark:border-white/10">
                        {s.proofLinks.map((p) => (
                          <a
                            key={p.id}
                            href={p.url}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
                          >
                            {p.title} ({p.proofType}) <ExternalLink className="h-3 w-3" />
                          </a>
                        ))}
                      </div>
                    )}
                  </Card>
                ))}
              </div>
            </section>

            {/* Learn skills */}
            {passport.learnSkills.length > 0 && (
              <section className="space-y-3">
                <h2 className="font-bold text-lg">Currently Learning</h2>
                <div className="flex flex-wrap gap-2">
                  {passport.learnSkills.map((s) => (
                    <Badge key={s.id} color="sky" className="px-3 py-1.5 text-xs">
                      {s.displayName}
                    </Badge>
                  ))}
                </div>
              </section>
            )}

            {/* Reviews */}
            {passport.recentReviews.length > 0 && (
              <section className="space-y-3">
                <h2 className="font-bold text-lg">Recent Peer Reviews</h2>
                <div className="space-y-3">
                  {passport.recentReviews.map((r, i) => (
                    <Card key={i} className="p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold">@{r.reviewerUsername}</span>
                        <span className="text-xs font-bold text-amber-500">{'★'.repeat(r.rating)}</span>
                      </div>
                      {r.comment && <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-300">{r.comment}</p>}
                    </Card>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
