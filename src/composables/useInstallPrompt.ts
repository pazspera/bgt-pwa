import { computed, ref, shallowRef } from "vue";

// Evento de Chrome: la app se puede instalar. No está en los tipos de TypeScript.
export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>,
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>,
}

// Uno solo para toda la app: el evento llega una vez, quizás antes de que se monte algún componente.
const promptEvent = shallowRef<BeforeInstallPromptEvent | null>(null);
const installed = ref(false);

const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent)
  // los iPad nuevos se presentan como Mac
  || (navigator.userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1);
const isMobile = () => isIOS() || navigator.userAgent.includes("Android");

// Llamar al arrancar, antes de montar la app.
export function listenInstallPrompt() {
  installed.value = window.matchMedia?.("(display-mode: standalone)").matches === true
    || (navigator as { standalone?: boolean }).standalone === true;

  window.addEventListener("beforeinstallprompt", (event) => {
    if (!isMobile()) return; // en la computadora queda el ícono del navegador
    event.preventDefault();
    promptEvent.value = event as BeforeInstallPromptEvent;
  });
  window.addEventListener("appinstalled", () => {
    installed.value = true;
    promptEvent.value = null;
  });
}

export function useInstallPrompt() {
  // "button": el navegador deja abrir su instalador. "steps": iPhone, que no lo permite; hay que explicarlo.
  const installMode = computed<"button" | "steps" | null>(() => {
    if (installed.value) return null;
    if (promptEvent.value) return "button";
    return isIOS() ? "steps" : null;
  });

  // true si aceptó. El evento sirve una sola vez: si no acepta, Chrome puede mandar otro más adelante.
  const install = async () => {
    const event = promptEvent.value;
    if (!event) return false;

    promptEvent.value = null;
    await event.prompt();
    return (await event.userChoice).outcome === "accepted";
  };

  return { installMode, install };
}
