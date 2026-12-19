import { computed, ref } from "vue";
import { useInstallPrompt } from "@/composables/useInstallPrompt";

// Por ahora solo las que genera la app. Las de la API se suman a esta misma lista (docs/funcionalidades/notificaciones.md).
export interface AppNotification {
  id: string,
  type: "install",
  read: boolean,
}

// La de instalar es de este dispositivo: lo que se hizo con ella se guarda acá, no en la cuenta.
const INSTALL_KEY = "install_notification";

const loadInstallState = () => {
  try {
    return localStorage.getItem(INSTALL_KEY);
  } catch {
    return null;
  }
}

export function useNotifications() {
  const { installMode } = useInstallPrompt();
  const installState = ref(loadInstallState());

  const setInstallState = (state: "read" | "dismissed") => {
    installState.value = state;
    try {
      localStorage.setItem(INSTALL_KEY, state);
    } catch { /* sin lugar: vale hasta recargar */ }
  }

  const notifications = computed<AppNotification[]>(() => installMode.value && installState.value !== "dismissed"
    ? [{ id: "install", type: "install", read: installState.value === "read" }]
    : []);
  const hasUnread = computed(() => notifications.value.some(({ read }) => !read));

  const markAllRead = () => {
    if (hasUnread.value) setInstallState("read");
  }
  const dismissInstall = () => setInstallState("dismissed");

  return { notifications, hasUnread, markAllRead, dismissInstall };
}
