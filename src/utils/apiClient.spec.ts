import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { setActivePinia, createPinia } from "pinia";
import { apiClient } from "./apiClient";
import { useAuthStore } from "@/stores/AuthStore";
import router from "@/router";

// Sin vi.mock de auth.ts: el setup de los tests ya importa el router (y con él apiClient y auth.ts), así que un mock
// no llegaría. Se usa la config real (window.__ENV__) y se mira el fetch a la revocación.
const ENV: Record<string, string> = {
  VITE_OIDC_CLIENT_ID: "bgt-auth",
  VITE_OIDC_REDIRECT_URI: "https://bgt.example/callback",
  VITE_OIDC_AUTH_ENDPOINT: "https://auth.example/api/oidc/authorization",
  VITE_OIDC_TOKEN_ENDPOINT: "https://auth.example/api/oidc/token",
  VITE_OIDC_LOGOUT_URL: "https://auth.example/logout",
};
const REVOCATION = "https://auth.example/api/oidc/revocation";
const URL_ME = "/api/v1/users/me";

let authStore: ReturnType<typeof useAuthStore>;
let replace: ReturnType<typeof vi.spyOn>;
let fetchMock: ReturnType<typeof vi.spyOn>;

// Respuestas de la API en orden; la revocación siempre 200.
function api(...respuestas: Array<[number, string]>) {
  let i = 0;
  fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation((input: RequestInfo | URL) => {
    if (String(input) === REVOCATION) return Promise.resolve(new Response("", { status: 200 }));
    const [status, body] = respuestas[Math.min(i++, respuestas.length - 1)];
    return Promise.resolve(new Response(body, { status }));
  });
}

const revocaciones = () => fetchMock.mock.calls.filter(([input]) => String(input) === REVOCATION);

beforeEach(() => {
  window.__ENV__ = { ...ENV };
  localStorage.clear();
  setActivePinia(createPinia());
  authStore = useAuthStore();
  authStore.setTokens({ access_token: "at", refresh_token: "rt", id_token: "it", expires_in: 3600 });
  replace = vi.spyOn(router, "replace").mockResolvedValue(undefined);
});

afterEach(() => {
  delete window.__ENV__;
  vi.restoreAllMocks();
});

describe("apiClient: 403 No access (le sacaron el grupo de BGT)", () => {
  it("revoca el refresh token, borra la sesión y va a /sin-acceso", async () => {
    api([403, "No access\n"]);

    const res = await apiClient(URL_ME);

    expect(res.status).toBe(403);
    expect(await res.text()).toContain("No access"); // el body sigue disponible para quien llamó
    expect(revocaciones()).toHaveLength(1);
    expect(String((revocaciones()[0][1] as RequestInit).body)).toContain("token=rt");
    expect(authStore.accessToken).toBeNull();
    expect(authStore.refreshToken).toBeNull();
    expect(localStorage.getItem("refresh_token")).toBeNull();
    expect(replace).toHaveBeenCalledWith({ name: "AccessDenied" });
  });

  it("también después de renovar el token por un 401", async () => {
    const refresh = vi.spyOn(authStore, "refreshAccessToken").mockResolvedValue(undefined);
    api([401, ""], [403, "No access\n"]);

    const res = await apiClient(URL_ME);

    expect(refresh).toHaveBeenCalled();
    expect(res.status).toBe(403);
    expect(replace).toHaveBeenCalledWith({ name: "AccessDenied" });
  });

  it("varios pedidos a la vez: una sola navegación", async () => {
    api([403, "No access\n"]);

    await Promise.all([apiClient(URL_ME), apiClient("/api/v1/players")]);

    expect(replace).toHaveBeenCalledTimes(1);
    expect(revocaciones()).toHaveLength(1);
  });

  it("sin config de login igual va a /sin-acceso (la revocación no corta el flujo)", async () => {
    delete window.__ENV__;
    for (const key of Object.keys(ENV)) vi.stubEnv(key, "");
    api([403, "No access\n"]);

    await apiClient(URL_ME);

    expect(authStore.refreshToken).toBeNull();
    expect(replace).toHaveBeenCalledWith({ name: "AccessDenied" });
    vi.unstubAllEnvs();
  });
});

describe("apiClient: otras respuestas no sueltan la sesión", () => {
  it.each([
    ["403 Account deactivated", 403, "Account deactivated\n"],
    ["403 de otro tipo", 403, "Forbidden\n"],
    ["200", 200, "{}"],
  ])("%s", async (_nombre, status, body) => {
    api([status, body]);

    const res = await apiClient(URL_ME);

    expect(res.status).toBe(status);
    expect(revocaciones()).toHaveLength(0);
    expect(authStore.refreshToken).toBe("rt");
    expect(replace).not.toHaveBeenCalled();
  });
});
