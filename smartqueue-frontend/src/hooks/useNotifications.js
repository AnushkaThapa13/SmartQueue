import { useCallback, useEffect, useState } from 'react';
import { getNotifications, markRead, markAllRead } from '../api/notificationApi';
import useQueueSocket from '../websocket/useQueueSocket';
import { NOTIFICATION_TOPIC } from '../utils/constants';

export default function useNotifications() {
  const [s, setS] = useState({ loading: true, error: null, items: [] });
  const load = useCallback(async () => {
    try {
      const items = await getNotifications();
      setS({ loading: false, error: null, items: Array.isArray(items) ? items : [] });
    } catch (err) {
      const status = err?.response?.status;
      const message = err?.response?.data?.message || err?.message;
      setS(p => ({ ...p, loading: false, items: [], error:`Could not load notifications (${status || 'network'}): ${message || 'Request failed'}.` }));
    }
  }, []);
  useEffect(() => {
    load();
    const interval = setInterval(load, 7000);
    return () => clearInterval(interval);
  }, [load]);
  useQueueSocket(NOTIFICATION_TOPIC, load); // refetch when a new notification is pushed
  useQueueSocket('/topic/tokens', load);

  const read = async (id) => { setS(p => ({ ...p, items: p.items.map(n => n.id === id ? { ...n, read: true } : n) })); try { await markRead(id); } catch { load(); } };
  const readAll = async () => { setS(p => ({ ...p, items: p.items.map(n => ({ ...n, read: true })) })); try { await markAllRead(); } catch { load(); } };
  return { ...s, unread: s.items.filter(n => !n.read).length, markRead: read, markAllRead: readAll, reload: load };
}
