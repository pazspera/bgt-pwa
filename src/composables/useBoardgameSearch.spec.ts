import { describe, it, afterEach, beforeEach, vi, expect } from "vitest";
import * as BoardgameApiService from "@/api/boardgameApiService";
import { useBoardgameSearch } from "./useBoardgameSearch";
import type { BoardgameSearchResult } from "@/types/domain/collectionsApi";

const game = (id: string, name: string): BoardgameSearchResult => ({
  id,
  name,
  is_expansion: false,
  created_at: "",
  updated_at: "",
});

const setNavigatorOnline = (online: boolean) => {
  Object.defineProperty(navigator, "onLine", { configurable: true, value: online });
};

describe("useBoardgameSearch", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    setNavigatorOnline(true);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    setNavigatorOnline(true);
  });

  it("con menos de 2 letras queda en idle y no busca", async () => {
    const spy = vi.spyOn(BoardgameApiService, "searchBoardgames");
    const { status, setQuery } = useBoardgameSearch();

    setQuery("c");
    await vi.advanceTimersByTimeAsync(300);

    expect(status.value).toBe("idle");
    expect(spy).not.toHaveBeenCalled();
  });

  it("espera 300 ms desde la última tecla antes de buscar", async () => {
    const spy = vi.spyOn(BoardgameApiService, "searchBoardgames").mockResolvedValue([]);
    const { setQuery } = useBoardgameSearch();

    setQuery("cat");
    await vi.advanceTimersByTimeAsync(200);
    setQuery("cata");
    await vi.advanceTimersByTimeAsync(299);
    expect(spy).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);
    expect(spy).toHaveBeenCalledOnce();
    expect(spy.mock.calls[0][0]).toBe("cata");
    expect(spy.mock.calls[0][1]).toBeInstanceOf(AbortSignal);
  });

  it("éxito: guarda los resultados y queda en success", async () => {
    const catan = game("1", "Catan");
    vi.spyOn(BoardgameApiService, "searchBoardgames").mockResolvedValue([catan]);
    const { results, status, setQuery } = useBoardgameSearch();

    setQuery("catan");
    await vi.advanceTimersByTimeAsync(300);

    expect(results.value).toEqual([catan]);
    expect(status.value).toBe("success");
  });

  it("sin resultados queda en no_results", async () => {
    vi.spyOn(BoardgameApiService, "searchBoardgames").mockResolvedValue([]);
    const { results, status, setQuery } = useBoardgameSearch();

    setQuery("zzz");
    await vi.advanceTimersByTimeAsync(300);

    expect(results.value).toEqual([]);
    expect(status.value).toBe("no_results");
  });

  it("descarta la respuesta de una búsqueda vieja cuando ya hay una más nueva", async () => {
    let resolveVieja: (games: BoardgameSearchResult[]) => void = () => {};
    let resolveNueva: (games: BoardgameSearchResult[]) => void = () => {};
    const spy = vi.spyOn(BoardgameApiService, "searchBoardgames")
      .mockImplementationOnce(() => new Promise((resolve) => { resolveVieja = resolve; }))
      .mockImplementationOnce(() => new Promise((resolve) => { resolveNueva = resolve; }));

    const { results, status, setQuery } = useBoardgameSearch();

    setQuery("aaa");
    await vi.advanceTimersByTimeAsync(300);
    setQuery("bbb");
    await vi.advanceTimersByTimeAsync(300);

    // La búsqueda anterior quedó cancelada.
    expect(spy.mock.calls[0][1].aborted).toBe(true);

    resolveNueva([game("2", "B")]);
    await vi.advanceTimersByTimeAsync(0);
    expect(results.value.map((g) => g.name)).toEqual(["B"]);

    // recién llega la respuesta vieja: se descarta
    resolveVieja([game("1", "A")]);
    await vi.advanceTimersByTimeAsync(0);
    expect(results.value.map((g) => g.name)).toEqual(["B"]);
    expect(status.value).toBe("success");
  });

  it("error del servidor: queda en error con el mensaje", async () => {
    const mensaje = "Error 500: No se pudo buscar en el catálogo";
    vi.spyOn(BoardgameApiService, "searchBoardgames").mockRejectedValue(new Error(mensaje));
    const { errorMessage, status, setQuery } = useBoardgameSearch();

    setQuery("catan");
    await vi.advanceTimersByTimeAsync(300);

    expect(status.value).toBe("error");
    expect(errorMessage.value).toBe(mensaje);
  });

  it("sin conexión queda en offline y no busca", async () => {
    setNavigatorOnline(false);
    const spy = vi.spyOn(BoardgameApiService, "searchBoardgames");
    const { status, setQuery } = useBoardgameSearch();

    setQuery("catan");
    await vi.advanceTimersByTimeAsync(300);

    expect(status.value).toBe("offline");
    expect(spy).not.toHaveBeenCalled();
  });

  it("los eventos online/offline actualizan isOnline", () => {
    const { isOnline } = useBoardgameSearch();
    expect(isOnline.value).toBe(true);

    setNavigatorOnline(false);
    window.dispatchEvent(new Event("offline"));
    expect(isOnline.value).toBe(false);

    setNavigatorOnline(true);
    window.dispatchEvent(new Event("online"));
    expect(isOnline.value).toBe(true);
  });

  it("borrar el campo (clearable emite null) vuelve a idle", async () => {
    vi.spyOn(BoardgameApiService, "searchBoardgames").mockResolvedValue([game("1", "Catan")]);
    const { query, results, status, setQuery } = useBoardgameSearch();

    setQuery("catan");
    await vi.advanceTimersByTimeAsync(300);
    setQuery(null);

    expect(query.value).toBe("");
    expect(results.value).toEqual([]);
    expect(status.value).toBe("idle");
  });

  it("al cambiar el texto deja de mostrar el resultado anterior y cancela lo pendiente", async () => {
    const spy = vi.spyOn(BoardgameApiService, "searchBoardgames")
      .mockResolvedValueOnce([])
      .mockImplementationOnce(() => new Promise(() => {}));
    const { status, setQuery } = useBoardgameSearch();

    setQuery("zzz");
    await vi.advanceTimersByTimeAsync(300);
    expect(status.value).toBe("no_results");

    setQuery("cata");
    expect(status.value).toBe("loading");
    await vi.advanceTimersByTimeAsync(300);
    setQuery("catan");
    expect(spy.mock.calls[1][1].aborted).toBe(true);
  });

  it("al volver la conexión repite la búsqueda pendiente", async () => {
    setNavigatorOnline(false);
    const spy = vi.spyOn(BoardgameApiService, "searchBoardgames").mockResolvedValue([game("1", "Catan")]);
    const { status, setQuery } = useBoardgameSearch();

    setQuery("catan");
    await vi.advanceTimersByTimeAsync(300);
    expect(status.value).toBe("offline");

    setNavigatorOnline(true);
    window.dispatchEvent(new Event("online"));
    await vi.advanceTimersByTimeAsync(0);

    expect(spy.mock.calls.map(([name]) => name)).toContain("catan");
    expect(status.value).toBe("success");
  });
});
