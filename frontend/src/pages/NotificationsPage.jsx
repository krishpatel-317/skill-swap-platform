import { useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { api } from '../api/client';
import { Alert, Badge, Button, Card } from '../components/Ui';

export default function NotificationsPage() {
  const [data, setData] = useState({ unreadCount: 0, items: [] });
  const [err, setErr] = useState('');

  const load = async () => {
    try {
      setData(await api.get('/notifications/my'));
    } catch (e) {
      setErr(e.message);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const markAll = async () => {
    try {
      await api.put('/notifications/read-all');
      await load();
    } catch (e) {
      setErr(e.message);
    }
  };

  const markOne = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      await load();
    } catch (e) {
      setErr(e.message);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-stone-900 dark:text-white">
            <Bell className="h-6 w-6 text-emerald-500" />
            Notifications
          </h1>
          <p className="text-sm text-stone-500">{data.unreadCount} unread</p>
        </div>
        {data.unreadCount > 0 && (
          <Button size="sm" variant="secondary" onClick={markAll}>
            <CheckCheck className="h-4 w-4" /> Mark all read
          </Button>
        )}
      </div>

      {err && <Alert type="error">{err}</Alert>}

      {data.items.length === 0 ? (
        <Card className="p-8 text-center text-sm text-stone-500">
          You’re all caught up!
        </Card>
      ) : (
        <div className="space-y-3">
          {data.items.map((n) => (
            <Card
              key={n.id}
              className={`p-4 flex items-start justify-between gap-3 ${
                !n.read ? 'border-emerald-500/40' : ''
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-sm text-stone-900 dark:text-white">{n.title}</p>
                  {!n.read && <Badge color="emerald">New</Badge>}
                </div>
                <p className="text-sm text-stone-600 dark:text-stone-400 mt-0.5">{n.message}</p>
                <p className="text-xs text-stone-400 mt-1">
                  {new Date(n.createdAt).toLocaleString()}
                </p>
              </div>
              {!n.read && (
                <Button size="sm" variant="ghost" onClick={() => markOne(n.id)}>
                  Mark read
                </Button>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
