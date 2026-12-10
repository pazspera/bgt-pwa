import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { setActivePinia, createPinia } from "pinia";

// Solo se reemplaza la revocación (va a Authelia); el resto de auth.ts queda real.
vi.mock("@/utils/auth", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/utils/auth")>()),
  revokeRefreshToken: vi.fn().mockResolvedValue(undefined),
}));

import { apiClient } from "./apiClient";
import { revokeRefreshToken } from "@/utils/auth";
import { useAuthStore } from "@/stores/AuthStore";
import router from "@/router";

const URL_ME = "/api/v1/users/me";
const respuesta = (status: number, body = "") => () => Promise.resolve(new Response(body, { status }));

let authStore: ReturnType<typeof useAuthStore>;
let replace: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  localStorage.clear();
  setActivePinia(createPinia());
  authStore = useAuthStore();
  authStore.setTokens({ access_token: "at", refresh_token: "rt", id_token: "it", expires_in: 3600 });
  replace = vi.spyOn(router, "replace").mockResolvedValue(undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.mocked(revokeRefreshToken).mockClear();
});

describe("apiClient: 403 No access (le sacaron el grupo de BGT)", () => {
  it("revoca el refresh token, borra la sesión y va a /sin-acceso", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(respuesta(403, "No access\n"));

    const res = await apiClient(URL_ME);

    expect(res.status).toBe(403);
    expect(await res.text()).toContain("No access"); // el body sigue disponible para quien llamó
    expect(revokeRefreshToken).toHaveBeenCalledWith("rt");
    expect(authStore.accessToken).toBeNull();
    expect(authStore.refreshToken).toBeNull();
    expect(localStorage.getItem("refresh_token")).toBeNull();
    expect(replace).toHaveBeenCalledWith({ name: "AccessDenied" });
  });

  it("también después de renovar el token por un 401", async () => {
    const refresh = vi.spyOn(authStore, "refreshAccessToken").mockResolvedValue(undefined);
    vi.spyOn(globalThis, "fetch")
      .mockImplementationOnce(respuesta(401))
      .mockImplementationOnce(respuesta(403, "No access\n"));

    const res = await apiClient(URL_ME);

    expect(refresh).toHaveBeenCalled();
    expect(res.status).toBe(403);
    expect(replace).toHaveBeenCalledWith({ name: "AccessDenied" });
  });

  it("varios pedidos a la vez: una sola navegación", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(respuesta(403, "No access\n"));

    await Promise.all([apiClient(URL_ME), apiClient("/api/v1/players")]);

    expect(replace).toHaveBeenCalledTimes(1);
  });
});

describe("apiClient: otras respuestas no sueltan la sesión", () => {
  it.each([
    ["403 Account deactivated", 403, "Account deactivated\n"],
    ["403 de otro tipo", 403, "Forbidden\n"],
    ["200", 200, "{}"],
  ])("%s", async (_nombre, status, body) => {
    vi.spyOn(globalThis, "fetch").mockImplementation(respuesta(status, body));

    const res = await apiClient(URL_ME);

    expect(res.status).toBe(status);
    expect(revokeRefreshToken).not.toHaveBeenCalled();
    expect(authStore.refreshToken).toBe("rt");
    expect(replace).not.toHaveBeenCalled();
  });
});
