import { shallowRef } from "vue";

// Lo que se ve en pantalla es la copia guardada, por falta de conexión: lo avisa la vista y lo muestra la campana.
export interface OfflineCopy {
  savedAt: string,
  retry: () => Promise<unknown>,
}

const offlineCopy = shallowRef<OfflineCopy | null>(null);

export const useOfflineCopy = () => offlineCopy;
