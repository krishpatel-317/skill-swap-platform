import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Card, Button } from '../components/Ui';

export default function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const [state, setState] = useState({ status: 'loading', message: '' });
  const { refreshUser } = useAuth();

  useEffect(() => {
    if (!token) {
      setState({ status: 'error', message: 'Missing verification token in link.' });
      return;
    }
    api.post('/auth/verify-email', { token })
      .then((res) => {
        setState({ status: 'success', message: res.message || 'Email verified! +3 credits added.' });
        refreshUser();
      })
      .catch((err) => {
        setState({ status: 'error', message: err.message });
      });
  }, [token, refreshUser]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-stone-50 dark:bg-[#0c0d10] p-4">
      <Card className="max-w-md w-full p-8 text-center space-y-4">
        {state.status === 'loading' && (
          <>
            <Loader2 className="h-10 w-10 animate-spin text-emerald-500 mx-auto" />
            <h1 className="text-xl font-bold">Verifying your email...</h1>
          </>
        )}
        {state.status === 'success' && (
          <>
            <CheckCircle2 className="h-12 w-12 text-emerald-500 mx-auto" />
            <h1 className="text-xl font-bold">Email Verified!</h1>
            <p className="text-sm text-stone-500 dark:text-stone-400">
              {state.message} You received your +3 welcome credits (once per account).
            </p>
            <Link to="/dashboard">
              <Button className="mt-2">Go to Dashboard</Button>
            </Link>
          </>
        )}
        {state.status === 'error' && (
          <>
            <XCircle className="h-12 w-12 text-rose-500 mx-auto" />
            <h1 className="text-xl font-bold">Verification Failed</h1>
            <p className="text-sm text-stone-500 dark:text-stone-400">{state.message}</p>
            <Link to="/dashboard">
              <Button variant="secondary" className="mt-2">Back to Dashboard</Button>
            </Link>
          </>
        )}
      </Card>
    </div>
  );
}
