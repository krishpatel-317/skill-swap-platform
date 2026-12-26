import { Link } from 'react-router-dom';
import { ArrowLeftRight } from 'lucide-react';

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer
      className="mt-12 text-xs text-[var(--ink-muted)]"
      style={{ borderTop: '1px solid var(--line)', backgroundColor: 'var(--surface-elevated)' }}
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <Link to="/" className="flex items-center gap-2 font-display font-bold text-sm text-[var(--ink-primary)] w-fit">
          <span
            className="flex h-6 w-6 items-center justify-center rounded-lg"
            style={{ backgroundColor: 'var(--cobalt)', color: 'var(--cobalt-ink)' }}
          >
            <ArrowLeftRight className="h-3 w-3" />
          </span>
          SkillSwap
        </Link>
        <nav className="flex flex-wrap items-center gap-5 font-medium">
          <Link to="/privacy" className="hover:text-[var(--ink-primary)] transition">Privacy</Link>
          <Link to="/terms" className="hover:text-[var(--ink-primary)] transition">Terms</Link>
          <Link to="/contact" className="hover:text-[var(--ink-primary)] transition">Contact</Link>
        </nav>
        <p>© {year} SkillSwap. Peer-to-peer learning.</p>
      </div>
    </footer>
  );
}
