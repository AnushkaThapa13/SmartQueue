export const TOKEN_KEY = 'smartqueue_token';
export const LEGACY_TOKEN_KEY = 'token';

const TOKEN_KEYS = [
  TOKEN_KEY,
  LEGACY_TOKEN_KEY,
  'accessToken',
  'access_token',
  'authToken',
  'jwt',
];

export function getAuthToken() {
  const value = localStorage.getItem(TOKEN_KEY) || localStorage.getItem(LEGACY_TOKEN_KEY);
  if (value && value.trim()) return value.trim().replace(/^Bearer\s+/i, '');
  return null;
}

export function setAuthToken(token) {
  const cleaned = String(token || '').trim().replace(/^Bearer\s+/i, '');
  if (!cleaned) {
    clearAuth();
    return;
  }
  localStorage.setItem(TOKEN_KEY, cleaned);
  localStorage.removeItem(LEGACY_TOKEN_KEY);
}

export function isAuthenticated() {
  const token = getAuthToken();
  if (!token) return false;
  try {
    const payloadPart = token.split('.')[1];
    if (!payloadPart) return false;
    let base64 = payloadPart.replace(/-/g, '+').replace(/_/g, '/');
    base64 += '='.repeat((4 - (base64.length % 4)) % 4);
    const payload = JSON.parse(atob(base64));
    return !payload.exp || payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

export function clearAuth() {
  for (const key of [...TOKEN_KEYS, 'user', 'smartqueue_user', 'auth_user', 'currentUser']) {
    localStorage.removeItem(key);
  }
}
