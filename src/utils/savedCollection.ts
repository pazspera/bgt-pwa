import type { CollectionsListResponse } from "@/types/domain/collectionsApi";

// Última ludoteca cargada, para verla sin conexión. Es lo único de la API que queda en el dispositivo: va con el
// usuario al que pertenece y se borra al cerrar sesión (clearTokens y logout).
const KEY = "bgt_ludoteca_guardada";

export interface SavedCollection {
  savedAt: string;
  data: CollectionsListResponse;
}

// Identificador del usuario (claim sub del id_token). Solo separa las copias: no decide ningún permiso.
function currentUserId(): string | null {
  try {
    const payload = localStorage.getItem("id_token")!.split(".")[1];
    return JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/"))).sub || null;
  } catch {
    return null;
  }
}

export function saveCollection(data: CollectionsListResponse) {
  const userId = currentUserId();
  if (!userId) return;
  try {
    localStorage.setItem(KEY, JSON.stringify({ userId, savedAt: new Date().toISOString(), data }));
  } catch {
    // No entra en el almacenamiento: mejor ninguna copia que una vieja.
    clearSavedCollection();
  }
}

export function loadSavedCollection(): SavedCollection | null {
  const userId = currentUserId();
  if (!userId) return null;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (saved?.userId !== userId || !Array.isArray(saved.data?.games)) return null;
    return { savedAt: saved.savedAt, data: saved.data };
  } catch {
    return null;
  }
}

export function clearSavedCollection() {
  localStorage.removeItem(KEY);
}
