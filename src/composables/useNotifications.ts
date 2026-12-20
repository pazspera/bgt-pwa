import { computed, ref } from "vue";
import { useAppUpdate } from "@/composables/useAppUpdate";
import { useInstallPrompt } from "@/composables/useInstallPrompt";
import { useOfflineCopy } from "@/composables/useOfflineCopy";
import { INSTALL_TEXT, OFFLINE_TEXT, UPDATE_TEXT } from "@/constants/ui_text/Notifications";
import { formatDate } from "@/utils/formatters";

export interface NotificationAction {
  id: string,
  label: string,
  primary?: boolean,
  // Cierra la lista al terminar.
  closes?: boolean,
  run: () => unknown,
}

// Por ahora solo las que genera la app. Las de la API se suman a esta misma lista (docs/funcionalidades/notificaciones.md).
export interface AppNotification {
  id: string,
  type: "offline" | "update" | "install",
  title: string,
  text: string,
  read: boolean,
  actions: NotificationAction[],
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

// Las demás hablan de este momento: lo leído vale hasta recargar.
const readIds = ref<string[]>([]);

export function useNotifications() {
  const { installMode, install } = useInstallPrompt();
  const { updateAvailable, updateApp } = useAppUpdate();
  const offlineCopy = useOfflineCopy();
  const installState = ref(loadInstallState());

  const setInstallState = (state: "read" | "dismissed") => {
    installState.value = state;
    try {
      localStorage.setItem(INSTALL_KEY, state);
    } catch { /* sin lugar: vale hasta recargar */ }
  }

  const notifications = computed<AppNotification[]>(() => {
    const list: AppNotification[] = [];

    if (offlineCopy.value) {
      const { savedAt, retry } = offlineCopy.value;
      // Con la fecha de la copia: volver a la ludoteca con la misma no la marca como nueva.
      const id = `offline-${savedAt}`;
      list.push({
        id, type: "offline", title: OFFLINE_TEXT.TITLE, text: OFFLINE_TEXT.TEXT(formatDate(savedAt)), read: readIds.value.includes(id),
        // La red puede volver antes de que se llegue al servidor (VPN).
        actions: [{ id: "retry", label: OFFLINE_TEXT.RETRY, primary: true, run: retry }],
      });
    }

    if (updateAvailable.value) {
      list.push({
        id: "update", type: "update", title: UPDATE_TEXT.TITLE, text: UPDATE_TEXT.TEXT, read: readIds.value.includes("update"),
        actions: [{ id: "update", label: UPDATE_TEXT.UPDATE, primary: true, closes: true, run: updateApp }],
      });
    }

    if (installMode.value && installState.value !== "dismissed") {
      const canInstall = installMode.value === "button";
      list.push({
        id: "install", type: "install", title: INSTALL_TEXT.TITLE,
        text: canInstall ? INSTALL_TEXT.TEXT : `${INSTALL_TEXT.TEXT} ${INSTALL_TEXT.STEPS}`,
        read: installState.value === "read",
        actions: [
          ...(canInstall ? [{ id: "install", label: INSTALL_TEXT.INSTALL, primary: true, closes: true, run: install }] : []),
          { id: "dismiss-install", label: INSTALL_TEXT.DISMISS, run: () => setInstallState("dismissed") },
        ],
      });
    }

    return list;
  });
  const hasUnread = computed(() => notifications.value.some(({ read }) => !read));

  const markAllRead = () => {
    for (const { id, type } of notifications.value.filter(({ read }) => !read)) {
      if (type === "install") setInstallState("read");
      else readIds.value.push(id);
    }
  }

  return { notifications, hasUnread, markAllRead };
}
