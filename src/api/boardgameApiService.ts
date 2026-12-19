import type { BoardgameSearchResult, BoardgameDetailResponse } from "@/types/domain/collectionsApi";
import { API_ERROR_MESSAGES } from "@/constants/apiErrorMessages";
import { apiClient } from "@/utils/apiClient";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

const SEARCH_LIMIT = 20;

// Busca juegos del catálogo por nombre. El signal permite cancelar la búsqueda anterior
// (el buscador descarta las respuestas viejas).
export async function searchBoardgames(name: string, signal?: AbortSignal): Promise<BoardgameSearchResult[]> {
  const params = new URLSearchParams({
    name,
    limit: String(SEARCH_LIMIT),
  });

  try {
    const response = await apiClient(`${API_BASE_URL}v1/boardgames?${params.toString()}`, {
      method: "GET",
      signal,
    });

    if (!response.ok) {
      throw new Error(API_ERROR_MESSAGES.SEARCH_BOARDGAMES_FAILED(response.status));
    }

    const data = await response.json();
    return data.data ?? [];
  } catch (error) {
    // La cancelación no es un error: la propaga tal cual para que quien canceló la descarte.
    if (error?.name === "AbortError") {
      throw error;
    }
    throw new Error(API_ERROR_MESSAGES.UNKNOWN_ERROR(error?.message));
  }
}

// Obtiene el detalle completo de un juego (incluye campos de boardgame_details).
export async function getBoardgame(id: string, signal?: AbortSignal): Promise<BoardgameDetailResponse> {
  try {
    const response = await apiClient(`${API_BASE_URL}v1/boardgames/${id}`, {
      method: "GET",
      signal,
    });

    if (!response.ok) {
      if (response.status === 404) {
        throw new Error(API_ERROR_MESSAGES.GET_BOARDGAME_NOT_FOUND(id));
      }
      throw new Error(API_ERROR_MESSAGES.GET_BOARDGAME_FAILED(response.status, id));
    }

    const data = await response.json();
    return data;
  } catch (error) {
    if (error?.name === "AbortError") {
      throw error;
    }
    throw new Error(API_ERROR_MESSAGES.UNKNOWN_ERROR(error?.message));
  }
}