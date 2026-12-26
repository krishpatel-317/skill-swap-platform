import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import Layout from './components/Layout';
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import VerifyEmailPage from './pages/VerifyEmailPage';
import DashboardPage from './pages/DashboardPage';
import SkillsPage from './pages/SkillsPage';
import MatchesPage from './pages/MatchesPage';
import SessionsPage from './pages/SessionsPage';
import GroupClassesPage from './pages/GroupClassesPage';
import NotificationsPage from './pages/NotificationsPage';
import WalletPage from './pages/WalletPage';
import ProfilePage from './pages/ProfilePage';
import PassportPage from './pages/PassportPage';
import AdminDisputesPage from './pages/AdminDisputesPage';

function Protected({ children, adminOnly = false }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50 dark:bg-[#0c0d10]">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
      </div>
    );
  }
  if (!user) return <Navigate to="/auth" replace />;
  if (adminOnly && user.role !== 'ADMIN') return <Navigate to="/dashboard" replace />;
  return <Layout>{children}</Layout>;
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />
            <Route path="/passport/:username" element={<PassportPage />} />

            {/* Authenticated routes */}
            <Route path="/dashboard" element={<Protected><DashboardPage /></Protected>} />
            <Route path="/skills" element={<Protected><SkillsPage /></Protected>} />
            <Route path="/matches" element={<Protected><MatchesPage /></Protected>} />
            <Route path="/sessions" element={<Protected><SessionsPage /></Protected>} />
            <Route path="/group-classes" element={<Protected><GroupClassesPage /></Protected>} />
            <Route path="/notifications" element={<Protected><NotificationsPage /></Protected>} />
            <Route path="/wallet" element={<Protected><WalletPage /></Protected>} />
            <Route path="/profile" element={<Protected><ProfilePage /></Protected>} />

            {/* Admin-only route */}
            <Route
              path="/admin/disputes"
              element={<Protected adminOnly><AdminDisputesPage /></Protected>}
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
