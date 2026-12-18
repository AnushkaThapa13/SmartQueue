import { USE_MOCK } from '../utils/constants';
import api from './axiosInstance'; // owned by team leader
import { mock, services } from './mockData';
const normalizeService = (service) => {
  if (!service) return null;
  const hours = Array.isArray(service.hours)
    ? service.hours.map(h => h.dayOfWeek ? `${h.dayOfWeek}: ${h.startTime}-${h.endTime}` : `${h.startTime}-${h.endTime}`).join(', ')
    : service.hours;
  return {
    ...service,
    id: service.id ?? service.serviceId,
    department: service.department ?? service.departmentName,
    open: service.open ?? service.isOpen,
    hours: hours || 'Not specified',
  };
};

export const getServices = () => USE_MOCK
  ? mock.wait(services)
  : api.get('/services').then(r => (Array.isArray(r.data) ? r.data : []).map(normalizeService));
export const getService = (id) => USE_MOCK
  ? mock.wait(services.find(s => s.id === +id))
  : api.get(`/services/${id}`).then(r => normalizeService(r.data));
