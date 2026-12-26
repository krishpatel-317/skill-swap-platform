import { useEffect, useState } from 'react';
import { Wallet, Lock, Award, ShoppingBag, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Alert, Badge, Button, Card, ConfirmDialog, Skeleton, statusColor } from '../components/Ui';

export default function WalletPage() {
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [wallet, setWallet] = useState(null);
  const [ledger, setLedger] = useState({ content: [], page: 0, totalPages: 1, first: true, last: true });
  const [packs, setPacks] = useState([]);
  const [orders, setOrders] = useState([]);
  const [err, setErr] = useState('');
  const [buying, setBuying] = useState('');
  const [showBoostConfirm, setShowBoostConfirm] = useState(false);
  const [boosting, setBoosting] = useState(false);

  const load = async (page = 0) => {
    setErr('');
    try {
      const [w, l, p, o] = await Promise.all([
        api.get('/wallet/me'),
        api.get(`/wallet/ledger?page=${page}&size=10`),
        api.get('/payments/packs'),
        api.get('/payments/my'),
      ]);
      setWallet(w);
      setLedger(l);
      setPacks(p);
      setOrders(o);
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(0);
  }, []);

  const buyPack = async (packCode) => {
    setBuying(packCode);
    try {
      const order = await api.post('/payments/orders', { packCode });
      if (order.mockMode) {
        toast.info(
          `Created TEST order ${order.razorpayOrderId}. Add live Razorpay TEST keys in .env to open Checkout.`
        );
      } else {
        toast.success(`Order ${order.razorpayOrderId} created. Ready for Checkout verification.`);
      }
      await load(0);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBuying('');
    }
  };

  const confirmBoost = async () => {
    setBoosting(true);
    try {
      const res = await api.post('/wallet/boost');
      toast.success(`Profile boosted until ${new Date(res.boostUntil).toLocaleDateString()}.`);
      setShowBoostConfirm(false);
      await Promise.all([load(0), refreshUser()]);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBoosting(false);
    }
  };

  const boostActive = user?.boostUntil && new Date(user.boostUntil) > new Date();
  const milestonePct = wallet ? ((wallet.uniqueLearnersTaught % 5) / 5) * 100 : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--ink-primary)]">Wallet &amp; ledger</h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Every credit movement is permanently logged on your append-only ledger.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => setShowBoostConfirm(true)}>
          <Sparkles className="h-4 w-4" style={{ color: 'var(--ochre)' }} />
          {boostActive ? 'Extend boost (2 credits)' : 'Boost profile (2 credits)'}
        </Button>
      </div>

      {boostActive && (
        <Alert type="info">
          Your profile boost is active until <strong>{new Date(user.boostUntil).toLocaleString()}</strong>.
        </Alert>
      )}
      {err && <Alert type="error">{err}</Alert>}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-3">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          <Card className="p-5" accent="var(--ochre)">
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--ink-muted)]">
              <span>Available</span>
              <Wallet className="h-4 w-4" style={{ color: 'var(--ochre)' }} />
            </div>
            <p className="mt-2 font-display text-4xl font-bold tabular-nums text-[var(--ink-primary)]">
              {wallet?.availableCredits ?? 0}
            </p>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--ink-muted)]">
              <span>Locked in escrow</span>
              <Lock className="h-4 w-4 text-[var(--ink-muted)]" />
            </div>
            <p className="mt-2 font-display text-4xl font-bold tabular-nums text-[var(--ink-primary)]">
              {wallet?.lockedCredits ?? 0}
            </p>
          </Card>

          <Card className="p-5" accent="var(--sage)">
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--ink-muted)]">
              <span>Teaching bonus</span>
              <Award className="h-4 w-4" style={{ color: 'var(--sage)' }} />
            </div>
            <p className="mt-2 font-display text-2xl font-bold tabular-nums text-[var(--ink-primary)]">
              {wallet?.uniqueLearnersTaught ?? 0} unique learners
            </p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--surface-subtle)' }}>
              <div className="h-full rounded-full" style={{ width: `${milestonePct}%`, backgroundColor: 'var(--sage)' }} />
            </div>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              {wallet?.nextMilestoneIn ?? 5} more for +2 bonus credits
            </p>
          </Card>
        </div>
      )}

      {/* Razorpay TEST packs */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 font-display text-xl font-bold text-[var(--ink-primary)]">
          <ShoppingBag className="h-4 w-4" style={{ color: 'var(--cobalt)' }} />
          Credit packs (Razorpay TEST mode)
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {packs.map((pack) => (
            <Card key={pack.packCode} className="p-5 flex flex-col">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold text-[var(--ink-primary)]">{pack.name}</h3>
                <Badge color="ochre">{pack.credits} credits</Badge>
              </div>
              <p className="mt-3 font-display text-3xl font-bold tabular-nums text-[var(--ink-primary)]">
                ₹{pack.amountPaise / 100}
              </p>
              <p className="mt-1 text-xs text-[var(--ink-muted)] flex-1">
                Verified on the server using HMAC-SHA256 signature.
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

      {/* Payment Orders History (GET /payments/my) */}
      {orders.length > 0 && (
        <Card className="overflow-hidden">
          <div className="px-5 py-4" style={{ borderBottom: '1px solid var(--line)' }}>
            <h2 className="font-display text-lg font-bold text-[var(--ink-primary)]">Payment orders</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs text-[var(--ink-muted)]" style={{ backgroundColor: 'var(--surface-subtle)' }}>
                <tr>
                  <th className="px-5 py-2.5 text-left font-semibold">Order ID</th>
                  <th className="px-5 py-2.5 text-left font-semibold">Pack</th>
                  <th className="px-5 py-2.5 text-right font-semibold">Amount</th>
                  <th className="px-5 py-2.5 text-left font-semibold">Status</th>
                  <th className="px-5 py-2.5 text-left font-semibold">Created</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} style={{ borderTop: '1px solid var(--line)' }}>
                    <td className="px-5 py-3 font-mono text-xs text-[var(--ink-primary)]">{o.razorpayOrderId}</td>
                    <td className="px-5 py-3 text-[var(--ink-muted)]">{o.packCode} ({o.creditsToGrant} cr)</td>
                    <td className="px-5 py-3 text-right tabular-nums font-semibold">₹{o.amountPaise / 100}</td>
                    <td className="px-5 py-3"><Badge color={statusColor(o.status)}>{o.status}</Badge></td>
                    <td className="px-5 py-3 text-xs text-[var(--ink-muted)]">{new Date(o.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Immutable Ledger */}
      <Card className="overflow-hidden">
        <div className="px-5 py-4" style={{ borderBottom: '1px solid var(--line)' }}>
          <h2 className="font-display text-lg font-bold text-[var(--ink-primary)]">Transaction ledger</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs text-[var(--ink-muted)]" style={{ backgroundColor: 'var(--surface-subtle)' }}>
              <tr>
                <th className="px-5 py-2.5 text-left font-semibold">Type</th>
                <th className="px-5 py-2.5 text-left font-semibold">Note</th>
                <th className="px-5 py-2.5 text-right font-semibold">Available</th>
                <th className="px-5 py-2.5 text-right font-semibold">Locked</th>
                <th className="px-5 py-2.5 text-right font-semibold">After</th>
                <th className="px-5 py-2.5 text-left font-semibold">Date</th>
              </tr>
            </thead>
            <tbody>
              {ledger.content.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-[var(--ink-muted)]">
                    No credit transactions yet.
                  </td>
                </tr>
              ) : (
                ledger.content.map((e) => (
                  <tr key={e.id} style={{ borderTop: '1px solid var(--line)' }}>
                    <td className="px-5 py-3 font-mono text-xs">{e.txType}</td>
                    <td className="px-5 py-3 text-[var(--ink-muted)]">{e.note}</td>
                    <td
                      className="px-5 py-3 text-right tabular-nums font-semibold"
                      style={{
                        color:
                          e.availableDelta > 0
                            ? 'var(--sage)'
                            : e.availableDelta < 0
                            ? 'var(--brick)'
                            : 'var(--ink-muted)',
                      }}
                    >
                      {e.availableDelta > 0 ? `+${e.availableDelta}` : e.availableDelta}
                    </td>
                    <td className="px-5 py-3 text-right tabular-nums text-[var(--ink-muted)]">
                      {e.lockedDelta > 0 ? `+${e.lockedDelta}` : e.lockedDelta}
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-xs tabular-nums">
                      {e.balanceAfterAvailable} / {e.balanceAfterLocked}
                    </td>
                    <td className="px-5 py-3 text-xs text-[var(--ink-muted)]">
                      {new Date(e.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {ledger.totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 p-4" style={{ borderTop: '1px solid var(--line)' }}>
            <Button size="sm" variant="secondary" disabled={ledger.first} onClick={() => load(ledger.page - 1)}>
              <ChevronLeft className="h-4 w-4" /> Prev
            </Button>
            <span className="text-xs tabular-nums text-[var(--ink-muted)]">
              Page {ledger.page + 1} of {ledger.totalPages}
            </span>
            <Button size="sm" variant="secondary" disabled={ledger.last} onClick={() => load(ledger.page + 1)}>
              Next <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </Card>

      <ConfirmDialog
        open={showBoostConfirm}
        title="Boost your profile for 7 days?"
        description="Spending 2 available credits highlights your profile for 7 days (or extends your current boost by 7 days). Recorded permanently on your ledger."
        confirmLabel="Boost (2 credits)"
        loading={boosting}
        onConfirm={confirmBoost}
        onClose={() => setShowBoostConfirm(false)}
      />
    </div>
  );
}
