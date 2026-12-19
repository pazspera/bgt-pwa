import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";
import { ref } from "vue";
import { VBtn, VCard, VSheet } from "vuetify/components";
import { createVuetifyForTest } from "@/tests/utils/createVuetifyForTest";
import NotificationBell from "./NotificationBell.vue";

const installMode = ref<"button" | "steps" | null>(null);
const install = vi.fn();
vi.mock("@/composables/useInstallPrompt", () => ({ useInstallPrompt: () => ({ installMode, install }) }));

const vuetify = createVuetifyForTest({ VBtn, VCard, VSheet });

const mountBell = (compact = true) => mount(NotificationBell, {
  props: { compact },
  global: {
    plugins: [vuetify],
    stubs: {
      "v-bottom-sheet": { props: ["modelValue"], template: `<div v-if="modelValue"><slot/></div>` },
      "v-menu": {
        props: ["modelValue"], emits: ["update:modelValue"],
        template: `<div><slot name="activator" :props="{ onClick: () => $emit('update:modelValue', !modelValue) }" /><div v-if="modelValue"><slot/></div></div>`,
      },
    },
  },
});
type Wrapper = ReturnType<typeof mountBell>;
const has = (wrapper: Wrapper, id: string) => wrapper.find(`[data-testid="${id}"]`).exists();
const click = (wrapper: Wrapper, id: string) => wrapper.get(`[data-testid="${id}"]`).trigger("click");

describe("NotificationBell", () => {
  beforeEach(() => {
    localStorage.clear();
    installMode.value = null;
    install.mockReset().mockResolvedValue(true);
    vi.spyOn(window.history, "back").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("sin notificaciones no hay punto y lo dice", async () => {
    const wrapper = mountBell();
    expect(has(wrapper, "notifications-unread")).toBe(false);

    await click(wrapper, "notifications-btn");
    expect(has(wrapper, "notifications-sheet")).toBe(true);
    expect(has(wrapper, "notifications-empty")).toBe(true);
  });

  it("al abrir se marca como leída, también después de recargar, y sigue en la lista", async () => {
    const wrapper = mountBell();
    installMode.value = "button";
    await flushPromises();
    expect(has(wrapper, "notifications-unread")).toBe(true);

    await click(wrapper, "notifications-btn");
    expect(has(wrapper, "notifications-unread")).toBe(false);
    expect(has(wrapper, "notification-install")).toBe(true);

    const reloaded = mountBell();
    expect(has(reloaded, "notifications-unread")).toBe(false);
    await click(reloaded, "notifications-btn");
    expect(has(reloaded, "notification-install")).toBe(true);
  });

  it("Instalar abre el instalador y cierra la hoja", async () => {
    installMode.value = "button";
    const wrapper = mountBell();
    await click(wrapper, "notifications-btn");
    await click(wrapper, "btn-install");
    await flushPromises();

    expect(install).toHaveBeenCalledOnce();
    expect(has(wrapper, "notifications-sheet")).toBe(false);
  });

  it("Ahora no la saca y no vuelve", async () => {
    installMode.value = "button";
    const wrapper = mountBell();
    await click(wrapper, "notifications-btn");
    await click(wrapper, "btn-dismiss-install");
    expect(has(wrapper, "notifications-empty")).toBe(true);

    const reloaded = mountBell();
    expect(has(reloaded, "notifications-unread")).toBe(false);
    await click(reloaded, "notifications-btn");
    expect(has(reloaded, "notifications-empty")).toBe(true);
  });

  it("iPhone: muestra los pasos, sin botón de instalar", async () => {
    installMode.value = "steps";
    const wrapper = mountBell();
    await click(wrapper, "notifications-btn");

    expect(has(wrapper, "install-steps")).toBe(true);
    expect(has(wrapper, "btn-install")).toBe(false);
  });

  it("en pantallas grandes se abre en un menú, sin tocar el historial", async () => {
    const pushState = vi.spyOn(window.history, "pushState");
    const wrapper = mountBell(false);
    await click(wrapper, "notifications-btn");

    expect(has(wrapper, "notifications-menu")).toBe(true);
    expect(has(wrapper, "notifications-sheet")).toBe(false);
    expect(pushState).not.toHaveBeenCalled();
  });
});
