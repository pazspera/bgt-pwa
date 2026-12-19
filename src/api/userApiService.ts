import { API_ERROR_MESSAGES } from "@/constants/apiErrorMessages";
import type { UserSearchResult } from "@/types/domain/userApi";
import { apiClient } from "@/utils/apiClient";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

// Busca usuarios de BGT por nombre o username (la API pide 2 letras y devuelve hasta 10).
export async function searchUsers(term: string, signal?: AbortSignal): Promise<UserSearchResult[]> {
  const params = new URLSearchParams({ q: term });

  try {
    const response = await apiClient(`${API_BASE_URL}v1/users/search?${params.toString()}`, { method: "GET", signal });

    if (!response.ok) {
      throw new Error(API_ERROR_MESSAGES.SEARCH_USERS_FAILED(response.status));
    }

    return await response.json();
  } catch (error) {
    // La cancelación no es un error: la propaga tal cual para que quien canceló la descarte.
    if (error?.name === "AbortError") {
      throw error;
    }
    throw new Error(API_ERROR_MESSAGES.UNKNOWN_ERROR(error?.message));
  }
}
