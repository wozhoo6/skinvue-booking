const RAW_API_URL = (import.meta.env.VITE_API_URL || '').trim();

// "/" means proxy mode: calls go to this site's own /api/v1/... and the dev server or host forwards them to the API.
const API_URL = RAW_API_URL.replace(/\/+$/, '');

export const apiUrl = (path) => `${API_URL}/api/v1${path}`;

export class ApiError extends Error {
  constructor(message, { code = null, status = 0 } = {}) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

export const isUnauthorized = (error) => error?.status === 401;
export const isRateLimitError = (error) => error?.code === 'P0429';
export const isNotFoundError = (error) => error?.code === 'P0002';
export const isForbidden = (error) => error?.status === 403;
export const isInvalidInputError = (error) => error?.code === '22023';

const TOKEN_KEY = 'wss_admin_token';
const expireListeners = new Set();

function readStoredToken() {
  try {
    return sessionStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

let token = readStoredToken();

/** The admin token for this browser tab, plus a signal for when the API rejects it. */
export const session = {
  getToken: () => token,
  hasToken: () => Boolean(token),

  setToken(value) {
    token = value || '';
    try {
      if (token) sessionStorage.setItem(TOKEN_KEY, token);
      else sessionStorage.removeItem(TOKEN_KEY);
    } catch {
      // storage blocked: the session just won't survive a reload
    }
  },

  clear: () => session.setToken(''),

  expire() {
    session.clear();
    expireListeners.forEach((listener) => listener());
  },

  onExpire(listener) {
    expireListeners.add(listener);
    return () => expireListeners.delete(listener);
  },
};

const isBlank = (value) => value === null || value === undefined || value === '';
const snake = (key) => key.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);

/** Top-level camelCase keys to snake_case. */
export const toSnake = (obj = {}) => Object.fromEntries(Object.entries(obj).map(([k, v]) => [snake(k), v]));

/** toSnake, dropping null, undefined and '' (false, 0 and [] are kept). */
export const clean = (obj) => Object.fromEntries(Object.entries(toSnake(obj)).filter(([, v]) => !isBlank(v)));

export const seg = (value) => encodeURIComponent(value);

/**
 * The one fetch wrapper: resolves to the parsed JSON, throws ApiError otherwise.
 * `auth` sends the session token and ends the session on a 401; `token` sends a specific token without touching it.
 */
export async function request(
  method,
  path,
  { query, body, auth = false, token: bearer, keepalive = false, signal } = {}
) {
  if (!RAW_API_URL) throw new ApiError('The API is not configured: set VITE_API_URL.');

  const search = new URLSearchParams();
  Object.entries(query || {}).forEach(([key, value]) => {
    if (!isBlank(value)) search.set(key, String(value));
  });
  const qs = search.toString();

  const headers = { Accept: 'application/json' };
  // A FormData body (photo upload) sets its own multipart Content-Type; JSON bodies set theirs here.
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json'; // no body, no preflight
  const bearerToken = bearer || (auth ? token : '');
  if (bearerToken) headers.Authorization = `Bearer ${bearerToken}`;

  const res = await fetch(`${apiUrl(path)}${qs ? `?${qs}` : ''}`, {
    method,
    headers,
    body: body === undefined || isForm ? body : JSON.stringify(body),
    keepalive,
    signal,
  });

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!res.ok) {
    let code = data?.code ?? null;
    if (!code && res.status === 422) code = '22023'; // Laravel validation errors carry no code
    const error = new ApiError(data?.message || `Request to ${path} failed (${res.status})`, {
      code,
      status: res.status,
    });
    // A late 401 for an already replaced token must not end the new session.
    if (auth && res.status === 401 && bearerToken === token) session.expire();
    throw error;
  }
  return data;
}

export const adminRequest = (method, path, options) => request(method, path, { ...options, auth: true });
