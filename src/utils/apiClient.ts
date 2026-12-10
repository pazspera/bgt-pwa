import { useAuthStore } from '@/stores/AuthStore';
import { revokeRefreshToken } from '@/utils/auth';

let isRefreshing = false;
let refreshSubscribers: Array<(token: string) => void> = [];

function subscribeTokenRefresh(cb: (token: string) => void) {
  refreshSubscribers.push(cb);
}

function onTokenRefreshed(newToken: string) {
  refreshSubscribers.forEach(cb => cb(newToken));
  refreshSubscribers = [];
}

async function getValidToken() {
  const authStore = useAuthStore();
  const { accessToken, tokenExpiry, refreshAccessToken } = authStore;

  if (accessToken && Date.now() < tokenExpiry - 30000) {
    return accessToken;
  }

  if (!authStore.refreshToken) {
    throw new Error('No refresh token');
  }

  if (isRefreshing) {
    return new Promise<string>((resolve) => {
      subscribeTokenRefresh(resolve);
    });
  }

  isRefreshing = true;

  try {
    await refreshAccessToken();
    const newToken = authStore.accessToken || '';
    onTokenRefreshed(newToken);
    return newToken;
  } catch (e) {
    onTokenRefreshed('');
    throw e;
  } finally {
    isRefreshing = false;
  }
}

async function fetchWithAuth(url: string, options: RequestInit, token: string): Promise<Response> {
  return fetch(url, {
    ...options,
    headers: {
      ...options.headers,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      'Content-Type': options.headers?.['Content-Type'] || 'application/json',
    },
    credentials: 'include',
  });
}

// La API responde 403 "No access" cuando el token ya no trae el grupo de BGT (le sacaron el acceso en lab-cuentas).
// Authelia renueva el token igual, así que la app tiene que soltar la sesión: revoca el refresh token, borra los tokens
// y va a /sin-acceso. Una sola vez aunque varios pedidos reciban el 403 a la vez.
let noAccessHandled = false;

export async function isNoAccess(response: Response): Promise<boolean> {
  if (response.status !== 403) return false;
  return (await response.clone().text()).includes('No access');
}

async function handleNoAccess() {
  if (noAccessHandled) return;
  noAccessHandled = true;
  try {
    const authStore = useAuthStore();
    const token = authStore.refreshToken;
    authStore.clearTokens();
    await revokeRefreshToken(token);
    // Import dinámico: el router importa vistas que usan apiClient.
    const { default: router } = await import('@/router');
    await router.replace({ name: 'AccessDenied' });
  } finally {
    noAccessHandled = false;
  }
}

const publicPaths = ['/v1/health'];

function isPublicPath(url: string) {
  const normalized = url.replace(/\/$/, '');
  return publicPaths.some(p => normalized.endsWith(p));
}

export async function apiClient(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  if (isPublicPath(url)) {
    return fetch(url, {
      ...options,
      credentials: 'include',
    });
  }

  const token = await getValidToken();
  let response = await fetchWithAuth(url, options, token);

  if (response.status === 401) {
    const authStore = useAuthStore();
    try {
      await authStore.refreshAccessToken();
      const retryToken = authStore.accessToken || '';
      response = await fetchWithAuth(url, options, retryToken);
    } catch {
      throw new Error('Unauthorized');
    }
  }

  if (await isNoAccess(response)) {
    await handleNoAccess();
  }

  return response;
}