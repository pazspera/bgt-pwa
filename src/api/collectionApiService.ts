import type { CollectionsApiResponse, CollectionsListResponse } from "@/types/domain/collectionsApi";
import { API_ERROR_MESSAGES } from "@/constants/apiErrorMessages";
import { apiClient } from "@/utils/apiClient";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

export async function getCollections() {
  try {
    const response = await apiClient(`${API_BASE_URL}v1/collections/primary/games`, { method: "GET" });
    
    if(!response.ok) {
      throw new Error(API_ERROR_MESSAGES.GET_COLLECTIONS_FAILED(response.status));
    }

    // no estoy llamando a la propiedad games pero me devuelve solo eso 
    const data: CollectionsListResponse = await response.json();
    return data;
  } catch (err) {
    throw new Error(API_ERROR_MESSAGES.UNKNOWN_ERROR(err?.message));
  }
}

// Agrega un juego a la ludoteca principal. La API la crea si el usuario no tiene (y si el juego
// ya estaba, responde 200 sin duplicarlo), así que un doble toque no duplica nada.
export async function addBoardgameToPrimary(boardgameId: string) {
  try {
    const response = await apiClient(`${API_BASE_URL}v1/collections/primary/games`, {
      method: "POST",
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ boardgame_id: boardgameId }),
    });

    if (!response.ok) {
      throw new Error(API_ERROR_MESSAGES.ADD_BOARDGAME_TO_COLLECTION_FAILED(response.status));
    }
  } catch (err) {
    throw new Error(API_ERROR_MESSAGES.UNKNOWN_ERROR(err?.message));
  }
}

// Quita un juego de la ludoteca principal. La API ya tiene el endpoint DELETE /collections/{id}/games/{game_id}.
export async function removeBoardgameFromPrimary(boardgameId: string) {
  try {
    const response = await apiClient(`${API_BASE_URL}v1/collections/primary/games/${boardgameId}`, {
      method: "DELETE",
    });

    if (!response.ok) {
      if (response.status === 404) {
        throw new Error(API_ERROR_MESSAGES.REMOVE_BOARDGAME_NOT_FOUND);
      }
      throw new Error(API_ERROR_MESSAGES.REMOVE_BOARDGAME_FAILED(response.status));
    }
  } catch (err) {
    throw new Error(API_ERROR_MESSAGES.UNKNOWN_ERROR(err?.message));
  }
}