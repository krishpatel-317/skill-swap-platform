import { useEffect, useState } from 'react';
import { Wallet, Lock, Award, ShoppingBag, ChevronLeft, ChevronRight } from 'lucide-react';
import { api } from '../api/client';
import { Alert, Badge, Button, Card } from '../components/Ui';

export default function WalletPage() {
  const [wallet, setWallet] = useState(null);
  const [ledger, setLedger] = useState({ content: [], page: 0, totalPages: 1, first: true, last: true });
  const [packs, setPacks] = useState([]);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [buying, setBuying] = useState('');

  const load = async (page = 0) => {
    try {
      const [w, l, p] = await Promise.all([
        api.get('/wallet/me'),
        api.get(`/wallet/ledger?page=${page}&size=10`),
        api.get('/payments/packs'),
      ]);
      setWallet(w);
      setLedger(l);
      setPacks(p);
    } catch (e) {
      setErr(e.message);
    }
  };

  useEffect(() => {
    load(0);
  }, []);

  const buyPack = async (packCode) => {
    setErr('');
    setMsg('');
    setBuying(packCode);
    try {
      const order = await api.post('/payments/orders', { packCode });
      if (order.mockMode) {
        setMsg(
          `Created TEST mock order ${order.razorpayOrderId} (${order.creditsToGrant} credits for ₹${order.amountPaise / 100}). Connect live Razorpay TEST keys in .env to open the Checkout popup.`
        );
      } else {
        setMsg(`Created Razorpay order ${order.razorpayOrderId}. Ready for Checkout verification.`);
      }
      await load(0);
    } catch (e) {
      setErr(e.message);
    } finally {
      setBuying('');
    }
  };

  const boostProfile = async () => {
    setErr('');
    setMsg('');
    try {
      const res = await api.post('/wallet/boost');
      setMsg(`${res.message} Active until ${new Date(res.boostUntil).toLocaleString()}.`);
      await load(0);
    } catch (e) {
      setErr(e.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-stone-900 dark:text-white">Wallet &amp; Credits</h1>
          <p className="text-sm text-stone-500 dark:text-stone-400">
            Every credit movement is permanently recorded in your append-only transaction ledger.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={boostProfile}>
          Boost profile (2 credits · 7 days)
        </Button>
      </div>

      {msg && <Alert type="success">{msg}</Alert>}
      {err && <Alert type="error">{err}</Alert>}

      {/* Balances */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-stone-500">
            <span>Available</span>
            <Wallet className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-4xl font-extrabold text-stone-900 dark:text-white">
            {wallet?.availableCredits ?? '—'}
          </p>
        </Card>
        <Card className="p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-stone-500">
            <span>Locked in Escrow</span>
            <Lock className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-4xl font-extrabold text-stone-900 dark:text-white">
            {wallet?.lockedCredits ?? '—'}
          </p>
        </Card>
        <Card className="p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-stone-500">
            <span>Milestone Progress</span>
            <Award className="h-4 w-4 text-sky-500" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-stone-900 dark:text-white">
            {wallet ? `${wallet.uniqueLearnersTaught} taught` : '—'}
          </p>
          <p className="text-xs text-stone-500 mt-1">
            {wallet ? `${wallet.nextMilestoneIn} more unique learner(s) → +2 bonus credits` : ''}
          </p>
        </Card>
      </div>

      {/* Razorpay TEST packs */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 font-bold text-stone-900 dark:text-white">
          <ShoppingBag className="h-4 w-4 text-emerald-500" />
          Buy Credits (Razorpay TEST mode)
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {packs.map((pack) => (
            <Card key={pack.packCode} className="p-5 flex flex-col">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-stone-900 dark:text-white">{pack.name}</h3>
                <Badge color="emerald">{pack.credits} credits</Badge>
              </div>
              <p className="mt-3 text-3xl font-extrabold text-stone-900 dark:text-white">
                ₹{pack.amountPaise / 100}
              </p>
              <p className="text-xs text-stone-500 mt-1 flex-1">
                Verified server-side with HMAC-SHA256 signature.
              </p>
              <Button
                className="mt-4 w-full"
                variant="secondary"
                disabled={buying === pack.packCode}
                onClick={() => buyPack(pack.packCode)}
              >
                {buying === pack.packCode ? 'Creating order...' : 'Create TEST order'}
              </Button>
            </Card>
          ))}
        </div>
      </section>

      {/* Immutable Ledger */}
      <Card className="overflow-hidden">
        <div className="px-5 py-4 border-b border-stone-200 dark:border-white/10">
          <h2 className="font-bold text-stone-900 dark:text-white">Transaction Ledger</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-stone-50 dark:bg-white/5 text-xs text-stone-500 uppercase">
              <tr>
                <th className="px-5 py-3 text-left">Type</th>
                <th className="px-5 py-3 text-left">Note</th>
                <th className="px-5 py-3 text-right">Available Δ</th>
                <th className="px-5 py-3 text-right">Locked Δ</th>
                <th className="px-5 py-3 text-right">Balance After</th>
                <th className="px-5 py-3 text-left">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200 dark:divide-white/10">
              {ledger.content.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-stone-500">
                    No credit transactions yet.
                  </td>
                </tr>
              ) : (
                ledger.content.map((e) => (
                  <tr key={e.id}>
                    <td className="px-5 py-3 font-mono text-xs">{e.txType}</td>
                    <td className="px-5 py-3 text-stone-600 dark:text-stone-400">{e.note}</td>
                    <td
                      className={`px-5 py-3 text-right font-semibold ${
                        e.availableDelta > 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : e.availableDelta < 0
                          ? 'text-rose-500'
                          : 'text-stone-400'
                      }`}
                    >
                      {e.availableDelta > 0 ? `+${e.availableDelta}` : e.availableDelta}
                    </td>
                    <td className="px-5 py-3 text-right text-stone-500">
                      {e.lockedDelta > 0 ? `+${e.lockedDelta}` : e.lockedDelta}
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-xs">
                      {e.balanceAfterAvailable} avail / {e.balanceAfterLocked} lock
                    </td>
                    <td className="px-5 py-3 text-xs text-stone-500">
                      {new Date(e.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {ledger.totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 p-4 border-t border-stone-200 dark:border-white/10">
            <Button size="sm" variant="secondary" disabled={ledger.first} onClick={() => load(ledger.page - 1)}>
              <ChevronLeft className="h-4 w-4" /> Prev
            </Button>
            <span className="text-xs text-stone-500">
              Page {ledger.page + 1} of {ledger.totalPages}
            </span>
            <Button size="sm" variant="secondary" disabled={ledger.last} onClick={() => load(ledger.page + 1)}>
              Next <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}
