import { USE_MOCK } from '../utils/constants';
import api from './axiosInstance';
import { mock, queue, services, nextSeq } from './mockData';
const open = (q) => ['PENDING','APPROVED','SERVING','WAITING','CALLED','IN_SERVICE'].includes(q.status);
const order = (a, b) => b.priority - a.priority || new Date(a.joinedAt) - new Date(b.joinedAt); // priority, then FIFO
const snapshot = (serviceId) => {
  const list = queue.filter(q => q.serviceId === +serviceId);
  return { avgMinutes: services.find(s => s.id === +serviceId).avgMinutes,
    current: list.find(q => ['CALLED','IN_SERVICE'].includes(q.status)) || null,
    waiting: list.filter(q => q.status === 'WAITING').sort(order),
    recent: list.filter(q => !open(q)).slice(-5).reverse() };
};
const set = (id, status) => { queue.find(q => q.id === +id).status = status; return mock.wait({}); };

const normalizeSnapshot = (data) => {
  if (!data) return null;
  return {
    ...data,
    avgMinutes: data.avgMinutes ?? data.avgServiceMinutes,
    current: data.current ?? data.currentToken,
    waiting: data.waiting ?? data.waitingList ?? [],
  };
};

const normalizeActiveToken = (data) => {
  const token = Array.isArray(data) ? data[0] : data?.tokens?.[0] ?? data?.token ?? data;
  if (!token || typeof token !== 'object') return null;
  return {
    ...token,
    token: token.token ?? token.tokenCode ?? token.tokenNumber,
    joinedAt: token.joinedAt ?? token.createdAt,
  };
};

export const getSnapshot = (serviceId) => USE_MOCK
  ? mock.wait(snapshot(serviceId))
  : api.get(`/queues/${serviceId}/snapshot`).then(r => normalizeSnapshot(r.data));
export const joinQueue = (serviceId) => {
  if (!USE_MOCK) return api.post('/tokens', { serviceId, priority: 1 }).then(r => {
    const data = r.data;
    if (data?.token) data.token.token = data.token.token ?? data.token.tokenCode ?? data.token.tokenNumber;
    return data;
  });
  const n = nextSeq(); const t = { id:n, serviceId:+serviceId, token:`F-${n}`, student:'me', priority:1, status:'WAITING', joinedAt:new Date().toISOString() };
  queue.push(t); return mock.wait(t);
};
export const getMyActiveToken = () => USE_MOCK
  ? mock.wait(queue.find(q => q.student === 'me' && open(q)) || null)
  : api.get('/queue/my-active').then(r => normalizeActiveToken(r.data));
export const cancelToken = (id) => USE_MOCK ? set(id, 'CANCELLED') : api.patch(`/queue/tokens/${id}/cancel`);

// Staff actions
const act = (action, id, status) => USE_MOCK ? set(id, status) : api.patch(`/staff/tokens/${id}/status`, { status });
export const callNext = (serviceId) => {
  if (!USE_MOCK) return api.post(`/staff/queues/${serviceId}/call-next`).then(r => r.data);
  const next = snapshot(serviceId).waiting[0]; return next ? set(next.id, 'CALLED') : mock.wait({});
};
export const startService = (id) => act('start', id, 'IN_SERVICE');
export const completeToken = (id) => act('complete', id, 'COMPLETED');
export const skipToken = (id) => act('skip', id, 'SKIPPED');
export const markNoShow = (id) => act('no-show', id, 'NO_SHOW');

// Finished tokens (completed, skipped, no-show, cancelled) for a service, newest first
export const getStaffHistory = (serviceId) => USE_MOCK
  ? mock.wait(queue.filter(q => q.serviceId === +serviceId && !open(q)).sort((a, b) => new Date(b.joinedAt) - new Date(a.joinedAt)))
  : api.get(`/queue/${serviceId}/history`).then(r => r.data);

// The student's finished tokens. Expected shape: { id, token, serviceName, joinedAt, status }
export const getMyTokenHistory = () => USE_MOCK
  ? mock.wait(queue.filter(q => q.student === 'me' && !open(q)).map(q => ({ ...q, serviceName: services.find(s => s.id === q.serviceId).name })))
  : api.get('/tokens/my-history').then(r => (Array.isArray(r.data) ? r.data : r.data?.tokens ?? []).map(t => ({
      ...t,
      token: t.token ?? t.tokenCode ?? t.tokenNumber,
      joinedAt: t.joinedAt ?? t.createdAt,
      serviceName: t.serviceName,
    })));

export const getStaffTokens = (serviceId) => USE_MOCK
  ? mock.wait([])
  : api.get(`/tokens/staff/${serviceId}`).then(r => r.data);

export const approveToken = (id) => USE_MOCK
  ? mock.wait({})
  : api.patch(`/staff/tokens/${id}/approve`).then(r => r.data);

export const rejectToken = (id, reason) => USE_MOCK
  ? mock.wait({})
  : api.patch(`/staff/tokens/${id}/reject`, { reason }).then(r => r.data);

export const callToken = (id) => USE_MOCK
  ? mock.wait({})
  : api.patch(`/staff/tokens/${id}/call`).then(r => r.data);
