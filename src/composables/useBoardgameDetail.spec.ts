import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { ref } from "vue";
import * as BoardgameApiService from "@/api/boardgameApiService";
import * as CollectionApiService from "@/api/collectionApiService";
import { useBoardgameDetail } from "./useBoardgameDetail";
import { API_ERROR_MESSAGES } from "@/constants/apiErrorMessages";
import type { BoardgameDetailResponse } from "@/types/domain/collectionsApi";

const catanDetail: BoardgameDetailResponse = {
  id: "catan-id",
  name: "Catan",
  year_published: 1995,
  is_expansion: false,
  min_age: 12,
  best_with: "3,4",
  recommended_with: "3,4,5",
  min_playtime: 60,
  max_playtime: 90,
  description: "Juego de civilización",
  image_url: "https://cf.geekdo-images.com/catan.jpg",
  thumbnail_url: "https://cf.geekdo-images.com/catan_thumb.jpg",
  bgg_id: 13,
  min_players: 3,
  max_players: 4,
  playing_time: 60,
  complexity: 2.31,
  created_at: "",
  updated_at: "",
};

describe("useBoardgameDetail", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it("éxito: carga el detalle y expone boardgame", async () => {
    vi.spyOn(BoardgameApiService, "getBoardgame").mockResolvedValue(catanDetail);
    const { boardgame, loading, error, fetchDetail } = useBoardgameDetail("catan-id");

    expect(loading.value).toBe(false);
    expect(boardgame.value).toBeNull();

    await fetchDetail();

    expect(loading.value).toBe(false);
    expect(error.value).toBeNull();
    expect(boardgame.value).toEqual(catanDetail);
  });

  it("carga: loading true mientras carga", async () => {
    let resolve: (value: unknown) => void;
    const promise = new Promise((resolve) => { });
    vi.spyOn(BoardgameApiService, "getBoardgame").mockImplementation(() => promise);
    const { loading, fetchDetail } = useBoardgameDetail("catan-id");

    const promiseResult = fetchDetail();
    expect(loading.value).toBe(true);

    // resolve the promise
    // Note: in real tests we'd use a deferred promise, but this tests the loading state
    await Promise.resolve();
  });

  it("error 404: error con mensaje de not found", async () => {
    vi.spyOn(BoardgameApiService, "getBoardgame").mockRejectedValue(new Error("Juego con id nope no encontrado"));
    const { error, fetchDetail } = useBoardgameDetail("nope");

    await fetchDetail();

    expect(error.value).toBe("Juego con id nope no encontrado");
  });

  it("error 500: error del servidor", async () => {
    vi.spyOn(BoardgameApiService, "getBoardgame").mockRejectedValue(new Error("Error 500: No se pudo obtener el detalle del juego 1"));
    const { error, fetchDetail } = useBoardgameDetail("1");

    await fetchDetail();

    expect(error.value).toBe("Error 500: No se pudo obtener el detalle del juego 1");
  });

  it("network error: error de red", async () => {
    vi.spyOn(BoardgameApiService, "getBoardgame").mockRejectedValue(new TypeError("Failed to fetch"));
    const { error, fetchDetail } = useBoardgameDetail("1");

    await fetchDetail();

    expect(error.value).toBe("Failed to fetch");
  });

  it("si el id cambia, pide el juego nuevo y descarta la respuesta vieja", async () => {
    let resolveOld: (game: BoardgameDetailResponse) => void = () => {};
    const spy = vi.spyOn(BoardgameApiService, "getBoardgame")
      .mockImplementationOnce(() => new Promise((resolve) => { resolveOld = resolve; }))
      .mockResolvedValueOnce({ ...catanDetail, id: "b", name: "B" });
    const id = ref("a");
    const { boardgame, loading, fetchDetail } = useBoardgameDetail(id);

    const first = fetchDetail();
    id.value = "b";
    await fetchDetail();
    resolveOld({ ...catanDetail, id: "a", name: "A" });
    await first;

    expect(spy.mock.calls.map(([gameId]) => gameId)).toEqual(["a", "b"]);
    expect(spy.mock.calls[0][1].aborted).toBe(true);
    expect(boardgame.value.name).toBe("B");
    expect(loading.value).toBe(false);
  });

  it("removeFromLudoteca: éxito llama a la API y devuelve true", async () => {
    const spy = vi.spyOn(CollectionApiService, "removeBoardgame").mockResolvedValue(undefined);
    const { removeFromLudoteca, boardgame } = useBoardgameDetail("catan-id");
    boardgame.value = catanDetail;

    expect(await removeFromLudoteca("ludoteca-id")).toBe(true);
    expect(spy).toHaveBeenCalledExactlyOnceWith("ludoteca-id", "catan-id");
  });

  it("removeFromLudoteca: error devuelve false y deja el motivo", async () => {
    vi.spyOn(CollectionApiService, "removeBoardgame").mockRejectedValue(new Error("Error 500"));
    const { removeFromLudoteca, removeError, removing, boardgame } = useBoardgameDetail("catan-id");
    boardgame.value = catanDetail;

    expect(await removeFromLudoteca("ludoteca-id")).toBe(false);
    expect(removeError.value).toBe("Error 500");
    expect(removing.value).toBe(false);
  });
});
