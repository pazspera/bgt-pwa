import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import { VBtn } from "vuetify/components";
import { createVuetifyForTest } from "@/tests/utils/createVuetifyForTest";
import BottomNavigation from "./BottomNavigation.vue";

const vuetify = createVuetifyForTest({ VBtn });

const mountNav = () =>
  mount(BottomNavigation, {
    global: {
      plugins: [vuetify],
      stubs: {
        // VBottomNavigation necesita el layout inyectado de Vuetify (VApp): fuera de una VApp falla en jsdom.
        "v-bottom-navigation": {
          template: `<div v-bind="$attrs"><slot /></div>`,
        },
      },
    },
  });

describe("BottomNavigation", () => {
  it("muestra solo los tres botones de navegación", () => {
    const labels = mountNav().findAllComponents(VBtn).map((b) => b.attributes("aria-label"));

    expect(labels).toEqual(["Ludoteca", "Jugadores", "Partidas"]);
  });

  it("la barra tiene role='navigation' y aria-label", () => {
    const nav = mountNav().get(".bottom-nav");

    expect(nav.attributes("role")).toBe("navigation");
    expect(nav.attributes("aria-label")).toBe("Navegación móvil");
  });
});
