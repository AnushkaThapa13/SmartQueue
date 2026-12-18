import { USE_MOCK, APPROACHING_MINUTES } from '../utils/constants';
import api from './axiosInstance';
import { mock, queue, services } from './mockData';
// Expected shape: { id, type, message, createdAt, read }
// types: APPROACHING | CALLED | APPOINTMENT | INFO

const list = [{ id: 1, type: 'APPOINTMENT', message: 'Welcome to SmartQueue. You will get alerts here about your queue and appointments.', createdAt: new Date(Date.now() - 3 * 3600000).toISOString(), read: true }];
let nid = 1; const sent = new Set();
const add = (type, message) => list.unshift({ id: ++nid, type, message, createdAt: new Date().toISOString(), read: false });

// Demo only: the real backend creates these notifications.
function sync() {
  const t = queue.find(q => q.student === 'me' && ['WAITING', 'CALLED', 'IN_SERVICE'].includes(q.status));
  if (!t) return;
  if (t.status === 'CALLED' && !sent.has(`c${t.id}`)) { sent.add(`c${t.id}`); add('CALLED', `${t.token}: you have been called. Please go to the counter now.`); }
  if (t.status === 'WAITING' && !sent.has(`a${t.id}`)) {
    const waiting = queue.filter(q => q.serviceId === t.serviceId && q.status === 'WAITING').sort((a, b) => b.priority - a.priority || new Date(a.joinedAt) - new Date(b.joinedAt));
    const ahead = waiting.findIndex(w => w.id === t.id);
    const eta = ahead * services.find(s => s.id === t.serviceId).avgMinutes;
    if (eta <= APPROACHING_MINUTES) { sent.add(`a${t.id}`); add('APPROACHING', `${t.token}: your turn is approaching (about ${eta} min). Please head to the counter.`); }
  }
}

export const getNotifications = () => {
  if (USE_MOCK) { sync(); return mock.wait(list); }
  return api.get('/notifications').then(r => (Array.isArray(r.data) ? r.data : r.data?.notifications ?? []).map(n => ({
    ...n,
    read: n.read ?? n.readFlag ?? false,
    type: n.type ?? 'INFO',
  })));
};
export const markRead = (id) => { if (USE_MOCK) { list.find(n => n.id === id).read = true; return mock.wait({}); } return api.patch(`/notifications/${id}/read`); };
export const markAllRead = () => { if (USE_MOCK) { list.forEach(n => { n.read = true; }); return mock.wait({}); } return api.patch('/notifications/read-all'); };
