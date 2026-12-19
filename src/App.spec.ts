import { describe, it, expect, vi, beforeEach } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { VApp, VMain, VContainer, VFooter } from "vuetify/components";
import { createVuetifyForTest } from "@/tests/utils/createVuetifyForTest";

vi.mock("@/utils/apiClient", () => ({ apiClient: vi.fn() }));

import { apiClient } from "@/utils/apiClient";
import { useAuthStore } from "@/stores/AuthStore";
import { router } from "@/tests/utils/createRouterMock";
import { API_ERROR_MESSAGES } from "@/constants/apiErrorMessages";
import App from "./App.vue";

const vuetify = createVuetifyForTest({ VApp, VMain, VContainer, VFooter });

const mountApp = () => mount(App, {
  global: {
    plugins: [vuetify],
    stubs: {
      NavBar: true,
      BottomNavigation: true,
      AppUpdateNotice: true,
      AppSnackbar: {
        name: "AppSnackbarStub",
        props: ["visible", "message", "color", "timeout"],
        template: `<div v-if="visible" class="mock-snackbar" :data-color="color">{{ message }}</div>`,
      },
    },
  },
});

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  setActivePinia(createPinia());
  // El router simulado no hace una navegación inicial: su isReady() no se resuelve nunca.
  vi.spyOn(router, "isReady").mockResolvedValue(undefined);
});

describe("App", () => {
  const ana = { username: "ana", name: "Ana", email: "ana@example.com" };
  const isUsersMe = ([url]: unknown[]) => String(url).endsWith("v1/users/me");

  it("al abrir con sesión pide el usuario y lo guarda", async () => {
    vi.mocked(apiClient).mockImplementation(async (url) => new Response(
      JSON.stringify(url.endsWith("v1/users/me") ? ana : { serverTime: new Date().toISOString() }),
      { status: 200 },
    ));
    useAuthStore().setTokens({ access_token: "at", refresh_token: "rt", id_token: "it", expires_in: 3600 });

    mountApp();
    await flushPromises();

    expect(useAuthStore().user).toEqual(ana);
  });

  it("en una página pública no pide el usuario", async () => {
    vi.mocked(apiClient).mockImplementation(async () => new Response("{}", { status: 200 }));
    await router.push({ name: "Welcome" });

    mountApp();
    await flushPromises();

    expect(vi.mocked(apiClient).mock.calls.some(isUsersMe)).toBe(false);
  });

  it.each([[390, true], [768, true], [769, false], [1200, false]])("con %i px la barra de arriba es compacta: %s", async (width, compact) => {
    vi.mocked(apiClient).mockImplementation(async () => new Response("{}", { status: 200 }));
    const original = window.innerWidth;
    window.innerWidth = width;
    const wrapper = mountApp();
    await flushPromises();
    window.innerWidth = original;

    expect(wrapper.getComponent({ name: "NavBar" }).props("compact")).toBe(compact);
    expect(wrapper.findComponent({ name: "BottomNavigation" }).exists()).toBe(compact);
  });

  it("con la API bien, abre sin avisos", async () => {
    vi.mocked(apiClient).mockResolvedValue(new Response(
      JSON.stringify({ serverTime: new Date().toISOString() }),
      { status: 200 },
    ));

    const wrapper = mountApp();
    await flushPromises();

    expect(wrapper.find(".mock-snackbar").exists()).toBe(false);
    expect(wrapper.text()).not.toContain("Conectado a la base de datos");
  });

  it("con la API caída, avisa que falló la conexión", async () => {
    vi.mocked(apiClient).mockRejectedValue(new TypeError("Failed to fetch"));

    const wrapper = mountApp();
    await flushPromises();

    const snackbar = wrapper.get(".mock-snackbar");
    expect(snackbar.text()).toBe(API_ERROR_MESSAGES.HEALTH_NETWORK_ERROR);
    expect(snackbar.attributes("data-color")).toBe("error");
  });
});