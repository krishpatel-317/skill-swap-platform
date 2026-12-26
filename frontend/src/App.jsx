import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import Layout from './components/Layout';
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import VerifyEmailPage from './pages/VerifyEmailPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import { PrivacyPage, TermsPage, ContactPage } from './pages/LegalPages';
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
import NotFoundPage from './pages/NotFoundPage';

function Protected({ children, adminOnly = false }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ backgroundColor: 'var(--surface-canvas)' }}
      >
        <Loader2 className="h-8 w-8 animate-spin" style={{ color: 'var(--cobalt)' }} />
      </div>
    );
  }
  if (!user) return <Navigate to="/auth" state={{ from: location }} replace />;
  if (adminOnly && user.role !== 'ADMIN') return <Navigate to="/dashboard" replace />;
  return <Layout>{children}</Layout>;
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              {/* Public routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/verify-email" element={<VerifyEmailPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/contact" element={<ContactPage />} />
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

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
