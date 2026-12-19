import { describe, it, expect, afterEach, vi } from "vitest";
import { oidcConfig, OidcConfigError, logout } from "./auth";

const KEYS = [
  "VITE_OIDC_CLIENT_ID",
  "VITE_OIDC_REDIRECT_URI",
  "VITE_OIDC_AUTH_ENDPOINT",
  "VITE_OIDC_TOKEN_ENDPOINT",
  "VITE_OIDC_LOGOUT_URL",
];

const FULL: Record<string, string> = {
  VITE_OIDC_CLIENT_ID: "bgt-prod",
  VITE_OIDC_REDIRECT_URI: "https://bgt-prod.example/callback",
  VITE_OIDC_AUTH_ENDPOINT: "https://auth.example/api/oidc/authorization",
  VITE_OIDC_TOKEN_ENDPOINT: "https://auth.example/api/oidc/token",
  VITE_OIDC_LOGOUT_URL: "https://auth.example/logout",
};

// Que un .env.local del desarrollador no se cuele en los tests
function clearBuildEnv() {
  for (const key of [...KEYS, "VITE_OIDC_SCOPE"]) vi.stubEnv(key, "");
}

describe("oidcConfig", () => {
  afterEach(() => {
    delete window.__ENV__;
    vi.unstubAllEnvs();
  });

  it("usa los valores de config.js (contenedor)", () => {
    clearBuildEnv();
    window.__ENV__ = { ...FULL };

    const config = oidcConfig();

    expect(config.client_id).toBe("bgt-prod");
    expect(config.token_endpoint).toBe("https://auth.example/api/oidc/token");
    expect(config.scope).toBe("openid profile email groups offline_access");
  });

  it("usa .env.local cuando no hay config.js (npm run dev contra la API de dev)", () => {
    clearBuildEnv();
    vi.stubEnv("VITE_OIDC_CLIENT_ID", "bgt-auth");
    vi.stubEnv("VITE_OIDC_REDIRECT_URI", "http://localhost:3000/callback");
    vi.stubEnv("VITE_OIDC_AUTH_ENDPOINT", "https://auth.lonqui.local/api/oidc/authorization");
    vi.stubEnv("VITE_OIDC_TOKEN_ENDPOINT", "/auth/api/oidc/token");
    vi.stubEnv("VITE_OIDC_LOGOUT_URL", "https://auth.lonqui.local/logout");
    window.__ENV__ = {};

    const config = oidcConfig();

    expect(config.client_id).toBe("bgt-auth");
    expect(config.redirect_uri).toBe("http://localhost:3000/callback");
    expect(config.token_endpoint).toBe("/auth/api/oidc/token");
  });

  it("sin configuración falla con la lista de lo que falta (no hay valores por defecto de otro entorno)", () => {
    clearBuildEnv();
    window.__ENV__ = { VITE_OIDC_CLIENT_ID: "bgt-prod" };

    expect(() => oidcConfig()).toThrow(OidcConfigError);
    try {
      oidcConfig();
    } catch (e) {
      expect((e as OidcConfigError).missing).toEqual(KEYS.filter((k) => k !== "VITE_OIDC_CLIENT_ID"));
    }
  });
});

describe("logout", () => {
  afterEach(() => {
    delete window.__ENV__;
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it("borra los tokens y el usuario persistido de localStorage", async () => {
    window.__ENV__ = { ...FULL };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true }));
    localStorage.setItem("access_token", "at");
    localStorage.setItem("refresh_token", "rt");
    localStorage.setItem("user", JSON.stringify({ name: "Ana Pérez", email: "ana@example.com" }));

    await logout();

    expect(localStorage.getItem("user")).toBeNull();
    expect(localStorage.getItem("access_token")).toBeNull();
    expect(localStorage.getItem("refresh_token")).toBeNull();
  });
});
