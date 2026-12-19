import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const ANDROID = "Mozilla/5.0 (Linux; Android 14) Chrome/140 Mobile Safari/537.36";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1";
const DESKTOP = "Mozilla/5.0 (X11; Linux x86_64) Chrome/140 Safari/537.36";

// El estado es de módulo: cada test lo carga de nuevo.
const setup = async (userAgent: string, standalone = false) => {
  vi.resetModules();
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue(userAgent);
  vi.stubGlobal("matchMedia", () => ({ matches: standalone }));
  const { listenInstallPrompt, useInstallPrompt } = await import("./useInstallPrompt");
  listenInstallPrompt();
  return useInstallPrompt();
};

const offerInstall = (outcome = "accepted") => {
  const event = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
    prompt: vi.fn().mockResolvedValue(undefined), userChoice: Promise.resolve({ outcome }),
  });
  window.dispatchEvent(event);
  return event;
};

describe("useInstallPrompt", () => {
  // Los listeners de window quedan de un test a otro: se sacan al terminar.
  let added: [string, any][] = [];
  beforeEach(() => {
    added = [];
    const add = window.addEventListener.bind(window);
    vi.spyOn(window, "addEventListener").mockImplementation((type: string, listener: any, options?: any) => {
      added.push([type, listener]);
      add(type, listener, options);
    });
  });
  afterEach(() => {
    added.forEach(([type, listener]) => window.removeEventListener(type, listener));
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("Android: espera a que Chrome lo ofrezca, y el evento se usa una sola vez", async () => {
    const { installMode, install } = await setup(ANDROID);
    expect(installMode.value).toBeNull();

    const event = offerInstall("dismissed");
    expect(installMode.value).toBe("button");

    expect(await install()).toBe(false);
    expect(event.prompt).toHaveBeenCalledOnce();
    expect(installMode.value).toBeNull();
    expect(await install()).toBe(false);
    expect(event.prompt).toHaveBeenCalledOnce();

    offerInstall();
    expect(await install()).toBe(true);
  });

  it("al quedar instalada deja de ofrecerse", async () => {
    const { installMode } = await setup(ANDROID);
    offerInstall();
    window.dispatchEvent(new Event("appinstalled"));

    expect(installMode.value).toBeNull();
  });

  it("iPhone: muestra los pasos, salvo que ya esté abierta como app", async () => {
    expect((await setup(IPHONE)).installMode.value).toBe("steps");
    expect((await setup(IPHONE, true)).installMode.value).toBeNull();
  });

  it("computadora: no se ofrece y queda el ícono del navegador", async () => {
    const { installMode } = await setup(DESKTOP);
    const event = offerInstall();

    expect(installMode.value).toBeNull();
    expect(event.defaultPrevented).toBe(false);
  });
});
