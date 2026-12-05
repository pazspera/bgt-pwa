import { it, describe, expect, vi, beforeEach } from "vitest";
import { mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { VBtn, VContainer, VRow, VCol } from "vuetify/components";
import { createVuetifyForTest } from "@/tests/utils/createVuetifyForTest";
import { WELCOME, ACCESS_DENIED } from "@/constants/ui_text/Access";

vi.mock("@/utils/auth", () => ({
  login: vi.fn(),
  logout: vi.fn(),
  refreshToken: vi.fn(),
}));

import { login, logout } from "@/utils/auth";
import WelcomeView from "./WelcomeView.vue";
import AccessDeniedView from "./AccessDeniedView.vue";
import router from "@/router";

const vuetify = createVuetifyForTest({ VBtn, VContainer, VRow, VCol });
const mountView = (component: any) => mount(component, { global: { plugins: [vuetify] } });

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  setActivePinia(createPinia());
});

describe("WelcomeView", () => {
  it("Entrar inicia el login", async () => {
    const wrapper = mountView(WelcomeView);

    expect(wrapper.text()).toContain(WELCOME.BTN_LOGIN);
    await wrapper.get('[data-testid="welcome-login"]').trigger("click");

    expect(login).toHaveBeenCalledOnce();
  });

  it("Crear cuenta está deshabilitado hasta que exista el alta, con el aviso", () => {
    const wrapper = mountView(WelcomeView);

    expect(wrapper.get('[data-testid="welcome-signup"]').attributes("disabled")).toBeDefined();
    expect(wrapper.text()).toContain(WELCOME.SIGNUP_SOON);
  });
});

describe("AccessDeniedView", () => {
  it("Entrar con otra cuenta cierra la sesión", async () => {
    const wrapper = mountView(AccessDeniedView);

    expect(wrapper.text()).toContain(ACCESS_DENIED.TITLE);
    await wrapper.get('[data-testid="access-denied-other-account"]').trigger("click");

    expect(logout).toHaveBeenCalledOnce();
  });

  it("Solicitar acceso está deshabilitado por ahora", () => {
    const wrapper = mountView(AccessDeniedView);

    expect(wrapper.get('[data-testid="access-denied-request"]').attributes("disabled")).toBeDefined();
  });
});

describe("router", () => {
  it("sin sesión lleva a la página de inicio (no directo al login) y recuerda a dónde iba", async () => {
    await router.push("/jugadores");

    expect(router.currentRoute.value.name).toBe("Welcome");
    expect(sessionStorage.getItem("redirect_after_login")).toBe("/jugadores");
    expect(login).not.toHaveBeenCalled();
  });

  it("las páginas públicas no piden sesión", async () => {
    await router.push("/sin-acceso");

    expect(router.currentRoute.value.name).toBe("AccessDenied");
  });
});
