import { describe, it, expect, vi, beforeEach } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";

const { handleCallback, apiClient } = vi.hoisted(() => ({ handleCallback: vi.fn(), apiClient: vi.fn() }));
vi.mock("@/utils/auth", () => ({ handleCallback, logout: vi.fn(), refreshToken: vi.fn() }));
vi.mock("@/utils/apiClient", () => ({ apiClient }));


const ana = { username: "ana", name: "Ana", email: "ana@example.com" };
const beto = { username: "beto", name: "Beto", email: "beto@example.com" };

let CallbackView: any;
let authStore: any;

beforeEach(async () => {
  vi.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  // Quedó guardado el usuario de una sesión anterior que venció.
  localStorage.setItem("user", JSON.stringify(ana));
  // El setup global ya cargó esta vista (por el router) sin los mocks: se importa de nuevo.
  vi.resetModules();
  const pinia = await import("pinia");
  pinia.setActivePinia(pinia.createPinia());
  authStore = (await import("@/stores/AuthStore")).useAuthStore();
  CallbackView = (await import("./CallbackView.vue")).default;
  handleCallback.mockResolvedValue({ access_token: "at", refresh_token: "rt", id_token: "it", expires_in: 3600 });
});

describe("CallbackView", () => {
  it("guarda el usuario que acaba de entrar", async () => {
    apiClient.mockResolvedValue(new Response(JSON.stringify(beto), { status: 200 }));
    mount(CallbackView);
    await flushPromises();

    expect(authStore.user).toEqual(beto);
  });

  it("si /users/me falla no deja el usuario de la sesión anterior", async () => {
    apiClient.mockResolvedValue(new Response("boom", { status: 500 }));
    mount(CallbackView);
    await flushPromises();

    expect(authStore.accessToken).toBe("at");
    expect(authStore.user).toBeNull();
    expect(localStorage.getItem("user")).toBeNull();
  });
});
