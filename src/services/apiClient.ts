/**
 * BeeYou Centralized API Client
 *
 * Provides authoritative API URL resolution and fetch execution across:
 * 1. Native iOS (Capacitor: capacitor://localhost -> remote HTTPS API host)
 * 2. Native Android (Capacitor: http://localhost -> remote HTTPS API host)
 * 3. Web Production (https://beeyou.dhendpanda.workers.dev -> same-origin relative /api/*)
 * 4. Local Development (http://localhost:5173 or :3000 -> same-origin relative /api/*)
 */

export const PRODUCTION_API_ORIGIN = 'https://beeyou.dhendpanda.workers.dev';

/**
 * Detects whether the current runtime is an installed native Capacitor application (iOS or Android).
 */
export function isNativeMobilePlatform(): boolean {
  if (typeof window === 'undefined') return false;

  // 1. Check Capacitor global object and native platform methods
  const cap = (window as any).Capacitor;
  if (cap) {
    if (typeof cap.isNativePlatform === 'function' && cap.isNativePlatform()) {
      return true;
    }
    if (typeof cap.getPlatform === 'function') {
      const platform = cap.getPlatform();
      if (platform === 'ios' || platform === 'android') {
        return true;
      }
    }
  }

  // 2. Check protocol scheme and host indicators
  if (typeof window.location !== 'undefined') {
    const proto = window.location.protocol;
    if (proto === 'capacitor:' || proto === 'ionic:' || proto === 'content:') {
      return true;
    }
    // If running on localhost inside WebView with Capacitor injected
    if ((window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') && cap) {
      return true;
    }
  }

  return false;
}

/**
 * Resolves the authoritative API Base URL based on runtime environment.
 */
export function getApiBaseUrl(): string {
  // Configured environment variable override has highest priority
  if (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_API_BASE_URL) {
    return (import.meta as any).env.VITE_API_BASE_URL.replace(/\/+$/, '');
  }

  // Native mobile builds MUST target the live HTTPS API origin
  if (isNativeMobilePlatform()) {
    return PRODUCTION_API_ORIGIN;
  }

  // Web environments (production or local dev) use same-origin relative paths
  return '';
}

/**
 * Resolves a full, qualified URL for an API endpoint.
 * Ensures relative paths like '/api/caregiver/login' resolve correctly on both web and native platforms.
 */
export function resolveApiUrl(endpoint: string): string {
  if (!endpoint) return getApiBaseUrl();

  // If already a fully qualified HTTP/HTTPS URL, return as-is
  if (endpoint.startsWith('http://') || endpoint.startsWith('https://')) {
    return endpoint;
  }

  const base = getApiBaseUrl();
  const cleanPath = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;

  if (!base) {
    return cleanPath;
  }

  return `${base}${cleanPath}`;
}

/**
 * Retrieves the currently active authentication token from client storage.
 */
export function getStoredAuthToken(): string | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;

  try {
    const directToken =
      localStorage.getItem('beeyou_family_token') ||
      localStorage.getItem('beeyou_family_auth_token') ||
      localStorage.getItem('beeyou_token');
    if (directToken) return directToken;

    // Check account state payload
    const rawState = localStorage.getItem('beeyou_app_state_v1');
    if (rawState) {
      const parsed = JSON.parse(rawState);
      if (parsed?.account?.token) return parsed.account.token;
      if (parsed?.caregiverSession?.token) return parsed.caregiverSession.token;
    }

    const rawAccount = localStorage.getItem('beeyou_family_account');
    if (rawAccount) {
      const parsed = JSON.parse(rawAccount);
      if (parsed?.token) return parsed.token;
    }
  } catch {}

  return null;
}

/**
 * Centralized fetch wrapper that:
 * 1. Resolves relative endpoints against the production HTTPS host in native builds.
 * 2. Automatically attaches Bearer authentication headers when available.
 * 3. Enforces application/json Content-Type on mutation requests.
 * 4. Normalizes network failures into clear, truthful errors.
 */
export async function apiFetch(endpoint: string, init?: RequestInit): Promise<Response> {
  const url = resolveApiUrl(endpoint);
  const headers = new Headers(init?.headers || {});

  // Set default JSON Content-Type if body is present and not form-data
  if (init?.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  // Attach Authorization Bearer token if not already explicitly provided
  if (!headers.has('Authorization') && !headers.has('authorization')) {
    const token = getStoredAuthToken();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  const options: RequestInit = {
    ...init,
    headers,
  };

  try {
    return await fetch(url, options);
  } catch (err: any) {
    // If running in native mobile and network fails, provide a descriptive error
    const isNative = isNativeMobilePlatform();
    const errorMsg = isNative
      ? `Native API request failed (${url}): ${err?.message || 'Check network connection'}`
      : `API request failed (${url}): ${err?.message || 'Network error'}`;
    
    // Create an actionable synthetic error response for callers that check res.ok
    return new Response(
      JSON.stringify({
        success: false,
        error: 'NetworkError',
        message: errorMsg,
        url,
        isNative,
      }),
      {
        status: 503,
        statusText: 'Service Unavailable',
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}
