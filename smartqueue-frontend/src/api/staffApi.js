import { USE_MOCK } from '../utils/constants';
import api from './axiosInstance';
import { mock } from './mockData';
// Expected shape: { name, email, serviceId, serviceName, department }
export const getStaffProfile = async () => {
  if (USE_MOCK) return mock.wait({ name:'Neha Sharma', email:'neha.sharma@college.edu', serviceId:1, serviceName:'Fee Payment Issue', department:'Fee Cell' });
  const user = (await api.get('/auth/me')).data;
  if (!user.assignedServiceId) return { name:user.name, email:user.email, serviceId:null, serviceName:null, department:null };
  try {
    const service = (await api.get(`/services/${user.assignedServiceId}`)).data;
    return { name:user.name, email:user.email, serviceId:user.assignedServiceId,
      serviceName:service.name, department:service.departmentName };
  } catch {
    return { name:user.name, email:user.email, serviceId:user.assignedServiceId, serviceName:'Assigned service', department:null };
  }
};
