import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftRight, Sun, Moon, RefreshCw } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { warmUpServer } from '../api/client';
import Footer from '../components/Footer';
import { Button } from '../components/Ui';

const TOPICS = [
  { name: 'Programming', examples: 'Java, Spring Boot, Python, React, SQL' },
  { name: 'Design', examples: 'UI/UX, Figma, layouts, typography' },
  { name: 'Languages', examples: 'Spanish, Japanese, English practice' },
  { name: 'Music & Arts', examples: 'Guitar, piano, drawing, photography' },
  { name: 'Data', examples: 'Analytics, pandas, charts, Excel' },
  { name: 'Career', examples: 'Resume reviews, public speaking, mock interviews' },
];

export default function LandingPage() {
  usePageTitle('');
  const { dark, toggleTheme } = useTheme();
  const { user } = useAuth();
  const [previewMode, setPreviewMode] = useState('direct');

  useEffect(() => {
    warmUpServer();
  }, []);

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--surface-canvas)', color: 'var(--ink-primary)' }}>
      {/* Header */}
      <header style={{ borderBottom: '1px solid var(--line)', backgroundColor: 'var(--surface-elevated)' }}>
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <span
              className="flex h-9 w-9 items-center justify-center rounded-xl"
              style={{ backgroundColor: 'var(--cobalt)', color: 'var(--cobalt-ink)' }}
            >
              <ArrowLeftRight className="h-4 w-4" />
            </span>
            <span className="font-display text-lg font-extrabold tracking-tight">SkillSwap</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[var(--ink-muted)]">
            <a href="#how-it-works" className="hover:text-[var(--ink-primary)] transition">How it works</a>
            <a href="#topics" className="hover:text-[var(--ink-primary)] transition">Topics</a>
            <a href="#credits" className="hover:text-[var(--ink-primary)] transition">Credits</a>
          </nav>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="flex h-9 w-9 items-center justify-center rounded-full transition hover:opacity-85 cursor-pointer"
              style={{ backgroundColor: 'var(--cobalt-soft)', color: 'var(--cobalt)' }}
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            {user ? (
              <Link to="/dashboard">
                <Button size="sm">Dashboard</Button>
              </Link>
            ) : (
              <>
                <Link to="/auth">
                  <Button size="sm" variant="ghost">Sign in</Button>
                </Link>
                <Link to="/auth?mode=register">
                  <Button size="sm">Register</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main section */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-12 pb-16 lg:pt-20 lg:pb-24">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6 space-y-5">
            <h1 className="font-display text-4xl font-extrabold leading-[1.08] sm:text-5xl">
              Swap skills with other people.
            </h1>

            <p className="max-w-lg text-base leading-relaxed text-[var(--ink-muted)]">
              List what you can teach and what you want to learn. Match 1-on-1 or in a 3-person circle,
              book a session with clear goals, and review each other after. New verified accounts start with 3 credits.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {user ? (
                <>
                  <Link to="/dashboard">
                    <Button size="lg">Go to dashboard</Button>
                  </Link>
                  <Link to="/skills">
                    <Button size="lg" variant="secondary">Browse skills</Button>
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/auth">
                    <Button size="lg">Sign in</Button>
                  </Link>
                  <Link to="/auth?mode=register">
                    <Button size="lg" variant="secondary">Register</Button>
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* Swap / circle diagram */}
          <div className="lg:col-span-6">
            <div className="passbook-card rounded-2xl p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4" style={{ borderBottom: '1px solid var(--line)' }}>
                <div
                  className="inline-flex rounded-full p-1"
                  style={{ backgroundColor: 'var(--surface-subtle)' }}
                >
                  <button
                    type="button"
                    onClick={() => setPreviewMode('direct')}
                    className="rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer"
                    style={
                      previewMode === 'direct'
                        ? { backgroundColor: 'var(--surface-elevated)', color: 'var(--ink-primary)', boxShadow: 'var(--shadow-card)' }
                        : { color: 'var(--ink-muted)' }
                    }
                  >
                    Direct swap
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode('circle')}
                    className="rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer"
                    style={
                      previewMode === 'circle'
                        ? { backgroundColor: 'var(--surface-elevated)', color: 'var(--ink-primary)', boxShadow: 'var(--shadow-card)' }
                        : { color: 'var(--ink-muted)' }
                    }
                  >
                    3-person circle
                  </button>
                </div>
                <span className="text-xs font-semibold" style={{ color: 'var(--sage)' }}>No fee</span>
              </div>

              {previewMode === 'circle' ? (
                <div className="space-y-3">
                  <svg viewBox="0 0 360 220" className="w-full h-auto" role="img" aria-label="Three-person circle example">
                    <defs>
                      <marker id="arrow-cobalt" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                        <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--cobalt)" />
                      </marker>
                    </defs>
                    <path d="M 205 46 Q 290 70 292 142" fill="none" stroke="var(--cobalt)" strokeWidth="2.2" markerEnd="url(#arrow-cobalt)" />
                    <path d="M 244 172 Q 180 202 116 172" fill="none" stroke="var(--cobalt)" strokeWidth="2.2" markerEnd="url(#arrow-cobalt)" />
                    <path d="M 68 142 Q 70 70 155 46" fill="none" stroke="var(--cobalt)" strokeWidth="2.2" markerEnd="url(#arrow-cobalt)" />

                    <text x="292" y="96" fontSize="11" fontWeight="600" textAnchor="middle" fill="var(--ink-muted)">Java</text>
                    <text x="180" y="206" fontSize="11" fontWeight="600" textAnchor="middle" fill="var(--ink-muted)">Python</text>
                    <text x="68" y="96" fontSize="11" fontWeight="600" textAnchor="middle" fill="var(--ink-muted)">UI/UX</text>

                    <rect x="116" y="16" width="128" height="44" rx="12" fill="var(--surface-subtle)" stroke="var(--line-strong)" />
                    <text x="180" y="36" fontSize="12" fontWeight="700" textAnchor="middle" fill="var(--ink-primary)">Person A</text>
                    <text x="180" y="51" fontSize="10" textAnchor="middle" fill="var(--ink-muted)">teaches Java</text>

                    <rect x="224" y="144" width="124" height="44" rx="12" fill="var(--surface-subtle)" stroke="var(--line-strong)" />
                    <text x="286" y="164" fontSize="12" fontWeight="700" textAnchor="middle" fill="var(--ink-primary)">Person B</text>
                    <text x="286" y="179" fontSize="10" textAnchor="middle" fill="var(--ink-muted)">teaches Python</text>

                    <rect x="12" y="144" width="124" height="44" rx="12" fill="var(--surface-subtle)" stroke="var(--line-strong)" />
                    <text x="74" y="164" fontSize="12" fontWeight="700" textAnchor="middle" fill="var(--ink-primary)">Person C</text>
                    <text x="74" y="179" fontSize="10" textAnchor="middle" fill="var(--ink-muted)">teaches UI/UX</text>
                  </svg>
                  <p className="text-center text-xs text-[var(--ink-muted)]">
                    A circle only starts after all 3 people accept.
                  </p>
                </div>
              ) : (
                <div className="space-y-4 py-6">
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="w-full sm:w-44 rounded-xl p-4 text-center" style={{ backgroundColor: 'var(--surface-subtle)', border: '1px solid var(--line)' }}>
                      <p className="font-bold text-sm">You</p>
                      <p className="text-xs text-[var(--ink-muted)] mt-0.5">Teach Java &amp; React</p>
                    </div>
                    <div className="flex flex-col items-center gap-1" style={{ color: 'var(--cobalt)' }}>
                      <RefreshCw className="h-6 w-6" />
                      <span className="text-xs font-semibold">Swap</span>
                    </div>
                    <div className="w-full sm:w-44 rounded-xl p-4 text-center" style={{ backgroundColor: 'var(--surface-subtle)', border: '1px solid var(--line)' }}>
                      <p className="font-bold text-sm">Partner</p>
                      <p className="text-xs text-[var(--ink-muted)] mt-0.5">Teaches UI/UX design</p>
                    </div>
                  </div>
                  <p className="text-center text-xs text-[var(--ink-muted)]">
                    Direct matches show up before 3-person circles.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Topics */}
      <section id="topics" style={{ borderTop: '1px solid var(--line)', backgroundColor: 'var(--surface-elevated)' }}>
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-14">
          <h2 className="font-display text-2xl sm:text-3xl font-bold">
            What you can swap
          </h2>

          <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3" style={{ borderTop: '1px solid var(--line)' }}>
            {TOPICS.map((d) => (
              <div
                key={d.name}
                className="py-4 pr-6"
                style={{ borderBottom: '1px solid var(--line)' }}
              >
                <h3 className="font-bold text-base text-[var(--ink-primary)]">{d.name}</h3>
                <p className="mt-1 text-sm text-[var(--ink-muted)]">{d.examples}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="mx-auto max-w-6xl px-4 sm:px-6 py-14">
        <h2 className="font-display text-2xl sm:text-3xl font-bold">
          How it works
        </h2>

        <div className="mt-8 grid gap-8 md:grid-cols-3">
          {[
            {
              step: '1',
              title: 'Add your skills',
              body: 'Verify your email to get 3 credits. Add what you can teach (with optional links to your work) and what you want to learn.',
            },
            {
              step: '2',
              title: 'Match and book',
              body: 'Pick a direct swap or a 3-person circle. Every session needs a time, meeting link, and 2 or 3 goals.',
            },
            {
              step: '3',
              title: 'Confirm and review',
              body: 'When both sides confirm — or 48 hours pass with no issue — deposits are refunded and both people can leave a review.',
            },
          ].map((item) => (
            <div key={item.step} className="space-y-2">
              <span
                className="tabular-nums inline-flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold"
                style={{ backgroundColor: 'var(--cobalt-soft)', color: 'var(--cobalt)' }}
              >
                {item.step}
              </span>
              <h3 className="font-bold text-base text-[var(--ink-primary)]">{item.title}</h3>
              <p className="text-sm leading-relaxed text-[var(--ink-muted)]">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Credits rules */}
      <section id="credits" style={{ borderTop: '1px solid var(--line)', backgroundColor: 'var(--surface-subtle)' }}>
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12">
          <div className="grid gap-8 md:grid-cols-3">
            <div>
              <h3 className="font-bold text-sm">1-credit deposit</h3>
              <p className="mt-1 text-sm text-[var(--ink-muted)]">
                Both people lock 1 credit per session. Cancel 12+ hours before the start time to get it back.
              </p>
            </div>
            <div>
              <h3 className="font-bold text-sm">One-way sessions</h3>
              <p className="mt-1 text-sm text-[var(--ink-muted)]">
                Swaps and circles have no fee. One-way sessions cost 2 credits until you teach once, then 1 credit.
              </p>
            </div>
            <div>
              <h3 className="font-bold text-sm">Teaching bonus</h3>
              <p className="mt-1 text-sm text-[var(--ink-muted)]">
                You earn +2 bonus credits for every 5 different people you teach.
              </p>
            </div>
          </div>
        </div>
      </section>
      <Footer />
    </div>
  );
}
