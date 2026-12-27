import { useEffect, useState } from 'react';
import { Bell, CheckCheck, MessageSquare, GraduationCap } from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { Alert, Badge, Button, Card, EmptyState, Skeleton } from '../components/Ui';

export default function NotificationsPage() {
  usePageTitle('Notifications');
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');
  const [data, setData] = useState({ unreadCount: 0, items: [] });
  const [err, setErr] = useState('');

  const load = async () => {
    setErr('');
    try {
      setData(await api.get('/notifications/my'));
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const markAll = async () => {
    try {
      await api.put('/notifications/read-all');
      toast.success('All notifications marked read.');
      await load();
    } catch (e) {
      toast.error(e.message);
    }
  };

  const markOne = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      await load();
    } catch (e) {
      toast.error(e.message);
    }
  };

  const visible = filter === 'UNREAD' ? data.items.filter((n) => !n.read) : data.items;

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 font-display text-3xl font-bold text-[var(--ink-primary)]">
            <Bell className="h-6 w-6" style={{ color: 'var(--cobalt)' }} />
            Notifications
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)] tabular-nums">{data.unreadCount} unread</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-full p-1" style={{ backgroundColor: 'var(--surface-subtle)' }}>
            {['ALL', 'UNREAD'].map((tab) => (
              <button
                key={tab}
                onClick={() => setFilter(tab)}
                className="rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
                style={
                  filter === tab
                    ? { backgroundColor: 'var(--surface-elevated)', color: 'var(--ink-primary)' }
                    : { color: 'var(--ink-muted)' }
                }
              >
                {tab === 'ALL' ? 'All' : 'Unread'}
              </button>
            ))}
          </div>
          {data.unreadCount > 0 && (
            <Button size="sm" variant="secondary" onClick={markAll}>
              <CheckCheck className="h-4 w-4" /> Mark all read
            </Button>
          )}
        </div>
      </div>

      {err && <Alert type="error">{err}</Alert>}

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={filter === 'UNREAD' ? 'No unread notifications' : 'You are all caught up'}
          description="Messages, group class enrollments, and updates appear here."
        />
      ) : (
        <div className="space-y-3">
          {visible.map((n) => {
            const Icon = n.type === 'CHAT_MESSAGE' ? MessageSquare : n.type === 'GROUP_ENROLL' ? GraduationCap : Bell;
            return (
              <Card
                key={n.id}
                className="p-4 flex items-start justify-between gap-3"
                accent={!n.read ? 'var(--ochre)' : null}
              >
                <div className="flex items-start gap-3">
                  <div
                    className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                    style={{ backgroundColor: 'var(--surface-subtle)', color: 'var(--cobalt)' }}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-sm text-[var(--ink-primary)]">{n.title}</p>
                      {!n.read && <Badge color="ochre">New</Badge>}
                    </div>
                    <p className="text-sm text-[var(--ink-muted)] mt-0.5">{n.message}</p>
                    <p className="text-xs text-[var(--ink-muted)] mt-1">
                      {new Date(n.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>
                {!n.read && (
                  <Button size="sm" variant="ghost" onClick={() => markOne(n.id)}>
                    Mark read
                  </Button>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
