import { Link } from 'react-router-dom';
import {
  ArrowLeftRight,
  RefreshCw,
  ShieldCheck,
  Award,
  Sun,
  Moon,
  ArrowRight,
  Users,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

export default function LandingPage() {
  const { dark, toggleTheme } = useTheme();
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 dark:bg-[#0c0d10] dark:text-stone-100">
      {/* Top nav */}
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white dark:bg-emerald-500 dark:text-stone-950">
            <ArrowLeftRight className="h-5 w-5" />
          </div>
          <span className="text-lg font-extrabold tracking-tight">SkillSwap</span>
        </Link>

        <div className="flex items-center gap-2">
          <button
            onClick={toggleTheme}
            className="rounded-xl p-2 text-stone-600 hover:bg-stone-200/70 dark:text-stone-400 dark:hover:bg-white/10 cursor-pointer"
          >
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <Link
            to="/passport/alice"
            className="hidden sm:inline-flex rounded-xl px-3.5 py-2 text-sm font-medium text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white"
          >
            Sample Passport
          </Link>
          <Link
            to={user ? '/dashboard' : '/auth'}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500 dark:bg-emerald-500 dark:text-stone-950 dark:hover:bg-emerald-400"
          >
            {user ? 'Open Dashboard' : 'Get Started'}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-6 pt-14 pb-20 lg:pt-20">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            Open peer learning · 3 free credits on signup
          </span>
          <h1 className="mt-6 text-4xl font-extrabold tracking-tight sm:text-6xl leading-[1.08]">
            Trade what you know.
            <br />
            <span className="text-emerald-600 dark:text-emerald-400">Learn what you need.</span>
          </h1>
          <p className="mt-5 text-lg text-stone-600 dark:text-stone-400 leading-relaxed max-w-2xl">
            Swap skills directly 1-on-1 or join automatic 3-person learning circles
            (A teaches B, B teaches C, C teaches A). Every session is protected by fair
            credit escrow, clear goals, and verified peer reviews.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/auth?mode=register"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white hover:bg-emerald-500 dark:bg-emerald-500 dark:text-stone-950 dark:hover:bg-emerald-400"
            >
              Start learning free <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/auth"
              className="inline-flex items-center gap-2 rounded-xl border border-stone-300 bg-white px-6 py-3 text-sm font-semibold text-stone-800 hover:bg-stone-100 dark:border-white/15 dark:bg-white/5 dark:text-stone-100 dark:hover:bg-white/10"
            >
              Try demo accounts
            </Link>
          </div>
        </div>

        {/* Original circle visual */}
        <div className="mt-16 grid gap-5 md:grid-cols-3">
          <div className="rounded-2xl border border-stone-200 bg-white p-6 dark:border-white/10 dark:bg-[#14161c]">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <RefreshCw className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-lg font-bold">Swaps &amp; 3-Person Circles</h3>
            <p className="mt-2 text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
              We match direct swaps first, then find 3-way cycles so you never get stuck
              without a partner. A circle activates only when all three accept.
            </p>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-6 dark:border-white/10 dark:bg-[#14161c]">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-lg font-bold">Protected Credit Escrow</h3>
            <p className="mt-2 text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
              Swaps &amp; circles have zero fee. Every session locks a 1-credit deposit per
              person, with an immutable ledger, 12h free cancel, and dispute review.
            </p>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-6 dark:border-white/10 dark:bg-[#14161c]">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400">
              <Award className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-lg font-bold">Public Skills Passport</h3>
            <p className="mt-2 text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
              Showcase verified skills, GitHub or certificate proof links, teaching counts,
              and honest peer ratings on one shareable profile link.
            </p>
          </div>
        </div>

        {/* How credits work strip */}
        <div className="mt-10 rounded-2xl border border-stone-200 bg-white p-6 dark:border-white/10 dark:bg-[#14161c] flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <Users className="h-5 w-5 text-emerald-500 shrink-0" />
            <p className="text-sm text-stone-700 dark:text-stone-300">
              <strong className="text-stone-900 dark:text-white">How credits work:</strong>{' '}
              +3 after verifying email · 0 fee for swaps/circles · +2 bonus every 5 different
              learners taught.
            </p>
          </div>
          <Link
            to="/auth?mode=register"
            className="text-sm font-semibold text-emerald-600 hover:underline dark:text-emerald-400 shrink-0"
          >
            Create your passport →
          </Link>
        </div>
      </section>
    </div>
  );
}
