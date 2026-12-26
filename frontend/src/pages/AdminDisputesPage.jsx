import { useEffect, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { api } from '../api/client';
import { Alert, Badge, Button, Card, Select, Textarea, statusColor } from '../components/Ui';

export default function AdminDisputesPage() {
  const [status, setStatus] = useState('OPEN');
  const [disputes, setDisputes] = useState([]);
  const [notes, setNotes] = useState({});
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = async (s = status) => {
    try {
      setDisputes(await api.get(`/admin/disputes?status=${s}`));
    } catch (e) {
      setErr(e.message);
    }
  };

  useEffect(() => {
    load(status);
  }, [status]);

  const resolve = async (id, resolution) => {
    setErr('');
    setMsg('');
    try {
      await api.post(`/admin/disputes/${id}/resolve`, {
        resolution,
        adminNotes: notes[id] || '',
      });
      setMsg(`Dispute #${id} resolved as ${resolution}.`);
      await load(status);
    } catch (e) {
      setErr(e.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-stone-900 dark:text-white">
            <ShieldAlert className="h-6 w-6 text-rose-500" />
            Admin Disputes
          </h1>
          <p className="text-sm text-stone-500">
            Credits stay locked until you choose a fair resolution below.
          </p>
        </div>
        <Select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="OPEN">Open disputes</option>
          <option value="RESOLVED">Resolved disputes</option>
        </Select>
      </div>

      {msg && <Alert type="success">{msg}</Alert>}
      {err && <Alert type="error">{err}</Alert>}

      {disputes.length === 0 ? (
        <Card className="p-8 text-center text-sm text-stone-500">
          No {status.toLowerCase()} disputes right now.
        </Card>
      ) : (
        <div className="space-y-4">
          {disputes.map((d) => (
            <Card key={d.id} className="p-5 space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-stone-900 dark:text-white">
                    Dispute #{d.id} · Session #{d.sessionId} ({d.skillName})
                  </h3>
                  <p className="text-xs text-stone-500">
                    Teacher: <strong>@{d.teacherUsername}</strong> · Learner:{' '}
                    <strong>@{d.learnerUsername}</strong> · Raised by @{d.raisedByUsername}
                  </p>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Fee: {d.feeAmount} · Deposit: {d.depositPerUser} each
                  </p>
                </div>
                <Badge color={statusColor(d.status)}>{d.status}</Badge>
              </div>

              <div className="rounded-xl bg-rose-500/10 border border-rose-500/20 p-3 text-sm text-rose-700 dark:text-rose-200">
                {d.reason}
              </div>

              {d.status === 'OPEN' ? (
                <div className="space-y-3">
                  <Textarea
                    rows={2}
                    placeholder="Admin notes (optional)..."
                    value={notes[d.id] || ''}
                    onChange={(e) => setNotes({ ...notes, [d.id]: e.target.value })}
                  />
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" onClick={() => resolve(d.id, 'COMPLETE_NORMAL')}>
                      Complete normally
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => resolve(d.id, 'REFUND_ALL')}>
                      Refund both
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => resolve(d.id, 'PENALIZE_TEACHER')}>
                      Teacher no-show
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => resolve(d.id, 'PENALIZE_LEARNER')}>
                      Learner no-show
                    </Button>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-stone-500">
                  Resolved as <strong>{d.resolution}</strong> by @{d.adminUsername}
                  {d.adminNotes ? ` — "${d.adminNotes}"` : ''}
                </p>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
