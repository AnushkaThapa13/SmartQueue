import { USE_MOCK } from '../utils/constants';
import api from './axiosInstance';
import { mock, services } from './mockData';

// Mock store (used only when VITE_USE_MOCK=true)
const store = [];
let n = 1000;
const ALL_SLOTS = ['10:00', '10:30', '11:00', '11:30', '14:00', '14:30', '15:00'];

export const getSlots = (serviceId, date) => {
  if (!USE_MOCK) return api.get('/appointments/slots', { params: { serviceId, date } }).then(r => r.data);
  const taken = store.filter(a => a.serviceId === +serviceId && a.date === date && a.status === 'CONFIRMED').map(a => a.time);
  return mock.wait(ALL_SLOTS.filter(s => !taken.includes(s)));
};

export const bookAppointment = ({ serviceId, date, time }) => {
  if (!USE_MOCK) return api.post('/appointments', { serviceId, slotDateTime: `${date}T${time}:00` }).then(r => r.data);
  const s = services.find(x => x.id === +serviceId);
  const a = { id: ++n, ref: `APT-${n}`, serviceId: +serviceId, serviceName: s.name, department: s.department, date, time, status: 'CONFIRMED' };
  store.push(a);
  return mock.wait(a);
};

export const getMyAppointments = () => USE_MOCK
  ? mock.wait(store)
  : api.get('/appointments/my').then(r => (Array.isArray(r.data) ? r.data : r.data?.appointments ?? []).map(a => ({
      ...a,
      ref: a.ref ?? `APT-${a.id}`,
      date: a.date ?? a.slotDateTime?.slice(0, 10),
      time: a.time ?? a.slotDateTime?.slice(11, 16),
      status: a.status === 'BOOKED' ? 'PENDING' : a.status,
    })));

export const cancelAppointment = (id) => {
  if (!USE_MOCK) return api.patch(`/appointments/${id}/cancel`).then(r => r.data);
  store.find(a => a.id === +id).status = 'CANCELLED';
  return mock.wait({});
};
