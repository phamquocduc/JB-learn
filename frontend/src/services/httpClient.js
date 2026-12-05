import i18n, { getActiveLanguage } from '../i18n';

const API_BASE = import.meta.env.VITE_API_URL || '/api';
const TOKEN_KEY = 'jb_auth_token';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export function clearStoredToken() {
  localStorage.removeItem(TOKEN_KEY);
}

/**
 * Build a URL query string ignoring empty/null/undefined values.
 */
export function buildQuery(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      query.append(key, String(val));
    }
  });
  const qs = query.toString();
  return qs ? `?${qs}` : '';
}

function flattenNestedError(val, includeFieldKeys = false) {
  if (!val) return '';
  if (typeof val === 'string') return val;
  if (Array.isArray(val)) {
    return val
      .map((item) => flattenNestedError(item, includeFieldKeys))
      .filter(Boolean)
      .join(' ');
  }
  if (typeof val === 'object') {
    if (includeFieldKeys) {
      return Object.entries(val)
        .map(([k, v]) => {
          const msg = flattenNestedError(v, true);
          return msg ? `${k}: ${msg}` : '';
        })
        .filter(Boolean)
        .join('; ');
    }
    for (const entry of Object.values(val)) {
      const msg = flattenNestedError(entry, false);
      if (msg) return msg;
    }
  }
  return String(val);
}

/**
 * Error-normalization adapter for DRF and custom API error payloads.
 */
export function extractApiError(
  data,
  statusCode,
  { preferErrorField = false, includeFieldKeys = false } = {}
) {
  const fallback = i18n.t('errors:httpFallback', { status: statusCode });
  if (!data) return fallback;
  if (typeof data === 'string') return data;

  if (preferErrorField && typeof data.error === 'string' && data.error) {
    return data.error;
  }
  if (typeof data.detail === 'string' && data.detail) {
    return data.detail;
  }
  if (
    data.detail &&
    typeof data.detail === 'object' &&
    typeof data.detail.detail === 'string'
  ) {
    return data.detail.detail;
  }
  if (Array.isArray(data.detail)) {
    return data.detail.join(' ');
  }
  if (Array.isArray(data.non_field_errors)) {
    return data.non_field_errors.join(' ');
  }

  const extracted = flattenNestedError(data, includeFieldKeys);
  return extracted || fallback;
}

/**
 * Unified HTTP request facade for JSON and FormData endpoints.
 */
export async function httpRequest(endpoint, options = {}) {
  const { errorOptions, headers: customHeaders, ...fetchOptions } = options;
  const isFormData = fetchOptions.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    'Accept-Language': getActiveLanguage(),
    ...(customHeaders || {}),
  };

  const token = getStoredToken();
  if (token) {
    headers.Authorization = `Token ${token}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...fetchOptions,
    headers,
  });

  if (response.status === 204) {
    return null;
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const error = new Error(extractApiError(data, response.status, errorOptions));
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export function serializeBody(data) {
  return data instanceof FormData ? data : JSON.stringify(data);
}
