import { Link } from 'react-router-dom';
import { ArrowLeftRight } from 'lucide-react';
import { usePageTitle } from '../hooks/usePageTitle';
import Footer from '../components/Footer';
import { Card } from '../components/Ui';

function LegalShell({ title, updated, children }) {
  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--surface-canvas)', color: 'var(--ink-primary)' }}>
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
          <Link to="/auth" className="text-sm font-semibold hover:underline" style={{ color: 'var(--cobalt)' }}>
            Sign in
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 sm:px-6 py-10">
        <Card className="p-6 sm:p-10 space-y-5">
          <div>
            <h1 className="font-display text-3xl font-bold">{title}</h1>
            {updated && <p className="mt-1 text-xs text-[var(--ink-muted)]">Last updated: {updated}</p>}
          </div>
          <div className="space-y-4 text-sm leading-relaxed text-[var(--ink-muted)]">
            {children}
          </div>
        </Card>
      </main>
      <Footer />
    </div>
  );
}

export function PrivacyPage() {
  usePageTitle('Privacy policy');
  return (
    <LegalShell title="Privacy policy" updated="December 2026">
      <section className="space-y-1.5">
        <h2 className="font-display text-lg font-bold text-[var(--ink-primary)]">What we store</h2>
        <p>When you create an account, we store your username, email address, securely hashed password, profile details, skills, session history, messages, reviews, and credit history.</p>
      </section>
      <section className="space-y-1.5">
        <h2 className="font-display text-lg font-bold text-[var(--ink-primary)]">What stays private</h2>
        <p>Your email address, password, credit balance, payment orders, swap requests, circles, sessions, and chat messages are never shown on your public Skills Passport. Swap requests, circles, sessions, and chats are visible only to their participants.</p>
      </section>
      <section className="space-y-1.5">
        <h2 className="font-display text-lg font-bold text-[var(--ink-primary)]">Public Skills Passport</h2>
        <p>When your Skills Passport is set to public, anyone with the link can view your display name, bio, avatar, timezone, languages, verified status, teaching skills with proof links, learning skills, session count, and reviews. You can switch it to private anytime from your profile.</p>
      </section>
      <section className="space-y-1.5">
        <h2 className="font-display text-lg font-bold text-[var(--ink-primary)]">Emails and payments</h2>
        <p>Email verification and password reset tokens are stored only as cryptographic hashes and expire automatically. Payments are processed in Razorpay test mode and verified on our server before credits are added.</p>
      </section>
    </LegalShell>
  );
}

export function TermsPage() {
  usePageTitle('Terms of service');
  return (
    <LegalShell title="Terms of service" updated="December 2026">
      <section className="space-y-1.5">
        <h2 className="font-display text-lg font-bold text-[var(--ink-primary)]">Respectful learning</h2>
        <p>SkillSwap is a peer-to-peer learning community. Keep sessions respectful, show up on time, agree on 2 to 3 clear goals, and only link proof of work that belongs to you.</p>
      </section>
      <section className="space-y-1.5">
        <h2 className="font-display text-lg font-bold text-[var(--ink-primary)]">Credits, deposits, and cancellations</h2>
        <p>New accounts receive 3 welcome credits once after verifying their email. Direct swaps and 3-person circles have no fee. One-way sessions cost 2 credits until you complete your first teaching session, then 1 credit. Each participant locks 1 deposit credit per session.</p>
        <p>Cancelling 12 or more hours before start refunds everything. Cancelling late or not showing up sends your deposit to the other participant while the session fee is refunded. Sessions automatically complete 48 hours after their scheduled end if no issue is reported.</p>
      </section>
      <section className="space-y-1.5">
        <h2 className="font-display text-lg font-bold text-[var(--ink-primary)]">Disputes</h2>
        <p>When either participant reports an issue, locked credits remain frozen until an administrator reviews the case and selects a resolution.</p>
      </section>
      <section className="space-y-1.5">
        <h2 className="font-display text-lg font-bold text-[var(--ink-primary)]">Test payments notice</h2>
        <p>Credit pack checkout currently runs in Razorpay test mode. No real money is charged.</p>
      </section>
    </LegalShell>
  );
}

export function ContactPage() {
  usePageTitle('Contact');
  const contactEmail = import.meta.env.VITE_CONTACT_EMAIL || '';
  return (
    <LegalShell title="Contact">
      <p>
        Need help with an account, session dispute, or bug report?
      </p>
      {contactEmail ? (
        <p className="text-[var(--ink-primary)] font-semibold">
          Email us at{' '}
          <a href={`mailto:${contactEmail}`} className="hover:underline" style={{ color: 'var(--cobalt)' }}>
            {contactEmail}
          </a>
        </p>
      ) : (
        <p>
          Configure <span className="font-mono text-xs">VITE_CONTACT_EMAIL</span> in your deployment environment variables to display your support email here.
        </p>
      )}
      <p>
        If your question is about an active session or no-show, open the session in your workspace and use <strong>Report issue</strong> so locked credits stay protected while an admin reviews it.
      </p>
    </LegalShell>
  );
}
