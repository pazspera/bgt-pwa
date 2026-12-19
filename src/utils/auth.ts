import { clearSavedCollection } from '@/utils/savedCollection';
import { runtimeEnv } from './runtimeEnv';

// Configuración OIDC: sale de /config.js (contenedor, dev y prod) o de .env.local (npm run dev). Sin valores por
// defecto a propósito: si falta algo, mejor un error claro que loguearse en silencio contra el cliente de otro entorno.
// Se lee al usarse (no al importar el módulo) para que los tests y el modo mock no necesiten configuración OIDC.
const REQUIRED_KEYS = {
  client_id: 'VITE_OIDC_CLIENT_ID',
  redirect_uri: 'VITE_OIDC_REDIRECT_URI',
  authorization_endpoint: 'VITE_OIDC_AUTH_ENDPOINT',
  token_endpoint: 'VITE_OIDC_TOKEN_ENDPOINT',
  end_session_endpoint: 'VITE_OIDC_LOGOUT_URL',
} as const;
// VITE_OIDC_AUDIENCE no se usa en el navegador (la audiencia del token la fija Authelia por cliente y la valida la
// API): no se exige.

type OidcConfig = { [K in keyof typeof REQUIRED_KEYS]: string } & {
  scope: string;
  response_type: string;
  code_challenge_method: string;
};

export class OidcConfigError extends Error {
  readonly missing: string[];

  constructor(missing: string[]) {
    super(`Configuración de login incompleta: falta ${missing.join(', ')} (config.js en el contenedor o .env.local en desarrollo)`);
    this.name = 'OidcConfigError';
    this.missing = missing;
  }
}

export function oidcConfig(): OidcConfig {
  const values: Record<string, string> = {};
  const missing: string[] = [];
  for (const [field, key] of Object.entries(REQUIRED_KEYS)) {
    const value = runtimeEnv(key);
    if (value) values[field] = value;
    else missing.push(key);
  }
  if (missing.length) throw new OidcConfigError(missing);
  return {
    ...(values as { [K in keyof typeof REQUIRED_KEYS]: string }),
    // El scope es de la app, no del entorno: este sí tiene valor por defecto.
    scope: runtimeEnv('VITE_OIDC_SCOPE') || 'openid profile email groups offline_access',
    response_type: 'code',
    code_challenge_method: 'S256',
  };
}

async function generatePKCE() {
  const verifier = crypto.getRandomValues(new Uint8Array(48))
    .reduce((acc, b) => acc + b.toString(16).padStart(2, '0'), '')
    .substring(0, 64);

  const encoder = new TextEncoder();
  const data = encoder.encode(verifier);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = new Uint8Array(hashBuffer);
  const challenge = btoa(String.fromCharCode(...hashArray))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');

  return { verifier, challenge };
}

export async function login() {
  const OIDC = oidcConfig();
  console.trace('[Auth] login() called from:');
  const { verifier, challenge } = await generatePKCE();
  sessionStorage.setItem('pkce_verifier', verifier);
  console.log('[Auth] pkce_verifier saved:', verifier ? 'yes' : 'NO');
  console.log('[Auth] code_challenge:', challenge);

  const state = crypto.randomUUID();
  sessionStorage.setItem('oidc_state', state);

  const params = new URLSearchParams({
    client_id: OIDC.client_id,
    response_type: OIDC.response_type,
    redirect_uri: OIDC.redirect_uri,
    scope: OIDC.scope,
    code_challenge: challenge,
    code_challenge_method: OIDC.code_challenge_method,
    state,
  });

  window.location.href = `${OIDC.authorization_endpoint}?${params}`;
}

export async function handleCallback() {
  const params = new URLSearchParams(window.location.search);
  const code = params.get('code');
  const state = params.get('state');
  const error = params.get('error');

  if (error) {
    throw new Error(`${error}: ${params.get('error_description')}`);
  }

  const OIDC = oidcConfig();

  if (state !== sessionStorage.getItem('oidc_state')) {
    throw new Error('Invalid OIDC state');
  }

  const verifier = sessionStorage.getItem('pkce_verifier');
  console.log('[Auth] code_verifier retrieved:', verifier ? 'present' : 'MISSING');

  if (!verifier) {
    throw new Error('PKCE verifier missing - login flow may have been interrupted');
  }

  const response = await fetch(OIDC.token_endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: OIDC.client_id,
      code,
      redirect_uri: OIDC.redirect_uri,
      code_verifier: verifier,
    }),
  });

  if (!response.ok) {
    throw new Error(`Token request failed: ${response.status}`);
  }

  const tokens = await response.json();

  sessionStorage.removeItem('pkce_verifier');
  sessionStorage.removeItem('oidc_state');

  return {
    access_token: tokens.access_token,
    refresh_token: tokens.refresh_token,
    id_token: tokens.id_token,
    expires_in: tokens.expires_in,
  };
}

export async function refreshToken() {
  const OIDC = oidcConfig();
  const refreshToken = localStorage.getItem('refresh_token');
  if (!refreshToken) throw new Error('No refresh token');

  const response = await fetch(OIDC.token_endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      client_id: OIDC.client_id,
      refresh_token: refreshToken,
    }),
    credentials: 'include',
  });

  if (!response.ok) {
    throw new Error('Token refresh failed');
  }

  const tokens = await response.json();
  return {
    access_token: tokens.access_token,
    refresh_token: tokens.refresh_token,
    id_token: tokens.id_token,
    expires_in: tokens.expires_in,
  };
}

// Revoca el refresh token en Authelia (RFC 7009). Nunca falla (ni por configuración incompleta ni por red): quien la
// llama sigue igual (logout, /sin-acceso); si no se pudo revocar, el token vence solo.
// Mismo emisor que el token endpoint (en vite dev es relativo y pasa por el proxy /auth).
export async function revokeRefreshToken(token: string | null) {
  if (!token) return;
  try {
    const OIDC = oidcConfig();
    const revocationEndpoint = OIDC.token_endpoint.replace(/\/token$/, '/revocation');
    await fetch(revocationEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        token,
        token_type_hint: 'refresh_token',
        client_id: OIDC.client_id,
      }),
    });
  } catch {
    // ver arriba
  }
}

// refreshTokenToRevoke: por defecto el de localStorage. Quien borre el storage antes de llamar (AuthStore) tiene que
// pasarlo: si no, se revocaría "null" y Authelia igual responde 200 (RFC 7009), sin revocar nada.
export async function logout(refreshTokenToRevoke: string | null = localStorage.getItem('refresh_token')) {
  const OIDC = oidcConfig();
  await revokeRefreshToken(refreshTokenToRevoke);

  // Limpiar storage local
  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');
  localStorage.removeItem('token_expiry');
  localStorage.removeItem('id_token');
  localStorage.removeItem('user');
  clearSavedCollection();

  // Logout nativo de Authelia (destruye la sesión SSO)
  // Solo usar rd si es https (producción), en http dejamos que Authelia use su default
  const postLogoutUrl = OIDC.redirect_uri.replace('/callback', '');
  const isHttps = postLogoutUrl.startsWith('https://');
  
  const logoutUrl = isHttps
    ? `${OIDC.end_session_endpoint}?rd=${encodeURIComponent(postLogoutUrl)}`
    : OIDC.end_session_endpoint;

  window.location.href = logoutUrl;
}