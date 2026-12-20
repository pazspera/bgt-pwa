import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { effectScope, ref, type EffectScope } from "vue";
import { registerAppUpdates, useAppUpdate } from "./useAppUpdate";

const sw = vi.hoisted(() => ({ needRefresh: null as any, update: vi.fn(), options: null as any }));
vi.mock("virtual:pwa-register/vue", () => ({
  useRegisterSW: (options: any) => {
    sw.options = options;
    return { needRefresh: sw.needRefresh, updateServiceWorker: sw.update };
  },
}));

describe("useAppUpdate", () => {
  let scope: EffectScope;

  beforeEach(() => {
    vi.useFakeTimers();
    sw.needRefresh = ref(false);
    sw.update.mockReset();
    scope = effectScope();
    scope.run(registerAppUpdates);
  });

  afterEach(() => {
    scope.stop();
    vi.useRealTimers();
  });

  it("avisa que hay una versión nueva, y solo actualiza cuando la persona lo pide", () => {
    const { updateAvailable, updateApp } = useAppUpdate();
    expect(updateAvailable.value).toBe(false);

    sw.needRefresh.value = true;
    expect(updateAvailable.value).toBe(true);
    expect(sw.update).not.toHaveBeenCalled();

    updateApp();
    expect(sw.update).toHaveBeenCalledOnce();
  });

  it("al volver a la app busca una versión nueva, como mucho una vez por hora", () => {
    const registration = { update: vi.fn().mockResolvedValue(undefined) };
    sw.options.onRegisteredSW("/sw.js", registration);

    document.dispatchEvent(new Event("visibilitychange"));
    expect(registration.update).not.toHaveBeenCalled();

    vi.advanceTimersByTime(61 * 60 * 1000);
    document.dispatchEvent(new Event("visibilitychange"));
    document.dispatchEvent(new Event("visibilitychange"));
    expect(registration.update).toHaveBeenCalledOnce();
  });
});
