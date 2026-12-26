import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Compass,
  LayoutDashboard,
  RefreshCw,
  CalendarClock,
  GraduationCap,
  Bell,
  Wallet,
  UserCircle,
  ShieldAlert,
  Sun,
  Moon,
  LogOut,
  Menu,
  X,
  ArrowLeftRight,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import Footer from './Footer';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/skills', label: 'Explore skills', icon: Compass },
  { to: '/matches', label: 'Matches & circles', icon: RefreshCw },
  { to: '/sessions', label: 'Sessions', icon: CalendarClock },
  { to: '/group-classes', label: 'Group classes', icon: GraduationCap },
  { to: '/notifications', label: 'Notifications', icon: Bell, badgeKey: 'unread' },
  { to: '/wallet', label: 'Wallet', icon: Wallet },
  { to: '/profile', label: 'Profile & passport', icon: UserCircle },
];

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const { dark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let active = true;
    const fetchUnread = async () => {
      try {
        const res = await api.get('/notifications/my');
        if (active) setUnreadCount(res?.unreadCount || 0);
      } catch {
        // Non-blocking in shell chrome
      }
    };
    fetchUnread();
    const timer = setInterval(fetchUnread, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const renderLinks = (
    <nav className="space-y-1">
      {NAV_ITEMS.map(({ to, label, icon: Icon, badgeKey }) => (
        <NavLink
          key={to}
          to={to}
          onClick={() => setMobileOpen(false)}
          className={({ isActive }) =>
            `flex min-h-[42px] items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
              isActive ? 'font-semibold' : 'hover:bg-[var(--surface-subtle)]'
            }`
          }
          style={({ isActive }) =>
            isActive
              ? { backgroundColor: 'var(--cobalt-soft)', color: 'var(--cobalt)' }
              : { color: 'var(--ink-muted)' }
          }
        >
          <Icon className="h-4 w-4 shrink-0" />
          <span className="flex-1 truncate">{label}</span>
          {badgeKey === 'unread' && unreadCount > 0 && (
            <span
              className="tabular-nums rounded-full px-2 py-0.5 text-[11px] font-bold"
              style={{ backgroundColor: 'var(--ochre)', color: '#FFFFFF' }}
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </NavLink>
      ))}
      {user?.role === 'ADMIN' && (
        <NavLink
          to="/admin/disputes"
          onClick={() => setMobileOpen(false)}
          className={({ isActive }) =>
            `mt-2 flex min-h-[42px] items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
              isActive ? 'font-semibold' : 'hover:bg-[var(--brick-soft)]'
            }`
          }
          style={({ isActive }) =>
            isActive
              ? { backgroundColor: 'var(--brick-soft)', color: 'var(--brick)' }
              : { color: 'var(--brick)' }
          }
        >
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>Admin moderation</span>
        </NavLink>
      )}
    </nav>
  );

  return (
    <div className="min-h-screen flex" style={{ backgroundColor: 'var(--surface-canvas)' }}>
      {/* Desktop sidebar */}
      <aside
        className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 p-5"
        style={{ backgroundColor: 'var(--surface-elevated)', borderRight: '1px solid var(--line)' }}
      >
        <Link to="/dashboard" className="flex items-center gap-2.5 px-1">
          <div
            className="flex h-9 w-9 items-center justify-center rounded-xl"
            style={{ backgroundColor: 'var(--cobalt)', color: 'var(--cobalt-ink)' }}
          >
            <ArrowLeftRight className="h-4 w-4" />
          </div>
          <div>
            <p className="font-display text-base font-extrabold leading-none text-[var(--ink-primary)]">
              SkillSwap
            </p>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">Peer passbook</p>
          </div>
        </Link>

        <div className="mt-7 flex-1 overflow-y-auto">{renderLinks}</div>

        <div className="mt-5 space-y-3 pt-4" style={{ borderTop: '1px solid var(--line)' }}>
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2.5 min-w-0">
              {user?.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.username}
                  className="h-8 w-8 rounded-full object-cover shrink-0"
                  style={{ border: '1px solid var(--line)' }}
                />
              ) : (
                <div
                  className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold shrink-0"
                  style={{ backgroundColor: 'var(--surface-subtle)', color: 'var(--cobalt)' }}
                >
                  {(user?.displayName || user?.username || 'U').charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[var(--ink-primary)]">
                  {user?.displayName || user?.username}
                </p>
                <p className="truncate text-xs text-[var(--ink-muted)]">@{user?.username}</p>
              </div>
            </div>
            <button
              onClick={toggleTheme}
              aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="rounded-lg p-2 text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] cursor-pointer shrink-0"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
          <button
            onClick={handleLogout}
            className="flex min-h-[38px] w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)] cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header
        className="fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between px-4 lg:hidden"
        style={{ backgroundColor: 'var(--surface-elevated)', borderBottom: '1px solid var(--line)' }}
      >
        <Link to="/dashboard" className="flex items-center gap-2 font-display font-extrabold text-[var(--ink-primary)]">
          <span
            className="flex h-7 w-7 items-center justify-center rounded-lg"
            style={{ backgroundColor: 'var(--cobalt)', color: 'var(--cobalt-ink)' }}
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
          </span>
          SkillSwap
        </Link>
        <div className="flex items-center gap-1">
          <button
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="rounded-lg p-2 text-[var(--ink-muted)]"
          >
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle menu"
            className="rounded-lg p-2 text-[var(--ink-primary)]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <div
            className="fixed inset-y-0 left-0 flex w-72 flex-col p-5 shadow-2xl"
            style={{ backgroundColor: 'var(--surface-elevated)', borderRight: '1px solid var(--line)' }}
          >
            <div className="mb-6 flex items-center justify-between">
              <span className="font-display text-lg font-extrabold text-[var(--ink-primary)]">SkillSwap</span>
              <button onClick={() => setMobileOpen(false)} className="p-1 text-[var(--ink-muted)]">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{renderLinks}</div>
            <button
              onClick={handleLogout}
              className="mt-4 flex min-h-[42px] items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[var(--ink-muted)]"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </div>
        </div>
      )}

      {/* Main content */}
      <main className="flex flex-1 flex-col lg:pl-64 pt-14 lg:pt-0 min-w-0">
        <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </div>
        <Footer />
      </main>
    </div>
  );
}
