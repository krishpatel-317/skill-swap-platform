import { useState } from 'react';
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
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/skills', label: 'Explore Skills', icon: Compass },
  { to: '/matches', label: 'Matches & Circles', icon: RefreshCw },
  { to: '/sessions', label: 'Sessions', icon: CalendarClock },
  { to: '/group-classes', label: 'Group Classes', icon: GraduationCap },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/wallet', label: 'Wallet', icon: Wallet },
  { to: '/profile', label: 'Profile & Passport', icon: UserCircle },
];

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const { dark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const navLinks = (
    <nav className="space-y-1">
      {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          onClick={() => setMobileOpen(false)}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
              isActive
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'text-stone-600 hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-white/5 dark:hover:text-stone-200'
            }`
          }
        >
          <Icon className="h-4 w-4" />
          {label}
        </NavLink>
      ))}
      {user?.role === 'ADMIN' && (
        <NavLink
          to="/admin/disputes"
          onClick={() => setMobileOpen(false)}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
              isActive
                ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                : 'text-rose-600/80 hover:bg-rose-500/10 dark:text-rose-400'
            }`
          }
        >
          <ShieldAlert className="h-4 w-4" />
          Admin Disputes
        </NavLink>
      )}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-stone-50 dark:bg-[#0c0d10]">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-stone-200 bg-white dark:border-white/10 dark:bg-[#101217] p-5">
        <Link to="/dashboard" className="flex items-center gap-2.5 px-1">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white dark:bg-emerald-500 dark:text-stone-950">
            <ArrowLeftRight className="h-5 w-5" />
          </div>
          <div>
            <p className="font-extrabold tracking-tight text-stone-900 dark:text-white leading-none">
              SkillSwap
            </p>
            <p className="text-[11px] text-stone-500 dark:text-stone-400">Peer learning</p>
          </div>
        </Link>

        <div className="mt-8 flex-1">{navLinks}</div>

        <div className="mt-6 space-y-3 border-t border-stone-200 pt-4 dark:border-white/10">
          <div className="flex items-center justify-between px-1">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-stone-900 dark:text-white">
                {user?.displayName || user?.username}
              </p>
              <p className="truncate text-xs text-stone-500 dark:text-stone-400">
                @{user?.username} · {user?.role}
              </p>
            </div>
            <button
              onClick={toggleTheme}
              title="Toggle theme"
              className="rounded-lg p-2 text-stone-500 hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-white/10 cursor-pointer"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium text-stone-600 hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-white/5 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Mobile header */}
      <div className="fixed inset-x-0 top-0 z-30 flex items-center justify-between border-b border-stone-200 bg-white/90 px-4 py-3 backdrop-blur-md lg:hidden dark:border-white/10 dark:bg-[#101217]/90">
        <Link to="/dashboard" className="flex items-center gap-2 font-extrabold text-stone-900 dark:text-white">
          <ArrowLeftRight className="h-5 w-5 text-emerald-500" />
          SkillSwap
        </Link>
        <div className="flex items-center gap-1">
          <button onClick={toggleTheme} className="rounded-lg p-2 text-stone-500 dark:text-stone-400">
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button onClick={() => setMobileOpen(!mobileOpen)} className="rounded-lg p-2 text-stone-700 dark:text-stone-200">
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <div className="fixed inset-y-0 left-0 w-72 bg-white dark:bg-[#101217] p-5 flex flex-col">
            <div className="flex items-center justify-between mb-6">
              <span className="font-extrabold text-lg text-stone-900 dark:text-white">SkillSwap</span>
              <button onClick={() => setMobileOpen(false)} className="p-1 text-stone-500">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1">{navLinks}</div>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium text-stone-600 dark:text-stone-300"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </div>
        </div>
      )}

      {/* Main content */}
      <main className="flex-1 lg:pl-64 pt-16 lg:pt-0">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </div>
      </main>
    </div>
  );
}
