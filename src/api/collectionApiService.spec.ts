import { it, vi, beforeEach, describe, expect, afterEach } from "vitest";
import { mockCollectionsListResponse } from "@/mocks/data/collectionsApi";
import { addBoardgameToPrimary, removeBoardgame, getCollections } from "./collectionApiService";
import { API_ERROR_MESSAGES } from "@/constants/apiErrorMessages";
import { setActivePinia, createPinia } from "pinia";
import { useAuthStore } from "@/stores/AuthStore";

// apiClient (usado por los servicios) toma el token del AuthStore de Pinia: cada test arranca con un token válido.
beforeEach(() => {
  setActivePinia(createPinia());
  const authStore = useAuthStore();
  authStore.accessToken = "test-token";
  authStore.tokenExpiry = Date.now() + 60 * 60 * 1000;
});

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

describe("collectionApiService: getCollections()", ()=> {
  afterEach(()=> {
    vi.restoreAllMocks();
    vi.clearAllMocks();
  })

  it("success: returns list of all boardgames", async()=> {
    vi.spyOn(global, "fetch").mockResolvedValue({
      ok: true,
      json: async ()=> mockCollectionsListResponse,
    } as unknown as Response);

    const result = await getCollections();

    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(global.fetch).toHaveBeenCalledWith(`${API_BASE_URL}v1/collections/primary/games`, expect.objectContaining({ method: "GET" }));
    expect(result).toEqual(mockCollectionsListResponse);
  });

  it("error: internal server error (500)", async()=> {
    vi.spyOn(global, "fetch").mockResolvedValueOnce({
      ok: false,
      status: 500
    } as unknown as Response);

    await expect(getCollections()).rejects.toThrow(API_ERROR_MESSAGES.GET_COLLECTIONS_FAILED(500));
  });

  it("error: network error", async()=> {
    vi.spyOn(global, "fetch").mockRejectedValue(new TypeError(API_ERROR_MESSAGES.NETWORK_ERROR));

    await expect(getCollections()).rejects.toThrow(API_ERROR_MESSAGES.NETWORK_ERROR);
  });
})

describe("collectionApiService: addBoardgameToPrimary()", ()=> {
  afterEach(()=> {
    vi.restoreAllMocks();
    vi.clearAllMocks();
  })

  it("success: hace POST con el boardgame_id a la ludoteca principal", async()=> {
    vi.spyOn(global, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({ success: true }),
    } as unknown as Response);

    await addBoardgameToPrimary("game-1");

    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(global.fetch).toHaveBeenCalledWith(`${API_BASE_URL}v1/collections/primary/games`, expect.objectContaining({
      method: "POST",
      body: JSON.stringify({ boardgame_id: "game-1" }),
    }));
  });

  it("error: 404 cuando el juego no existe", async()=> {
    vi.spyOn(global, "fetch").mockResolvedValue({
      ok: false,
      status: 404,
    } as unknown as Response);

    await expect(addBoardgameToPrimary("nope")).rejects.toThrow(API_ERROR_MESSAGES.ADD_BOARDGAME_TO_COLLECTION_FAILED(404));
  });

  it("error: network error", async()=> {
    vi.spyOn(global, "fetch").mockRejectedValue(new TypeError(API_ERROR_MESSAGES.NETWORK_ERROR));

    await expect(addBoardgameToPrimary("game-1")).rejects.toThrow(API_ERROR_MESSAGES.UNKNOWN_ERROR(API_ERROR_MESSAGES.NETWORK_ERROR));
  });
})

describe("collectionApiService: removeBoardgame()", ()=> {
  afterEach(()=> {
    vi.restoreAllMocks();
    vi.clearAllMocks();
  })

  it("success: hace DELETE con el id real de la ludoteca", async()=> {
    vi.spyOn(global, "fetch").mockResolvedValue({ ok: true, status: 204 } as unknown as Response);

    await removeBoardgame("ludoteca-1", "game-1");

    expect(global.fetch).toHaveBeenCalledWith(
      `${API_BASE_URL}v1/collections/ludoteca-1/games/game-1`,
      expect.objectContaining({ method: "DELETE" }),
    );
  });

  it("error: internal server error (500)", async()=> {
    vi.spyOn(global, "fetch").mockResolvedValue({ ok: false, status: 500 } as unknown as Response);

    await expect(removeBoardgame("ludoteca-1", "game-1")).rejects.toThrow(API_ERROR_MESSAGES.REMOVE_BOARDGAME_FAILED(500));
  });
})
