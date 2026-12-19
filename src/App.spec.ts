import { describe, it, expect, vi, beforeEach } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { VApp, VMain, VContainer, VFooter } from "vuetify/components";
import { createVuetifyForTest } from "@/tests/utils/createVuetifyForTest";

vi.mock("@/utils/apiClient", () => ({ apiClient: vi.fn() }));

import { apiClient } from "@/utils/apiClient";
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
  setActivePinia(createPinia());
});

describe("App", () => {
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