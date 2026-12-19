import { ref, type Ref } from "vue";
import { getBoardgame } from "@/api/boardgameApiService";
import { removeBoardgameFromPrimary } from "@/api/collectionApiService";
import type { BoardgameDetailResponse } from "@/types/domain/collectionsApi";
import { API_ERROR_MESSAGES } from "@/constants/apiErrorMessages";
import { useAppSnackbar } from "./useAppSnackbar";

export function useBoardgameDetail(id: string) {
  const boardgame: Ref<BoardgameDetailResponse | null> = ref(null);
  const loading = ref(false);
  const error = ref<string | null>(null);
  const removing = ref(false);

  const { success, error: showError } = useAppSnackbar();

  const fetchDetail = async () => {
    loading.value = true;
    error.value = null;
    try {
      const data = await getBoardgame(id);
      boardgame.value = data;
    } catch (err) {
      error.value = err instanceof Error ? err.message : API_ERROR_MESSAGES.UNKNOWN_ERROR(err?.message);
      boardgame.value = null;
    } finally {
      loading.value = false;
    }
  };

  const removeFromLudoteca = async () => {
    if (!boardgame.value) return;
    removing.value = true;
    try {
      await removeBoardgameFromPrimary(boardgame.value!.id);
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : "No se pudo quitar el juego";
      return false;
    } finally {
      removing.value = false;
    }
  };

  return { boardgame, loading, error, removing, fetchDetail, removeFromLudoteca };
}