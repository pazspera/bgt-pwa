import { it, describe, expect, vi, beforeEach } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { VBtn, VContainer, VRow, VCol } from "vuetify/components";
import { createVuetifyForTest } from "@/tests/utils/createVuetifyForTest";
import { ACCOUNT, ACCOUNT_DEACTIVATED } from "@/constants/ui_text/Account";

vi.mock("@/utils/auth", () => ({
  login: vi.fn(),
  logout: vi.fn(),
  refreshToken: vi.fn(),
}));
vi.mock("@/utils/apiClient", () => ({ apiClient: vi.fn() }));

import { apiClient } from "@/utils/apiClient";
import { useAuthStore } from "@/stores/AuthStore";
import AccountView from "./AccountView.vue";
import AccountDeactivatedView from "./AccountDeactivatedView.vue";
import router from "@/router";

const vuetify = createVuetifyForTest({ VBtn, VContainer, VRow, VCol });
const mountView = (component: any) => mount(component, { global: { plugins: [vuetify] } });

let authStore: ReturnType<typeof useAuthStore>;

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  setActivePinia(createPinia());
  authStore = useAuthStore();
  authStore.setUser({ username: "carlos", name: "Carlos", email: "carlos@example.com" });
  authStore.logout = vi.fn().mockResolvedValue(undefined);
});

describe("AccountView", () => {
  it("muestra los datos del usuario", () => {
    const wrapper = mountView(AccountView);

    const data = wrapper.get('[data-testid="account-data"]').text();
    expect(data).toContain("carlos");
    expect(data).toContain("Carlos");
    expect(data).toContain("carlos@example.com");
  });

  it("pide confirmación antes de dar de baja, y Cancelar no hace nada", async () => {
    const wrapper = mountView(AccountView);

    await wrapper.get('[data-testid="account-deactivate"]').trigger("click");
    expect(wrapper.text()).toContain(ACCOUNT.CONFIRM_TEXT);
    expect(apiClient).not.toHaveBeenCalled();

    await wrapper.get('[data-testid="account-confirm-cancel"]').trigger("click");
    expect(wrapper.find('[data-testid="account-confirm"]').exists()).toBe(false);
    expect(apiClient).not.toHaveBeenCalled();
  });

  it("al confirmar llama a DELETE /users/me y cierra la sesión", async () => {
    vi.mocked(apiClient).mockResolvedValue(new Response(null, { status: 204 }));
    const wrapper = mountView(AccountView);

    await wrapper.get('[data-testid="account-deactivate"]').trigger("click");
    await wrapper.get('[data-testid="account-confirm-yes"]').trigger("click");
    await flushPromises();

    expect(apiClient).toHaveBeenCalledOnce();
    const [url, options] = vi.mocked(apiClient).mock.calls[0];
    expect(url).toMatch(/v1\/users\/me$/);
    expect(options).toMatchObject({ method: "DELETE" });
    expect(authStore.logout).toHaveBeenCalledOnce();
  });

  it("si la API falla muestra el error y no cierra la sesión", async () => {
    vi.mocked(apiClient).mockResolvedValue(new Response("boom", { status: 500 }));
    const wrapper = mountView(AccountView);

    await wrapper.get('[data-testid="account-deactivate"]').trigger("click");
    await wrapper.get('[data-testid="account-confirm-yes"]').trigger("click");
    await flushPromises();

    expect(wrapper.get('[data-testid="account-error"]').text()).toBe(ACCOUNT.ERROR);
    expect(authStore.logout).not.toHaveBeenCalled();
  });
});

describe("AccountDeactivatedView", () => {
  it("Entrar con otra cuenta cierra la sesión", async () => {
    const wrapper = mountView(AccountDeactivatedView);

    expect(wrapper.text()).toContain(ACCOUNT_DEACTIVATED.TITLE);
    await wrapper.get('[data-testid="account-deactivated-other-account"]').trigger("click");

    expect(authStore.logout).toHaveBeenCalledOnce();
  });

  it("es pública (sin sesión no lleva a la bienvenida)", async () => {
    await router.push("/cuenta-de-baja");

    expect(router.currentRoute.value.name).toBe("AccountDeactivated");
  });

  it("Mi cuenta pide sesión", async () => {
    await router.push("/mi-cuenta");

    expect(router.currentRoute.value.name).toBe("Welcome");
  });
});
