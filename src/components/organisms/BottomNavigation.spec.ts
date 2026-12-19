import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// El v-menu (VOverlay) necesita visualViewport para calcular posiciones: sin él, jsdom falla.
// Mismo arreglo que usan BoardGamesView.spec.ts y PlayersView.spec.ts.
globalThis.visualViewport = {
  width: 390,
  height: 800,
  scale: 1,
  offsetLeft: 0,
  offsetTop: 0,
  pageLeft: 0,
  pageTop: 0,
  addEventListener: () => {},
  removeEventListener: () => {},
  onresize: null,
  onscroll: null,
  dispatchEvent: (_event: Event) => true,
} as any;

import { mount, flushPromises, RouterLinkStub } from "@vue/test-utils";
import { nextTick } from "vue";
import { createVuetifyForTest } from "@/tests/utils/createVuetifyForTest";
import { createPinia, setActivePinia } from "pinia";
import {
  VBtn,
  VCard,
  VCardTitle,
  VList,
  VListItem,
  VListItemTitle,
  VAvatar,
  VDivider,
  VTooltip,
} from "vuetify/components";
import { router } from "@/tests/utils/createRouterMock";
import BottomNavigation from "./BottomNavigation.vue";
import { useAuthStore } from "@/stores/AuthStore";
import { logout } from "@/utils/auth";
import type { VueWrapper } from "@vue/test-utils";

vi.mock("@/utils/auth", () => ({
  logout: vi.fn().mockResolvedValue(undefined),
  refreshToken: vi.fn(),
  revokeRefreshToken: vi.fn(),
  login: vi.fn(),
  handleCallback: vi.fn(),
}));

const vuetify = createVuetifyForTest({
  VBtn,
  VCard,
  VCardTitle,
  VList,
  VListItem,
  VListItemTitle,
  VAvatar,
  VDivider,
  VTooltip,
});

const pinia = createPinia();

// Stub del v-menu: renderiza el activador siempre y el contenido solo con modelValue true.
// El menú real (VOverlay) vive fuera del árbol del wrapper y es difícil de consultar en jsdom.
const VMenuStub = {
  props: ["modelValue"],
  emits: ["update:modelValue"],
  template: `
    <div class="v-menu-stub">
      <slot name="activator" :props="{ onClick: () => $emit('update:modelValue', !modelValue) }" />
      <div v-if="modelValue" data-testid="user-menu-content"><slot /></div>
    </div>
  `,
};

const testUser = {
  name: "Ana Pérez",
  username: "ana",
  email: "ana@example.com",
};

const mountNav = () =>
  mount(BottomNavigation, {
    global: {
      plugins: [vuetify, pinia],
      stubs: {
        // VBottomNavigation necesita el layout inyectado de Vuetify (VApp): fuera de una VApp falla en jsdom.
        "v-bottom-navigation": {
          template: `<div v-bind="$attrs"><slot /></div>`,
        },
        "v-menu": VMenuStub,
        RouterLink: RouterLinkStub,
      },
    },
  });

const setup = (user: typeof testUser | null = testUser) => {
  setActivePinia(pinia);
  const authStore = useAuthStore();
  // setUser(null) limpia el usuario del test anterior (el store vive entre tests)
  authStore.setUser(user);
  const wrapper = mountNav();
  return { wrapper, authStore };
};

const openMenu = async (wrapper: VueWrapper<any>) => {
  await wrapper.get('[data-testid="user-menu-btn"]').trigger("click");
  await nextTick();
};

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("BottomNavigation", () => {
  it("muestra los tres botones de navegación", () => {
    const { wrapper } = setup();

    const buttons = wrapper.findAll('[data-testid="bottom-nav-button"]');
    const labels = buttons.map((b) => b.attributes("aria-label"));

    expect(labels).toEqual(["Ludoteca", "Jugadores", "Partidas"]);
  });

  it("muestra la inicial del usuario en el avatar con aria-label", () => {
    const { wrapper } = setup();

    const avatarBtn = wrapper.get('[data-testid="user-menu-btn"]');
    expect(avatarBtn.attributes("aria-label")).toBe("Menú de usuario");
    expect(avatarBtn.text()).toBe("A");
  });

  it("sin usuario muestra '?' en el avatar", () => {
    const { wrapper } = setup(null);

    expect(wrapper.get('[data-testid="user-menu-btn"]').text()).toBe("?");
  });

  it("muestra el usuario persistido en localStorage sin volver a loguearse", () => {
    // Simula la recarga de la app: el store arranca vacío, solo hay datos en localStorage
    localStorage.setItem("user", JSON.stringify(testUser));
    const reloadPinia = createPinia();
    setActivePinia(reloadPinia);
    const wrapper = mount(BottomNavigation, {
      global: {
        plugins: [vuetify, reloadPinia],
        stubs: {
          "v-bottom-navigation": {
            template: `<div v-bind="$attrs"><slot /></div>`,
          },
          "v-menu": VMenuStub,
          RouterLink: RouterLinkStub,
        },
      },
    });

    expect(wrapper.get('[data-testid="user-menu-btn"]').text()).toBe("A");
    expect(useAuthStore().user).toEqual(testUser);
  });

  it("el botón del avatar es verde como los demás y el círculo tiene color determinista", () => {
    const { wrapper } = setup();
    const buttons = wrapper.findAll('[data-testid="bottom-nav-button"]');
    const avatarBtn = wrapper.get('[data-testid="user-menu-btn"]');

    // Mismo estilo que Ludoteca/Jugadores/Partidas: flat y color primary
    expect(avatarBtn.classes()).toContain("bg-primary");
    expect(avatarBtn.classes()).toContain("v-btn--variant-flat");
    expect(avatarBtn.classes().filter((c) => c.startsWith("bg-")))
      .toEqual(buttons[0].classes().filter((c) => c.startsWith("bg-")));

    // El círculo con la inicial va centrado en el botón, con color determinista
    const circle1 = wrapper.get('[data-testid="user-avatar-circle"]');
    const style1 = circle1.attributes("style");

    const { wrapper: wrapper2 } = setup();
    const style2 = wrapper2.get('[data-testid="user-avatar-circle"]').attributes("style");

    // jsdom normaliza hsl() a rgb(): verificamos que sea igual entre montajes y que tenga color
    expect(style1).toBe(style2);
    expect(style1).toContain("background-color");
    expect(circle1.text()).toBe("A");
  });

  it("al tocar el avatar se abre el menú con las opciones de perfil", async () => {
    const { wrapper } = setup();

    expect(wrapper.find('[data-testid="user-menu-content"]').exists()).toBe(false);

    await openMenu(wrapper);

    expect(wrapper.find('[data-testid="user-menu-content"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="menu-theme-toggler"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="menu-account"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="menu-account"]').text()).toContain("Mi cuenta");
    expect(wrapper.find('[data-testid="menu-logout"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="menu-logout"]').text()).toContain("Cerrar sesión");
    // Muestra los datos del usuario en el encabezado del menú
    expect(wrapper.find('[data-testid="user-menu-content"]').text()).toContain("Ana Pérez");
    expect(wrapper.find('[data-testid="user-menu-content"]').text()).toContain("ana@example.com");
  });

  it("'Mi cuenta' navega a /mi-cuenta", async () => {
    const { wrapper } = setup();

    await openMenu(wrapper);

    const accountItem = wrapper
      .findAllComponents({ name: "VListItem" })
      .find((c) => c.attributes("data-testid") === "menu-account");
    expect(accountItem).toBeTruthy();
    expect(accountItem!.props("to")).toBe("/mi-cuenta");
  });

  it("cerrar sesión llama a logout y cierra el menú", async () => {
    const { wrapper } = setup();

    await openMenu(wrapper);
    await wrapper.get('[data-testid="menu-logout"]').trigger("click");
    await flushPromises();

    expect(vi.mocked(logout)).toHaveBeenCalledOnce();
    expect(wrapper.find('[data-testid="user-menu-content"]').exists()).toBe(false);
  });

  it("el item de tema cambia el tema actual", async () => {
    const { wrapper } = setup();
    // Tema por defecto en tests: darkTheme
    await openMenu(wrapper);

    const themeItem = wrapper.get('[data-testid="menu-theme-toggler"]');
    expect(themeItem.text()).toContain("Modo claro");

    await themeItem.trigger("click");
    await nextTick();

    expect(wrapper.get('[data-testid="menu-theme-toggler"]').text()).toContain("Modo oscuro");
  });

  it("renderiza el ThemeToggler de desktop (oculto en móvil)", () => {
    const { wrapper } = setup();

    // Va envuelto en un div con d-none d-md-flex: la clase pierde si va directo en ThemeToggler
    const hidden = wrapper.find(".d-none.d-md-flex");
    expect(hidden.exists()).toBe(true);
    expect(hidden.findComponent({ name: "ThemeToggler" }).exists()).toBe(true);
  });

  it("la barra tiene role='navigation' y aria-label", () => {
    const { wrapper } = setup();

    const nav = wrapper.get(".bottom-nav");
    expect(nav.attributes("role")).toBe("navigation");
    expect(nav.attributes("aria-label")).toBe("Navegación móvil");
  });
});
