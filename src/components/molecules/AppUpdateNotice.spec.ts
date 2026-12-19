import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { mount } from "@vue/test-utils";
import { ref, nextTick } from "vue";

const sw = vi.hoisted(() => ({ needRefresh: null as any, update: vi.fn(), options: null as any }));
vi.mock("virtual:pwa-register/vue", () => ({
  useRegisterSW: (options: any) => {
    sw.options = options;
    return { needRefresh: sw.needRefresh, updateServiceWorker: sw.update };
  },
}));

import AppUpdateNotice from "./AppUpdateNotice.vue";

const mountNotice = () => mount(AppUpdateNotice, {
  global: {
    stubs: {
      VSnackbar: { template: `<div><slot /><slot name="actions" /></div>` },
      VBtn: { template: `<button><slot /></button>` },
    },
  },
});

describe("AppUpdateNotice", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    sw.needRefresh = ref(false);
    sw.update.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("no se ve si no hay versión nueva", () => {
    expect(mountNotice().find('[data-testid="app-update-notice"]').exists()).toBe(false);
  });

  it("solo actualiza cuando la persona lo pide", async () => {
    const wrapper = mountNotice();
    sw.needRefresh.value = true;
    await nextTick();
    expect(sw.update).not.toHaveBeenCalled();

    await wrapper.get('[data-testid="app-update-now"]').trigger("click");
    expect(sw.update).toHaveBeenCalledOnce();
  });

  it("'Después' lo cierra sin actualizar", async () => {
    sw.needRefresh.value = true;
    const wrapper = mountNotice();
    await wrapper.get('[data-testid="app-update-later"]').trigger("click");

    expect(wrapper.find('[data-testid="app-update-notice"]').exists()).toBe(false);
    expect(sw.update).not.toHaveBeenCalled();
  });

  it("al volver a la app busca una versión nueva, como mucho una vez por hora", () => {
    const wrapper = mountNotice();
    const registration = { update: vi.fn().mockResolvedValue(undefined) };
    sw.options.onRegisteredSW("/sw.js", registration);

    document.dispatchEvent(new Event("visibilitychange"));
    expect(registration.update).not.toHaveBeenCalled();

    vi.advanceTimersByTime(61 * 60 * 1000);
    document.dispatchEvent(new Event("visibilitychange"));
    document.dispatchEvent(new Event("visibilitychange"));
    expect(registration.update).toHaveBeenCalledOnce();
    wrapper.unmount();
  });
});
