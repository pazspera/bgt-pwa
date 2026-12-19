import { describe, it, expect, beforeEach } from "vitest";
import type { CollectionsApiResponse } from "@/types/domain/collectionsApi";
import { filterGames, loadFilters, pickGame, saveFilters, type GamePickerFilters } from "./gamePicker";

const game = (id: string, data: Partial<CollectionsApiResponse> = {}): CollectionsApiResponse => ({
  id, name: id, is_expansion: false, min_players: 2, max_players: 4, playing_time: 60, complexity: 2.5, created_at: "", updated_at: "", ...data,
});
const none: GamePickerFilters = { players: null, maxTime: null, complexity: null };
const ids = (games: CollectionsApiResponse[], filters: Partial<GamePickerFilters>) =>
  filterGames(games, { ...none, ...filters }).candidates.map(({ id }) => id);

describe("filterGames", () => {
  it("sin filtros entran todos menos las expansiones, aunque falten datos", () => {
    const games = [game("a"), game("exp", { is_expansion: true }), game("sin", { playing_time: undefined })];
    expect(filterGames(games, none)).toMatchObject({ candidates: [{ id: "a" }, { id: "sin" }], missingData: 0 });
  });

  it("jugadores: entre el mínimo y el máximo; 8 es 8 o más", () => {
    const games = [game("2a4"), game("3a6", { min_players: 3, max_players: 6 }), game("10a20", { min_players: 10, max_players: 20 })];
    expect(ids(games, { players: 2 })).toEqual(["2a4"]);
    expect(ids(games, { players: 4 })).toEqual(["2a4", "3a6"]);
    expect(ids(games, { players: 7 })).toEqual([]);
    expect(ids(games, { players: 8 })).toEqual(["10a20"]);
  });

  it("tiempo y complejidad se cumplen a la vez, con los bordes incluidos", () => {
    const games = [game("a", { playing_time: 60, complexity: 2 }), game("b", { playing_time: 61, complexity: 2 }), game("c", { complexity: 3.6 })];
    expect(ids(games, { maxTime: 60, complexity: "casual" })).toEqual(["a"]);
    expect(ids(games, { complexity: "expert" })).toEqual(["c"]);
  });

  it("cuenta los que quedan afuera solo por falta de datos", () => {
    const games = [game("a"), game("sin", { playing_time: undefined }), game("sin-y-no", { playing_time: undefined, max_players: 2 })];
    const result = filterGames(games, { ...none, players: 4, maxTime: 60 });
    expect(result.candidates.map(({ id }) => id)).toEqual(["a"]);
    expect(result.missingData).toBe(1);
  });
});

describe("pickGame", () => {
  it("no repite hasta que salgan todos, ni el último al volver a empezar", () => {
    const games = ["a", "b", "c", "d"].map((id) => game(id));
    for (let i = 0; i < 50; i++) {
      const shown: string[] = [];
      const picks = Array.from({ length: 8 }, () => pickGame(games, shown)!.id);
      expect(new Set(picks.slice(0, 4)).size).toBe(4);
      expect(new Set(picks.slice(4)).size).toBe(4);
      expect(picks[4]).not.toBe(picks[3]);
    }
  });

  it("con un solo juego sale siempre, y sin juegos, ninguno", () => {
    const shown: string[] = [];
    expect([pickGame([game("a")], shown)?.id, pickGame([game("a")], shown)?.id]).toEqual(["a", "a"]);
    expect(pickGame([], shown)).toBeNull();
  });
});

describe("filtros guardados", () => {
  beforeEach(() => localStorage.clear());

  it("se recuerdan", () => {
    const filters: GamePickerFilters = { players: 4, maxTime: 60, complexity: "casual" };
    saveFilters(filters);
    expect(loadFilters()).toEqual(filters);
  });

  it.each(["{roto", '{"players":99,"complexity":"x"}', "null"])("%s: sin filtros", (saved) => {
    localStorage.setItem("game_picker_filters", saved);
    expect(loadFilters()).toEqual(none);
  });
});
