import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { mount, flushPromises, enableAutoUnmount } from "@vue/test-utils";
import { ref } from "vue";
import { VBtn, VCard, VSheet } from "vuetify/components";
import { createVuetifyForTest } from "@/tests/utils/createVuetifyForTest";
import { useOfflineCopy } from "@/composables/useOfflineCopy";
import { INSTALL_TEXT, OFFLINE_TEXT } from "@/constants/ui_text/Notifications";
import NotificationBell from "./NotificationBell.vue";

const installMode = ref<"button" | "steps" | null>(null);
const install = vi.fn();
vi.mock("@/composables/useInstallPrompt", () => ({ useInstallPrompt: () => ({ installMode, install }) }));

const updateAvailable = ref(false);
const updateApp = vi.fn();
vi.mock("@/composables/useAppUpdate", () => ({ useAppUpdate: () => ({ updateAvailable, updateApp }) }));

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

// Lo leído es compartido: una campana abierta de otro test lo marcaría.
enableAutoUnmount(afterEach);

describe("NotificationBell", () => {
  beforeEach(() => {
    localStorage.clear();
    installMode.value = null;
    updateAvailable.value = false;
    useOfflineCopy().value = null;
    updateApp.mockReset();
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

    expect(wrapper.get('[data-testid="notification-install"]').text()).toContain(INSTALL_TEXT.STEPS);
    expect(has(wrapper, "btn-install")).toBe(false);
  });

  it("sin conexión: Reintentar vuelve a pedir y, si sigue igual, el aviso queda", async () => {
    const retry = vi.fn().mockResolvedValue(undefined);
    const wrapper = mountBell();
    useOfflineCopy().value = { savedAt: "2026-12-10T12:00:00Z", retry };
    await flushPromises();
    expect(has(wrapper, "notifications-unread")).toBe(true);

    await click(wrapper, "notifications-btn");
    expect(wrapper.get('[data-testid="notification-offline"]').text()).toContain(OFFLINE_TEXT.TEXT("10/12/2026"));
    await click(wrapper, "btn-retry");
    await flushPromises();
    expect(retry).toHaveBeenCalledOnce();
    expect(has(wrapper, "notification-offline")).toBe(true);

    // Volver a entrar con la misma copia no la marca como nueva; una copia más nueva, sí.
    useOfflineCopy().value = null;
    await wrapper.get('[data-testid="btn-close-notifications"]').trigger("click");
    useOfflineCopy().value = { savedAt: "2026-12-10T12:00:00Z", retry };
    await flushPromises();
    expect(has(wrapper, "notifications-unread")).toBe(false);
    useOfflineCopy().value = { savedAt: "2026-12-11T12:00:00Z", retry };
    await flushPromises();
    expect(has(wrapper, "notifications-unread")).toBe(true);
  });

  it("versión nueva: leerla no la saca, y Actualizar la aplica", async () => {
    const wrapper = mountBell();
    updateAvailable.value = true;
    await flushPromises();
    expect(has(wrapper, "notifications-unread")).toBe(true);

    await click(wrapper, "notifications-btn");
    await click(wrapper, "btn-close-notifications");
    expect(has(wrapper, "notifications-unread")).toBe(false);
    expect(updateApp).not.toHaveBeenCalled();

    await click(wrapper, "notifications-btn");
    await click(wrapper, "btn-update");
    expect(updateApp).toHaveBeenCalledOnce();
  });

  it("lo que llega con la lista abierta queda leído", async () => {
    const wrapper = mountBell();
    await click(wrapper, "notifications-btn");
    useOfflineCopy().value = { savedAt: "2026-12-12T12:00:00Z", retry: vi.fn() };
    await flushPromises();

    expect(has(wrapper, "notification-offline")).toBe(true);
    expect(has(wrapper, "notifications-unread")).toBe(false);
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
