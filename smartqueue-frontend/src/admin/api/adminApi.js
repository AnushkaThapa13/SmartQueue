import axios from 'axios'
import * as m from './mockData'
import { getAuthToken } from '../../utils/authStorage'

/*
 * Set USE_MOCK = false once Gayatri's Admin APIs are ready.
 * Endpoint paths below are ASSUMPTIONS - finalize them in the team API contract
 * (Postman collection) and edit only this file. Screens do not need to change.
 */
export const USE_MOCK = true

const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8080/api',
  timeout: 10000,
})

// Attach JWT issued at login (stored by the login screen owned by the team leader).
http.interceptors.request.use((config) => {
  const token = getAuthToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Return response body and normalise errors to Error(message).
http.interceptors.response.use(
  (res) => res.data,
  (err) => {
    const message = err.response?.data?.message || err.message || 'Request failed'
    return Promise.reject(new Error(message))
  }
)

const pick = (mock, real) => (...args) => (USE_MOCK ? mock(...args) : real(...args))

export const adminApi = {
  getOverview: pick(m.getOverview, () => http.get('/admin/overview')),

  getStudents: pick(m.getStudents, (params) => http.get('/admin/students', { params })),
  setStudentActive: pick(m.setStudentActive, (id, active) => http.patch(`/admin/students/${id}/status`, { active })),

  getDepartments: pick(m.getDepartments, () => http.get('/admin/departments')),
  createDepartment: pick(m.createDepartment, (d) => http.post('/admin/departments', d)),
  updateDepartment: pick(m.updateDepartment, (id, d) => http.put(`/admin/departments/${id}`, d)),
  setDepartmentActive: pick(m.setDepartmentActive, (id, active) => http.patch(`/admin/departments/${id}/status`, { active })),

  getServices: pick(m.getServices, (params) => http.get('/admin/services', { params })),
  createService: pick(m.createService, (d) => http.post('/admin/services', d)),
  updateService: pick(m.updateService, (id, d) => http.put(`/admin/services/${id}`, d)),
  setServiceActive: pick(m.setServiceActive, (id, active) => http.patch(`/admin/services/${id}/status`, { active })),

  getStaff: pick(m.getStaff, () => http.get('/admin/staff')),
  createStaff: pick(m.createStaff, (d) => http.post('/admin/staff', d)),
  updateStaff: pick(m.updateStaff, (id, d) => http.put(`/admin/staff/${id}`, d)),

  getTimings: pick(m.getTimings, (serviceId) => http.get(`/admin/services/${serviceId}/hours`)),
  saveTimings: pick(m.saveTimings, (serviceId, rows) => http.put(`/admin/services/${serviceId}/hours`, rows)),

  getQueueSnapshot: pick(m.getQueueSnapshot, (params) => http.get('/admin/queues', { params })),
  getAnalytics: pick(m.getAnalytics, (params) => http.get('/admin/analytics', { params })),

  getAdminSettings: pick(m.getAdminSettings, () => http.get('/admin/settings')),
  saveAdminSettings: pick(m.saveAdminSettings, (d) => http.put('/admin/settings', d)),

  getPendingAppointments: () => http.get('/admin/appointments/pending'),
  approveAppointment: (id) => http.patch(`/admin/appointments/${id}/approve`),
  rejectAppointment: (id) => http.patch(`/admin/appointments/${id}/reject`),
  getPendingTokens: () => http.get('/admin/tokens/pending'),
  approveToken: (id) => http.patch(`/admin/tokens/${id}/approve`),
  rejectToken: (id) => http.patch(`/admin/tokens/${id}/reject`),
}
