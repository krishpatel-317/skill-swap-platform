const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';
const TOKEN_KEY = 'skillswap_jwt';

let warmUpSent = false;

/**
 * Fires a lightweight health check once per browser tab so a sleeping
 * backend server starts waking up while the user reads the page or types.
 */
export function warmUpServer() {
  if (warmUpSent) return;
  warmUpSent = true;
  fetch(`${API_BASE}/health`, { method: 'GET', cache: 'no-store' }).catch(() => {});
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

/**
 * Lightweight fetch wrapper for our Spring Boot REST API.
 * - Automatically attaches "Authorization: Bearer <jwt>"
 * - Parses JSON error messages returned by GlobalExceptionHandler
 * - Throws a readable Error on non-2xx responses
 */
export async function apiRequest(path, options = {}) {
  const token = getToken();
  const headers = {
    ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (response.status === 204) {
    return null;
  }

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  if (!response.ok) {
    const details = data?.details
      ? ' (' + Object.entries(data.details).map(([k, v]) => `${k}: ${v}`).join(', ') + ')'
      : '';
    const err = new Error((data?.message || `Request failed (${response.status})`) + details);
    err.status = response.status;
    err.data = data;
    throw err;
  }

  return data;
}

export const api = {
  get: (path) => apiRequest(path, { method: 'GET' }),
  post: (path, body) => apiRequest(path, { method: 'POST', body }),
  put: (path, body) => apiRequest(path, { method: 'PUT', body }),
  del: (path) => apiRequest(path, { method: 'DELETE' }),
};
