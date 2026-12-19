import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { getBoardgame, searchBoardgames } from "./boardgameApiService";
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

describe("boardgameApiService: getBoardgame()", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it("success: devuelve el detalle completo del juego", async () => {
    const game = {
      id: "1",
      name: "Catan",
      year_published: 1995,
      is_expansion: false,
      min_age: 12,
      best_with: "3,4",
      recommended_with: "3,4,5",
      min_playtime: 60,
      max_playtime: 90,
      created_at: "",
      updated_at: "",
    };
    vi.spyOn(global, "fetch").mockResolvedValue({
      ok: true,
      json: async () => game,
    } as unknown as Response);

    const result = await getBoardgame("1");

    expect(global.fetch).toHaveBeenCalledTimes(1);
    const [url, options] = vi.mocked(global.fetch).mock.calls[0];
    expect(url).toBe(`${API_BASE_URL}v1/boardgames/1`);
    expect(options).toMatchObject({ method: "GET" });
    expect(result).toEqual(game);
  });

  it("pasa el signal a fetch (para cancelar)", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({}),
    } as unknown as Response);

    const controller = new AbortController();
    await getBoardgame("1", controller.signal);

    expect(vi.mocked(global.fetch).mock.calls[0][1].signal).toBe(controller.signal);
  });

  it("error: 404 juego no encontrado", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue({
      ok: false,
      status: 404,
    } as unknown as Response);

    await expect(getBoardgame("nope")).rejects.toThrow(API_ERROR_MESSAGES.GET_BOARDGAME_NOT_FOUND("nope"));
  });

  it("error: internal server error (500)", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue({
      ok: false,
      status: 500,
    } as unknown as Response);

    await expect(getBoardgame("1")).rejects.toThrow(API_ERROR_MESSAGES.GET_BOARDGAME_FAILED(500, "1"));
  });

  it("relanza el AbortError tal cual (quien canceló lo descarta)", async () => {
    const abortError = new Error("aborted");
    abortError.name = "AbortError";
    vi.spyOn(global, "fetch").mockRejectedValue(abortError);

    const error = await getBoardgame("1").catch((e) => e);

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("AbortError");
  });

  it("error: network error", async () => {
    vi.spyOn(global, "fetch").mockRejectedValue(new TypeError(API_ERROR_MESSAGES.NETWORK_ERROR));

    await expect(getBoardgame("1")).rejects.toThrow(API_ERROR_MESSAGES.UNKNOWN_ERROR(API_ERROR_MESSAGES.NETWORK_ERROR));
  });
});

describe("boardgameApiService: searchBoardgames()", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it("success: devuelve los juegos de data", async () => {
    const games = [{ id: "1", name: "Catan", is_expansion: false, created_at: "", updated_at: "" }];
    vi.spyOn(global, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({ total: 1, limit: 20, offset: 0, data: games }),
    } as unknown as Response);

    const result = await searchBoardgames("catan");

    expect(global.fetch).toHaveBeenCalledTimes(1);
    const [url, options] = vi.mocked(global.fetch).mock.calls[0];
    expect(url).toBe(`${API_BASE_URL}v1/boardgames?name=catan&limit=20`);
    expect(options).toMatchObject({ method: "GET" });
    expect(result).toEqual(games);
  });

  it("pasa el signal a fetch (para cancelar la búsqueda anterior)", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({ data: [] }),
    } as unknown as Response);

    const controller = new AbortController();
    await searchBoardgames("catan", controller.signal);

    expect(vi.mocked(global.fetch).mock.calls[0][1].signal).toBe(controller.signal);
  });

  it("error: internal server error (500)", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue({
      ok: false,
      status: 500,
    } as unknown as Response);

    await expect(searchBoardgames("catan")).rejects.toThrow(API_ERROR_MESSAGES.SEARCH_BOARDGAMES_FAILED(500));
  });

  it("relanza el AbortError tal cual (quien canceló lo descarta)", async () => {
    const abortError = new Error("aborted");
    abortError.name = "AbortError";
    vi.spyOn(global, "fetch").mockRejectedValue(abortError);

    const error = await searchBoardgames("catan").catch((e) => e);

    expect(error).toBe(abortError);
  });

  it("error: network error", async () => {
    vi.spyOn(global, "fetch").mockRejectedValue(new TypeError(API_ERROR_MESSAGES.NETWORK_ERROR));

    await expect(searchBoardgames("catan")).rejects.toThrow(API_ERROR_MESSAGES.UNKNOWN_ERROR(API_ERROR_MESSAGES.NETWORK_ERROR));
  });
});
