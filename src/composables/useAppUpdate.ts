import { computed, onScopeDispose, shallowRef } from "vue";
import { useRegisterSW } from "virtual:pwa-register/vue";

const CHECK_INTERVAL_MS = 60 * 60 * 1000;

// Uno solo para toda la app: lo registra App.vue y lo muestra la campana.
const serviceWorker = shallowRef<Pick<ReturnType<typeof useRegisterSW>, "needRefresh" | "updateServiceWorker"> | null>(null);

// Registra el service worker y busca versiones nuevas. No recarga sola: se perdería lo que la persona estuviera cargando.
export function registerAppUpdates() {
  let registration: ServiceWorkerRegistration | undefined;
  let lastCheck = Date.now();

  serviceWorker.value = useRegisterSW({
    onRegisteredSW(_url, newRegistration) {
      registration = newRegistration;
    },
  });

  // La app instalada puede quedar abierta días: al volver a ella se busca una versión nueva (una vez por hora).
  const checkForUpdate = () => {
    if (document.visibilityState !== "visible" || !registration) return;
    if (Date.now() - lastCheck < CHECK_INTERVAL_MS) return;
    lastCheck = Date.now();
    // Sin conexión falla: se vuelve a intentar la próxima vez.
    registration.update().catch(() => {});
  };

  document.addEventListener("visibilitychange", checkForUpdate);
  onScopeDispose(() => document.removeEventListener("visibilitychange", checkForUpdate));
}

export function useAppUpdate() {
  const updateAvailable = computed(() => serviceWorker.value?.needRefresh.value ?? false);
  const updateApp = () => serviceWorker.value?.updateServiceWorker();

  return { updateAvailable, updateApp };
}
