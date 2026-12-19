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
    // cause: quien llama distingue la falta de conexión (TypeError de fetch) de un error de la API.
    throw new Error(API_ERROR_MESSAGES.UNKNOWN_ERROR(err?.message), { cause: err });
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

// Quita un juego de una ludoteca. La API pide el id real de la ludoteca (no acepta "primary") y
// responde 204 también si el juego no estaba.
export async function removeBoardgame(collectionId: string, boardgameId: string) {
  try {
    const response = await apiClient(`${API_BASE_URL}v1/collections/${collectionId}/games/${boardgameId}`, {
      method: "DELETE",
    });

    if (!response.ok) {
      throw new Error(API_ERROR_MESSAGES.REMOVE_BOARDGAME_FAILED(response.status));
    }
  } catch (err) {
    throw new Error(API_ERROR_MESSAGES.UNKNOWN_ERROR(err?.message));
  }
}
