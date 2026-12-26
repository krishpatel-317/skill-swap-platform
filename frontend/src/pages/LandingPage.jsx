import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftRight,
  Sun,
  Moon,
  ShieldCheck,
  Award,
  Clock,
  RefreshCw,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { usePageTitle } from '../hooks/usePageTitle';
import Footer from '../components/Footer';
import { Badge, Button } from '../components/Ui';

const DISCIPLINES = [
  { name: 'Programming', examples: 'Java, Spring Boot, Python, React, SQL' },
  { name: 'Design', examples: 'UI/UX, Figma, prototyping, typography' },
  { name: 'Languages', examples: 'Spanish, Japanese, English fluency' },
  { name: 'Music & Arts', examples: 'Guitar, piano, sketching, photography' },
  { name: 'Data', examples: 'Analytics, pandas, visualization, Excel' },
  { name: 'Career & Craft', examples: 'CV review, public speaking, mock interviews' },
];

export default function LandingPage() {
  usePageTitle('');
  const { dark, toggleTheme } = useTheme();
  const { user } = useAuth();
  const [previewMode, setPreviewMode] = useState('circle');

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--surface-canvas)', color: 'var(--ink-primary)' }}>
      {/* Clean top bar */}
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
            <a href="#disciplines" className="hover:text-[var(--ink-primary)] transition">Disciplines</a>
            <a href="#credits" className="hover:text-[var(--ink-primary)] transition">Credits &amp; safety</a>
          </nav>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] cursor-pointer"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            {user ? (
              <Link to="/dashboard">
                <Button size="sm">Open dashboard</Button>
              </Link>
            ) : (
              <>
                <Link to="/auth" className="hidden sm:inline-block">
                  <Button size="sm" variant="ghost">Sign in</Button>
                </Link>
                <Link to="/auth?mode=register">
                  <Button size="sm">Start free</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero with interactive swap / 3-person circle diagram */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-12 pb-16 lg:pt-20 lg:pb-24">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6 space-y-6">
            <Badge color="sage">Open peer learning. 3 credits after email verification.</Badge>

            <h1 className="font-display text-4xl font-extrabold leading-[1.06] sm:text-5xl lg:text-[56px]">
              Trade what you know. Learn what you need.
            </h1>

            <p className="max-w-xl text-base sm:text-lg leading-relaxed text-[var(--ink-muted)]">
              Pair up directly for a 1-on-1 swap, or let SkillSwap connect three people in a closed
              learning circle. Every session runs on shared goals, honest reviews, and escrow-protected deposits.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link to={user ? '/dashboard' : '/auth?mode=register'}>
                <Button size="lg">{user ? 'Go to my workspace' : 'Create your passport'}</Button>
              </Link>
              <Link to={user ? '/skills' : '/auth'}>
                <Button size="lg" variant="secondary">
                  {user ? 'Explore skills' : 'Sign in to browse'}
                </Button>
              </Link>
            </div>
          </div>

          {/* Signature interactive visual */}
          <div className="lg:col-span-6">
            <div className="passbook-card rounded-2xl p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4" style={{ borderBottom: '1px solid var(--line)' }}>
                <div
                  className="inline-flex rounded-lg p-1"
                  style={{ backgroundColor: 'var(--surface-subtle)' }}
                >
                  <button
                    type="button"
                    onClick={() => setPreviewMode('direct')}
                    className="rounded-md px-3 py-1.5 text-xs font-semibold transition cursor-pointer"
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
                    className="rounded-md px-3 py-1.5 text-xs font-semibold transition cursor-pointer"
                    style={
                      previewMode === 'circle'
                        ? { backgroundColor: 'var(--surface-elevated)', color: 'var(--ink-primary)', boxShadow: 'var(--shadow-card)' }
                        : { color: 'var(--ink-muted)' }
                    }
                  >
                    3-person circle
                  </button>
                </div>
                <Badge color="sage">0 credit fee</Badge>
              </div>

              {previewMode === 'circle' ? (
                <div className="space-y-3">
                  <svg viewBox="0 0 360 220" className="w-full h-auto" role="img" aria-label="Three-person learning circle diagram">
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
                    A circle activates only after all three members accept.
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
                      <span className="text-xs font-semibold">Mutual match</span>
                    </div>
                    <div className="w-full sm:w-44 rounded-xl p-4 text-center" style={{ backgroundColor: 'var(--surface-subtle)', border: '1px solid var(--line)' }}>
                      <p className="font-bold text-sm">Your partner</p>
                      <p className="text-xs text-[var(--ink-muted)] mt-0.5">Teaches UI/UX design</p>
                    </div>
                  </div>
                  <p className="text-center text-xs text-[var(--ink-muted)]">
                    Direct swaps always rank first in your matches feed.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Disciplines — editorial hairline grid (no heavy SaaS card soup) */}
      <section id="disciplines" style={{ borderTop: '1px solid var(--line)', backgroundColor: 'var(--surface-elevated)' }}>
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16">
          <div className="max-w-xl space-y-2">
            <h2 className="font-display text-2xl sm:text-3xl font-bold">
              Built for every kind of skill
            </h2>
            <p className="text-sm text-[var(--ink-muted)]">
              List what you can teach and what you want to learn. Matching pairs people automatically across disciplines.
            </p>
          </div>

          <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3" style={{ borderTop: '1px solid var(--line)' }}>
            {DISCIPLINES.map((d) => (
              <div
                key={d.name}
                className="py-5 pr-6"
                style={{ borderBottom: '1px solid var(--line)' }}
              >
                <h3 className="font-bold text-base text-[var(--ink-primary)]">{d.name}</h3>
                <p className="mt-1 text-sm text-[var(--ink-muted)]">{d.examples}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Actual 3-step sequence (numbering is meaningful here) */}
      <section id="how-it-works" className="mx-auto max-w-6xl px-4 sm:px-6 py-16">
        <h2 className="font-display text-2xl sm:text-3xl font-bold max-w-lg">
          From signup to first session in three steps
        </h2>

        <div className="mt-10 grid gap-8 md:grid-cols-3">
          {[
            {
              step: '1',
              title: 'List teach and learn skills',
              body: 'Verify your email to claim 3 welcome credits. Attach GitHub repos, portfolios, or certificates as proof.',
            },
            {
              step: '2',
              title: 'Accept a swap or circle',
              body: 'Direct swaps appear first, followed by 3-person circles. Set 2 to 3 concrete goals before every session.',
            },
            {
              step: '3',
              title: 'Build your Skills Passport',
              body: 'After confirmation or 48 hours without dispute, deposits refund and both people can leave one review.',
            },
          ].map((item) => (
            <div key={item.step} className="space-y-2.5">
              <span
                className="tabular-nums inline-flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold"
                style={{ backgroundColor: 'var(--cobalt-soft)', color: 'var(--cobalt)' }}
              >
                {item.step}
              </span>
              <h3 className="font-bold text-lg text-[var(--ink-primary)]">{item.title}</h3>
              <p className="text-sm leading-relaxed text-[var(--ink-muted)]">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Credits & Escrow Ledger Strip */}
      <section id="credits" style={{ borderTop: '1px solid var(--line)', backgroundColor: 'var(--surface-subtle)' }}>
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-14">
          <div className="grid gap-8 md:grid-cols-3">
            <div className="flex items-start gap-3">
              <ShieldCheck className="h-5 w-5 shrink-0 mt-0.5" style={{ color: 'var(--sage)' }} />
              <div>
                <h3 className="font-bold text-sm">Protected deposits</h3>
                <p className="mt-1 text-sm text-[var(--ink-muted)]">
                  Each participant locks 1 deposit credit. Cancel 12 or more hours early for a full refund.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="h-5 w-5 shrink-0 mt-0.5" style={{ color: 'var(--ochre)' }} />
              <div>
                <h3 className="font-bold text-sm">Fair one-way pricing</h3>
                <p className="mt-1 text-sm text-[var(--ink-muted)]">
                  Swaps and circles cost 0 fee. One-way sessions cost 2 credits until you teach once, then 1 credit.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Award className="h-5 w-5 shrink-0 mt-0.5" style={{ color: 'var(--cobalt)' }} />
              <div>
                <h3 className="font-bold text-sm">Earn by teaching</h3>
                <p className="mt-1 text-sm text-[var(--ink-muted)]">
                  Receive a +2 bonus for every 5 different learners you teach, tracked in your credit history.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 pt-6" style={{ borderTop: '1px solid var(--line-strong)' }}>
            <p className="text-xs text-[var(--ink-muted)]">
              SkillSwap — Open peer-to-peer learning platform.
            </p>
            <Link to={user ? '/dashboard' : '/auth?mode=register'}>
              <Button size="sm">{user ? 'Open dashboard' : 'Get started'}</Button>
            </Link>
          </div>
        </div>
      </section>
      <Footer />
    </div>
  );
}
