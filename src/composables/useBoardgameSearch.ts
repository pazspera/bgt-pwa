import { computed, getCurrentScope, onScopeDispose, ref, type ComputedRef, type Ref } from "vue";
import * as BoardgameApiService from "@/api/boardgameApiService";
import type { BoardgameSearchResult } from "@/types/domain/collectionsApi";

export type BoardgameSearchStatus = "idle" | "loading" | "success" | "no_results" | "offline" | "error";

// Pausa desde la última tecla antes de buscar; mínimo 2 letras (hay juegos como "Ra" o "Go").
const DEBOUNCE_MS = 300;
const MIN_CHARS = 2;

export function useBoardgameSearch() {
  const query: Ref<string> = ref("");
  const results: Ref<BoardgameSearchResult[]> = ref([]);
  const status: Ref<BoardgameSearchStatus> = ref("idle");
  const errorMessage: Ref<string | null> = ref(null);
  const isOnline: Ref<boolean> = ref(navigator.onLine);

  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  let currentController: AbortController | null = null;

  const trimmedQuery: ComputedRef<string> = computed(() => query.value.trim());

  const clearDebounce = () => {
    if (debounceTimer) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }
  };

  const cancelPending = () => {
    clearDebounce();
    currentController?.abort();
    currentController = null;
  };

  const runSearch = async (name: string) => {
    // Cancela la búsqueda anterior: su respuesta, si llega tarde, se descarta.
    cancelPending();

    if (!isOnline.value) {
      status.value = "offline";
      return;
    }

    const controller = new AbortController();
    currentController = controller;

    status.value = "loading";
    errorMessage.value = null;

    try {
      const games = await BoardgameApiService.searchBoardgames(name, controller.signal);
      if (currentController !== controller) return;

      results.value = games;
      status.value = games.length > 0 ? "success" : "no_results";
    } catch (err) {
      // Cancelada (respuestas viejas) o reemplazada por una búsqueda más nueva: se ignora.
      if (currentController !== controller || controller.signal.aborted) return;

      results.value = [];
      if (!isOnline.value) {
        status.value = "offline";
      } else {
        status.value = "error";
        errorMessage.value = err?.message ?? null;
      }
    }
  };

  // El botón de borrar de v-text-field (clearable) emite null.
  const setQuery = (value: string | null) => {
    query.value = value ?? "";
    // Lo que haya en curso es de un texto anterior: no debe mostrarse como respuesta de este.
    cancelPending();

    const name = trimmedQuery.value;
    if ([...name].length < MIN_CHARS) {
      results.value = [];
      errorMessage.value = null;
      status.value = "idle";
      return;
    }

    status.value = isOnline.value ? "loading" : "offline";
    debounceTimer = setTimeout(() => {
      runSearch(name);
    }, DEBOUNCE_MS);
  };

  const handleConnectivityChange = () => {
    isOnline.value = navigator.onLine;
    // Volvió la conexión: se busca lo que había quedado pendiente.
    if (isOnline.value && status.value === "offline") {
      runSearch(trimmedQuery.value);
    }
  };

  window.addEventListener("online", handleConnectivityChange);
  window.addEventListener("offline", handleConnectivityChange);

  if (getCurrentScope()) {
    onScopeDispose(() => {
      cancelPending();
      window.removeEventListener("online", handleConnectivityChange);
      window.removeEventListener("offline", handleConnectivityChange);
    });
  }

  return { query, results, status, errorMessage, isOnline, trimmedQuery, setQuery };
}