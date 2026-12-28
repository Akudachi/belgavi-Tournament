import { supabase } from './supabase';

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export function buildApiUrl(path) {
  if (!path.startsWith('/')) return `${API_BASE_URL}/${path}`;
  return `${API_BASE_URL}${path}`;
}

export async function pingHealth(timeoutMs = 7000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(buildApiUrl('/health'), {
      method: 'GET',
      signal: controller.signal,
      cache: 'no-store',
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export async function apiFetch(path, options = {}) {
  let token = '';
  if (supabase) {
    const { data } = await supabase.auth.getSession();
    token = data?.session?.access_token || '';
  }

  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(buildApiUrl(path), {
    ...options,
    headers,
  });

  if (options.rawResponse) {
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      const err = new Error(errData.message || `Request failed (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return res;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || `Request failed (${res.status})`);
    err.status = res.status;
    err.code = data.error;
    err.issues = data.issues;
    throw err;
  }
  return data;
}
