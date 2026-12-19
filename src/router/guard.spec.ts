import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import type { Router } from "vue-router";

const refresh = vi.hoisted(() => vi.fn());
vi.mock("@/utils/auth", () => ({ refreshToken: refresh, logout: vi.fn(), login: vi.fn(), revokeRefreshToken: vi.fn() }));

// Token vencido con refresh token guardado: qué hace el router al abrir la app.
describe("router: token vencido", () => {
  let router: Router;
  let authStore: any;

  beforeEach(async () => {
    localStorage.clear();
    refresh.mockReset();
    // Módulos nuevos en cada test: el setup global ya cargó el router sin el mock, y la renovación en curso es del módulo.
    vi.resetModules();
    const pinia = await import("pinia");
    pinia.setActivePinia(pinia.createPinia());
    router = (await import("./index")).default;
    authStore = (await import("@/stores/AuthStore")).useAuthStore();
    authStore.setTokens({ access_token: "viejo", refresh_token: "r", id_token: "i", expires_in: -1 });
  });

  afterEach(() => {
    localStorage.clear();
    vi.useRealTimers();
  });

  it("lo renueva y entra", async () => {
    refresh.mockResolvedValue({ access_token: "nuevo", refresh_token: "r2", id_token: "i", expires_in: 3600 });
    await router.push("/tipografia");

    expect(router.currentRoute.value.path).toBe("/tipografia");
    expect(authStore.accessToken).toBe("nuevo");
  });

  it("sin llegar al servidor entra igual y conserva la sesión", async () => {
    refresh.mockRejectedValue(new TypeError("Failed to fetch"));
    await router.push("/tipografia");

    expect(router.currentRoute.value.path).toBe("/tipografia");
    expect(authStore.refreshToken).toBe("r");
  });

  it("si el servidor no contesta no deja la pantalla en blanco", async () => {
    await import("@/views/Typography.vue");
    vi.useFakeTimers();
    refresh.mockReturnValue(new Promise(() => {}));
    const navigation = router.push("/tipografia");
    await vi.advanceTimersByTimeAsync(5000);
    await navigation;

    expect(router.currentRoute.value.path).toBe("/tipografia");
  });

  it("si Authelia lo rechaza va a la bienvenida", async () => {
    refresh.mockRejectedValue(new Error("Token refresh failed"));
    await router.push("/tipografia");

    expect(refresh).toHaveBeenCalled();
    expect(router.currentRoute.value.name).toBe("Welcome");
  });
});
