import axios from 'axios';
import { clearAuth, getAuthToken } from '../utils/authStorage';

const configuredBaseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:8080/api').replace(/\/+$/, '');
const normalizedBaseUrl = /\/api$/i.test(configuredBaseUrl)
  ? configuredBaseUrl
  : `${configuredBaseUrl}/api`;

const api = axios.create({
  baseURL: normalizedBaseUrl,
});

api.interceptors.request.use((config) => {
  const token = getAuthToken();
  const url = String(config.url || '');
  const authRequest = /^\/auth\/(?:login|register)(?:\?|\/|$)/.test(url);
  if (token && !authRequest) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = String(error?.config?.url || '');
    if (error?.response?.status === 401 && /^\/auth\/me(?:\?|\/|$)/.test(url)) {
      clearAuth();
      if (!window.location.pathname.startsWith('/login')) {
        window.location.assign('/login');
      }
    }
    return Promise.reject(error);
  },
);

export default api;
