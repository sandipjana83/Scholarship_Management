import React, { useEffect, useState } from 'react';
import { Bell, Check } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { notificationsApi } from '../../api/notificationsApi';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import AlertBanner from '../../components/common/AlertBanner';
import { formatDateTime } from '../../utils/formatters';

const toList = (res) => (Array.isArray(res) ? res : res?.results ?? []);

export default function NotificationsPage() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [markingId, setMarkingId] = useState(null);

  useEffect(() => {
    if (!user?.id) return;

    let isMounted = true;
    setLoading(true);
    setError('');

    notificationsApi
      .list(user.id)
      .then((res) => {
        if (isMounted) setItems(toList(res));
      })
      .catch((err) => {
        if (isMounted) {
          setError(err.response?.data?.detail || err.message || 'Failed to load notifications.');
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [user?.id]);

  const markRead = async (id) => {
    setMarkingId(id);
    setError('');
    try {
      await notificationsApi.markAsRead(id);
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Failed to mark notification as read.');
    } finally {
      setMarkingId(null);
    }
  };

  if (loading) return <LoadingSpinner label="Loading notifications..." />;

  const unreadCount = items.filter((i) => !i.is_read).length;
  const visible = filter === 'UNREAD' ? items.filter((i) => !i.is_read) : items;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold text-gov-navy">Notifications</h1>
          <p className="text-sm text-slate-600">
            Official alerts on document scrutiny, deficiencies, and selection updates.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setFilter('ALL')}
            className={filter === 'ALL' ? 'btn-primary text-xs' : 'btn-secondary text-xs'}
          >
            All ({items.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('UNREAD')}
            className={filter === 'UNREAD' ? 'btn-primary text-xs' : 'btn-secondary text-xs'}
          >
            Unread ({unreadCount})
          </button>
        </div>
      </div>

      {error && <AlertBanner variant="error">{error}</AlertBanner>}

      {visible.length === 0 ? (
        <EmptyState title="No notifications" description="You are all caught up." />
      ) : (
        <div className="card divide-y divide-slate-200">
          {visible.map((n) => (
            <div
              key={n.id}
              className={`flex items-start justify-between gap-4 p-5 ${!n.is_read ? 'bg-blue-50/40' : ''}`}
            >
              <div className="flex gap-3">
                <Bell
                  className={`mt-0.5 h-5 w-5 shrink-0 ${!n.is_read ? 'text-gov-blue' : 'text-slate-400'}`}
                />
                <div>
                  <p className="font-semibold text-slate-900">{n.title}</p>
                  <p className="mt-1 text-sm text-slate-600">{n.message}</p>
                  {n.created_at && (
                    <p className="mt-1.5 text-xs text-slate-400">{formatDateTime(n.created_at)}</p>
                  )}
                </div>
              </div>
              {!n.is_read && (
                <button
                  type="button"
                  disabled={markingId === n.id}
                  onClick={() => markRead(n.id)}
                  className="btn-secondary shrink-0 px-2.5 py-1 text-xs disabled:opacity-60"
                >
                  <Check className="h-3.5 w-3.5" />
                  {markingId === n.id ? 'Updating...' : 'Mark Read'}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}