import { getCurrentScope, onScopeDispose, ref, toValue, type MaybeRefOrGetter, type Ref } from "vue";
import { getBoardgame } from "@/api/boardgameApiService";
import { removeBoardgame } from "@/api/collectionApiService";
import type { BoardgameDetailResponse } from "@/types/domain/collectionsApi";
import { API_ERROR_MESSAGES } from "@/constants/apiErrorMessages";

// El id puede ser un ref o un getter: cada fetchDetail pide el juego actual.
export function useBoardgameDetail(id: MaybeRefOrGetter<string>) {
  const boardgame: Ref<BoardgameDetailResponse | null> = ref(null);
  const loading: Ref<boolean> = ref(false);
  const error: Ref<string | null> = ref(null);
  const removing: Ref<boolean> = ref(false);
  const removeError: Ref<string | null> = ref(null);

  let currentController: AbortController | null = null;

  const fetchDetail = async () => {
    // Cancela el pedido anterior: su respuesta, si llega tarde, se descarta.
    currentController?.abort();
    const controller = new AbortController();
    currentController = controller;

    loading.value = true;
    error.value = null;
    boardgame.value = null;
    try {
      const data = await getBoardgame(toValue(id), controller.signal);
      if (currentController !== controller) return;
      boardgame.value = data;
    } catch (err) {
      if (currentController !== controller) return;
      error.value = API_ERROR_MESSAGES.UNKNOWN_ERROR(err?.message);
    } finally {
      if (currentController === controller) loading.value = false;
    }
  };

  // Devuelve si se pudo quitar; si no, el motivo queda en removeError.
  const removeFromLudoteca = async (collectionId: string): Promise<boolean> => {
    if (!boardgame.value || removing.value) return false;

    removing.value = true;
    removeError.value = null;
    try {
      await removeBoardgame(collectionId, boardgame.value.id);
      return true;
    } catch (err) {
      removeError.value = API_ERROR_MESSAGES.UNKNOWN_ERROR(err?.message);
      return false;
    } finally {
      removing.value = false;
    }
  };

  if (getCurrentScope()) {
    onScopeDispose(() => {
      currentController?.abort();
      currentController = null;
    });
  }

  return { boardgame, loading, error, removing, removeError, fetchDetail, removeFromLudoteca };
}
