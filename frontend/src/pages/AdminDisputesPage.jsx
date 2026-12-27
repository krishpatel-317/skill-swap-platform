import { useEffect, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { usePageTitle } from '../hooks/usePageTitle';
import {
  Alert,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Select,
  Skeleton,
  Textarea,
  statusColor,
} from '../components/Ui';

const RESOLUTION_LABELS = {
  COMPLETE_NORMAL: 'Complete session normally (refund deposits, pay fee to teacher)',
  REFUND_ALL: 'Refund all credits to both participants',
  PENALIZE_TEACHER: 'Teacher no-show (teacher deposit goes to learner, fee refunded)',
  PENALIZE_LEARNER: 'Learner no-show (learner deposit goes to teacher, fee refunded)',
};

export default function AdminDisputesPage() {
  usePageTitle('Admin disputes');
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('OPEN');
  const [disputes, setDisputes] = useState([]);
  const [notes, setNotes] = useState({});
  const [err, setErr] = useState('');
  const [pendingAction, setPendingAction] = useState(null);
  const [resolving, setResolving] = useState(false);

  const load = async (s = status) => {
    setErr('');
    setLoading(true);
    try {
      setDisputes(await api.get(`/admin/disputes?status=${s}`));
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(status);
  }, [status]);

  const confirmResolve = async () => {
    if (!pendingAction) return;
    setResolving(true);
    try {
      await api.post(`/admin/disputes/${pendingAction.id}/resolve`, {
        resolution: pendingAction.resolution,
        adminNotes: notes[pendingAction.id] || '',
      });
      toast.success(`Dispute #${pendingAction.id} resolved as ${pendingAction.resolution}.`);
      setPendingAction(null);
      await load(status);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setResolving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 font-display text-3xl font-bold text-[var(--ink-primary)]">
            <ShieldAlert className="h-6 w-6" style={{ color: 'var(--brick)' }} />
            Admin dispute moderation
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Credits stay on hold until you choose a final result.
          </p>
        </div>
        <Select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="OPEN">Open disputes</option>
          <option value="RESOLVED">Resolved disputes</option>
        </Select>
      </div>

      {err && <Alert type="error">{err}</Alert>}

      {loading ? (
        <Skeleton className="h-44 w-full" />
      ) : disputes.length === 0 ? (
        <EmptyState
          icon={ShieldAlert}
          title={`No ${status.toLowerCase()} disputes`}
          description="When a participant reports a no-show or session issue, it appears here for review."
        />
      ) : (
        <div className="space-y-4">
          {disputes.map((d) => (
            <Card key={d.id} className="p-5 space-y-4" accent={d.status === 'OPEN' ? 'var(--brick)' : 'var(--sage)'}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-bold text-[var(--ink-primary)]">
                    Dispute #{d.id} on session #{d.sessionId} ({d.skillName})
                  </h3>
                  <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                    Teacher @{d.teacherUsername}, learner @{d.learnerUsername}, raised by @{d.raisedByUsername}
                  </p>
                  <p className="text-xs tabular-nums text-[var(--ink-muted)] mt-0.5">
                    Fee: {d.feeAmount} credit(s), deposit: {d.depositPerUser} each, opened {new Date(d.createdAt).toLocaleString()}
                  </p>
                </div>
                <Badge color={statusColor(d.status)}>{d.status}</Badge>
              </div>

              <div
                className="rounded-2xl p-3.5 text-sm"
                style={{ backgroundColor: 'var(--brick-soft)', border: '1px solid color-mix(in srgb, var(--brick) 22%, transparent)' }}
              >
                {d.reason}
              </div>

              {d.status === 'OPEN' ? (
                <div className="space-y-3">
                  <Textarea
                    rows={2}
                    label="Admin notes (optional)"
                    placeholder="Document why you chose this resolution"
                    value={notes[d.id] || ''}
                    onChange={(e) => setNotes({ ...notes, [d.id]: e.target.value })}
                  />
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" onClick={() => setPendingAction({ id: d.id, resolution: 'COMPLETE_NORMAL' })}>
                      Complete normally
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => setPendingAction({ id: d.id, resolution: 'REFUND_ALL' })}>
                      Refund both
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => setPendingAction({ id: d.id, resolution: 'PENALIZE_TEACHER' })}>
                      Teacher no-show
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => setPendingAction({ id: d.id, resolution: 'PENALIZE_LEARNER' })}>
                      Learner no-show
                    </Button>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-[var(--ink-muted)]">
                  Resolved as <strong>{d.resolution}</strong> by @{d.adminUsername}
                  {d.adminNotes ? ` — "${d.adminNotes}"` : ''}
                </p>
              )}
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingAction)}
        title={`Resolve dispute #${pendingAction?.id || ''}?`}
        description={pendingAction ? `${RESOLUTION_LABELS[pendingAction.resolution]}. This credit payout cannot be undone.` : ''}
        confirmLabel="Confirm resolution"
        danger={pendingAction?.resolution?.startsWith('PENALIZE')}
        loading={resolving}
        onConfirm={confirmResolve}
        onClose={() => setPendingAction(null)}
      />
    </div>
  );
}
