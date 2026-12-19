import { API_ERROR_MESSAGES } from "@/constants/apiErrorMessages";
import type { PlayerApiResponse, PlayersListResponse, CreatePlayerRequest, UpdatePlayerRequest } from "@/types/domain/playerApi";
import { apiClient } from "@/utils/apiClient";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

// Máximo por pedido que acepta la API (sin limit devuelve solo 10).
const PLAYERS_PAGE_SIZE = 100;

// Trae todos los jugadores, en los pedidos que hagan falta: la lista completa se usa para elegir
// quiénes jugaron y para no repetir nombres.
export async function getPlayers(sortBy: string = "created_at", order: string = "asc"): Promise<PlayersListResponse> {
  const players: PlayerApiResponse[] = [];

  try {
    while (true) {
      const params = new URLSearchParams({
        sortBy: sortBy,
        order: order,
        limit: String(PLAYERS_PAGE_SIZE),
        offset: String(players.length),
      })
      const response = await apiClient(`${API_BASE_URL}v1/players?${params.toString()}`, { method: "GET" });

      if(!response.ok) {
        throw new Error(API_ERROR_MESSAGES.GET_PLAYERS_FAILED(response.status));
      }

      const page: PlayersListResponse = await response.json();
      const data = page.data ?? [];
      players.push(...data);

      // Una página vacía también corta: el total puede cambiar entre un pedido y otro.
      if(data.length === 0 || players.length >= page.total) {
        return { ...page, offset: 0, data: players };
      }
    }
  } catch (error) {
    throw new Error(API_ERROR_MESSAGES.UNKNOWN_ERROR(error?.message));
  }
}

export async function getPlayer(id: string) {
  try {
    const response = await apiClient(`${API_BASE_URL}v1/players/${id}`, { method: "GET" });

    if(response.status === 404){
      throw new Error(API_ERROR_MESSAGES.GET_PLAYER_NOT_FOUND(id));
    }
  
    if(!response.ok){
      throw new Error(API_ERROR_MESSAGES.GET_PLAYER_FAILED(response.status, id));
    }
  
    const data: PlayerApiResponse = await response.json();
    return data;
  } catch(error) {
    throw new Error(API_ERROR_MESSAGES.UNKNOWN_ERROR(error?.message));
  }
}

export async function createPlayer(newPlayer: CreatePlayerRequest) {
  try {
    const response = await apiClient(`${API_BASE_URL}v1/players`, {
      method: "POST",
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newPlayer),
    });

    if(response.status === 400) {
      throw new Error(API_ERROR_MESSAGES.CREATE_PLAYER_ERROR(400));
    }
    
    if(response.status === 409) {
      throw new Error(API_ERROR_MESSAGES.PLAYER_USER_TAKEN);
    }

    if(!response.ok) {
      throw new Error(API_ERROR_MESSAGES.CREATE_PLAYER_ERROR(response.status));
    }
    
    const data = await response.json();
    return data;
  } catch (error) {
    throw new Error(API_ERROR_MESSAGES.UNKNOWN_ERROR(error?.message));
  }
}

export async function updatePlayer(id: string, updatedData: UpdatePlayerRequest) {
  try {
    const response = await apiClient(`${API_BASE_URL}v1/players/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updatedData),
    });

    if(response.status === 204) {
      return true;
    }

    if(response.status === 400) {
      throw new Error(API_ERROR_MESSAGES.UPDATE_PLAYER_ERROR(400));
    }

    if(response.status === 404) {
      throw new Error(API_ERROR_MESSAGES.UPDATE_PLAYER_NOT_FOUND(404, id));
    }

    if(!response.ok) {
      throw new Error(API_ERROR_MESSAGES.UPDATE_PLAYER_ERROR(500));
    }

    const data = await response.json();
    return data;
  } catch (error) {
    throw new Error(API_ERROR_MESSAGES.UNKNOWN_ERROR(error?.message));
  }
}

// Vincula el jugador a un usuario de BGT. Vale para todas sus partidas: apuntan al jugador.
export async function linkPlayer(id: string, userId: string): Promise<PlayerApiResponse> {
  try {
    const response = await apiClient(`${API_BASE_URL}v1/players/${id}/user`, {
      method: "PUT",
      body: JSON.stringify({ user_id: userId }),
    });

    if(response.status === 409) {
      throw new Error(API_ERROR_MESSAGES.PLAYER_USER_TAKEN);
    }

    if(!response.ok) {
      throw new Error(API_ERROR_MESSAGES.LINK_PLAYER_ERROR(response.status));
    }

    return await response.json();
  } catch (error) {
    throw new Error(API_ERROR_MESSAGES.UNKNOWN_ERROR(error?.message));
  }
}

export async function unlinkPlayer(id: string): Promise<PlayerApiResponse> {
  try {
    const response = await apiClient(`${API_BASE_URL}v1/players/${id}/user`, { method: "DELETE" });

    if(!response.ok) {
      throw new Error(API_ERROR_MESSAGES.UNLINK_PLAYER_ERROR(response.status));
    }

    return await response.json();
  } catch (error) {
    throw new Error(API_ERROR_MESSAGES.UNKNOWN_ERROR(error?.message));
  }
}

export async function deletePlayer(id: string) {
  try {
    const response = await apiClient(`${API_BASE_URL}v1/players/${id}`, { method: "DELETE" });

    if(response.status === 404) {
      throw new Error(API_ERROR_MESSAGES.DELETE_PLAYER_NOT_FOUND(id));
    }
    
    if(response.status !== 200 && response.status !== 204) {
      throw new Error(API_ERROR_MESSAGES.DELETE_PLAYER_ERROR(response.status, id));
    }

    return true;
  } catch (error) {
    throw new Error(API_ERROR_MESSAGES.UNKNOWN_ERROR(error?.message));
  }
}
